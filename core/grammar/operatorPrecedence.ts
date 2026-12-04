import {
  END,
  type Grammar,
  type GrammarProduction,
} from './model.ts';

export type PrecedenceRelation = '<' | '=' | '>';

export interface PrecedenceCell {
  left: string;
  right: string;
  relations: PrecedenceRelation[];
  reasons: string[];
}

export interface OperatorPrecedenceResult {
  eligible: boolean;
  reason?: string;
  firstvt: Map<string, Set<string>>;
  lastvt: Map<string, Set<string>>;
  relations: Map<string, PrecedenceCell>;
  conflicts: PrecedenceCell[];
  terminals: string[];
  status: 'ok' | 'conflict' | 'unsupported';
  steps: string[];
}

const cellKey = (left: string, right: string): string => `${left}\u0000${right}`;

function checkEligible(grammar: Grammar): string | null {
  for (const production of grammar.productions) {
    if (production.rhs.length === 0) {
      return `${production.lhs} has an ε production; operator-precedence grammars must have no ε`;
    }
    for (let index = 0; index < production.rhs.length - 1; index += 1) {
      if (
        production.rhs[index].kind === 'nonterminal' &&
        production.rhs[index + 1].kind === 'nonterminal'
      ) {
        return `${production.lhs} has adjacent nonterminals (${production.rhs[index].name} ${production.rhs[index + 1].name}); not an operator grammar`;
      }
    }
  }
  return null;
}

export function computeOperatorPrecedence(grammar: Grammar): OperatorPrecedenceResult {
  const firstvt = new Map<string, Set<string>>();
  const lastvt = new Map<string, Set<string>>();
  for (const nonterminal of grammar.nonterminals) {
    firstvt.set(nonterminal, new Set());
    lastvt.set(nonterminal, new Set());
  }

  const steps: string[] = [];
  let changed = true;
  let iteration = 0;
  while (changed && iteration < 100) {
    changed = false;
    iteration += 1;
    for (const production of grammar.productions) {
      const targetFirst = firstvt.get(production.lhs) as Set<string>;
      const targetLast = lastvt.get(production.lhs) as Set<string>;
      const first = production.rhs[0];
      const second = production.rhs[1];
      if (first?.kind === 'terminal' && !targetFirst.has(first.name)) {
        targetFirst.add(first.name);
        steps.push(`I${iteration}: FIRSTVT(${production.lhs}) += ${first.name}`);
        changed = true;
      }
      if (first?.kind === 'nonterminal') {
        if (second?.kind === 'terminal' && !targetFirst.has(second.name)) {
          targetFirst.add(second.name);
          steps.push(`I${iteration}: FIRSTVT(${production.lhs}) += ${second.name} (${first.name} leads)`);
          changed = true;
        }
        for (const terminal of firstvt.get(first.name) ?? []) {
          if (!targetFirst.has(terminal)) {
            targetFirst.add(terminal);
            steps.push(`I${iteration}: FIRSTVT(${production.lhs}) += ${terminal} (from ${first.name})`);
            changed = true;
          }
        }
      }

      const last = production.rhs[production.rhs.length - 1];
      const beforeLast = production.rhs[production.rhs.length - 2];
      if (last?.kind === 'terminal' && !targetLast.has(last.name)) {
        targetLast.add(last.name);
        steps.push(`I${iteration}: LASTVT(${production.lhs}) += ${last.name}`);
        changed = true;
      }
      if (last?.kind === 'nonterminal') {
        if (beforeLast?.kind === 'terminal' && !targetLast.has(beforeLast.name)) {
          targetLast.add(beforeLast.name);
          steps.push(`I${iteration}: LASTVT(${production.lhs}) += ${beforeLast.name} (${last.name} trails)`);
          changed = true;
        }
        for (const terminal of lastvt.get(last.name) ?? []) {
          if (!targetLast.has(terminal)) {
            targetLast.add(terminal);
            steps.push(`I${iteration}: LASTVT(${production.lhs}) += ${terminal} (from ${last.name})`);
            changed = true;
          }
        }
      }
    }
  }

  const relations = new Map<string, PrecedenceCell>();
  const add = (
    left: string,
    right: string,
    relation: PrecedenceRelation,
    reason: string,
  ): void => {
    const key = cellKey(left, right);
    const existing = relations.get(key);
    if (existing) {
      if (!existing.relations.includes(relation)) {
        existing.relations.push(relation);
        existing.reasons.push(reason);
      }
    } else {
      relations.set(key, {
        left,
        right,
        relations: [relation],
        reasons: [reason],
      });
    }
  };

  for (const production of grammar.productions) {
    for (let index = 0; index < production.rhs.length - 1; index += 1) {
      const left = production.rhs[index];
      const right = production.rhs[index + 1];
      if (left.kind === 'terminal' && right.kind === 'terminal') {
        add(left.name, right.name, '=', `${production.lhs}: adjacent terminals in ${production.origin}`);
      } else if (left.kind === 'terminal' && right.kind === 'nonterminal') {
        for (const terminal of firstvt.get(right.name) ?? []) {
          add(left.name, terminal, '<', `${production.lhs}: ${left.name} precedes FIRSTVT(${right.name})`);
        }
      } else if (left.kind === 'nonterminal' && right.kind === 'terminal') {
        for (const terminal of lastvt.get(left.name) ?? []) {
          add(terminal, right.name, '>', `${production.lhs}: LASTVT(${left.name}) precedes ${right.name}`);
        }
      }
    }
  }

  for (const terminal of firstvt.get(grammar.start) ?? []) {
    add(END, terminal, '<', `$ precedes FIRSTVT(${grammar.start})`);
  }
  for (const terminal of lastvt.get(grammar.start) ?? []) {
    add(terminal, END, '>', `LASTVT(${grammar.start}) precedes $`);
  }

  const conflicts = [...relations.values()].filter((cell) => cell.relations.length > 1);
  const reason = checkEligible(grammar);
  return {
    eligible: reason === null,
    ...(reason ? { reason } : {}),
    firstvt,
    lastvt,
    relations,
    conflicts,
    terminals: [...grammar.terminals, END],
    status: reason ? 'unsupported' : conflicts.length > 0 ? 'conflict' : 'ok',
    steps,
  };
}

export interface OpTraceRow {
  step: number;
  stack: string;
  input: string;
  relation: string;
  action: string;
  note?: string;
}

export interface OpParseResult {
  accepted: boolean;
  status: 'ok' | 'conflict' | 'error' | 'unsupported' | 'limit';
  rows: OpTraceRow[];
  error?: string;
}

function unitReach(grammar: Grammar): Map<string, Set<string>> {
  const reach = new Map<string, Set<string>>();
  for (const nonterminal of grammar.nonterminals) {
    reach.set(nonterminal, new Set([nonterminal]));
  }
  let changed = true;
  while (changed) {
    changed = false;
    for (const production of grammar.productions) {
      if (production.rhs.length !== 1 || production.rhs[0].kind !== 'nonterminal') continue;
      const rhs = production.rhs[0].name;
      const lhs = production.lhs;
      for (const targets of reach.values()) {
        if (targets.has(rhs) && !targets.has(lhs)) {
          targets.add(lhs);
          changed = true;
        }
      }
    }
  }
  return reach;
}

function matchProduction(
  grammar: Grammar,
  handle: readonly string[],
  reach: ReadonlyMap<string, ReadonlySet<string>>,
): GrammarProduction[] {
  const exact = grammar.productions.filter(
    (production) =>
      production.rhs.length === handle.length &&
      production.rhs.every((symbol, index) => symbol.name === handle[index]),
  );
  if (exact.length > 0) return exact;
  // Documented unit-closure matching: a handle symbol may stand for a
  // nonterminal it can be reduced to through unit productions.
  return grammar.productions.filter(
    (production) =>
      production.rhs.length === handle.length &&
      production.rhs.every((symbol, index) => {
        if (symbol.kind === 'terminal') return handle[index] === symbol.name;
        const actual = handle[index];
        return reach.get(actual)?.has(symbol.name) ?? false;
      }),
  );
}

export function parseOperatorPrecedence(
  grammar: Grammar,
  result: OperatorPrecedenceResult,
  inputTokens: readonly string[],
): OpParseResult {
  if (!result.eligible) {
    return {
      accepted: false,
      status: 'unsupported',
      rows: [],
      error: result.reason,
    };
  }
  if (result.conflicts.length > 0) {
    return {
      accepted: false,
      status: 'conflict',
      rows: [],
      error: 'Conflicting precedence relations; no deterministic parse.',
    };
  }

  const reach = unitReach(grammar);
  const stack: string[] = [END];
  const input = [...inputTokens, END];
  let index = 0;
  const rows: OpTraceRow[] = [];
  const maxSteps = 500;

  const terminalRelation = (left: string, right: string): PrecedenceRelation | null => {
    const cell = result.relations.get(cellKey(left, right));
    if (!cell || cell.relations.length !== 1) return null;
    return cell.relations[0];
  };

  for (let step = 1; step <= maxSteps; step += 1) {
    const lookahead = input[index] ?? END;
    let topTerminalIndex = -1;
    for (let position = stack.length - 1; position >= 0; position -= 1) {
      if (result.terminals.includes(stack[position])) {
        topTerminalIndex = position;
        break;
      }
    }
    const topTerminal = topTerminalIndex >= 0 ? stack[topTerminalIndex] : END;

    if (topTerminal === END && lookahead === END) {
      rows.push({
        step,
        stack: stack.join(' '),
        input: lookahead,
        relation: '$/$',
        action: 'accept',
      });
      return { accepted: true, status: 'ok', rows };
    }

    const relation = terminalRelation(topTerminal, lookahead);
    if (!relation) {
      rows.push({
        step,
        stack: stack.join(' '),
        input: input.slice(index).join(' '),
        relation: '—',
        action: 'error',
        note: `No relation between ${topTerminal} and ${lookahead}`,
      });
      return {
        accepted: false,
        status: 'error',
        rows,
        error: `No precedence relation between ${topTerminal} and ${lookahead}`,
      };
    }

    if (relation === '<' || relation === '=') {
      stack.push(lookahead);
      index += 1;
      rows.push({
        step,
        stack: stack.join(' '),
        input: input.slice(index).join(' '),
        relation,
        action: `shift ${lookahead}`,
      });
      continue;
    }

    // '>' — locate the handle boundary from the terminal chain in the stack.
    const terminalPositions: number[] = [];
    for (let position = 0; position < stack.length; position += 1) {
      if (result.terminals.includes(stack[position])) terminalPositions.push(position);
    }
    let boundary = -1;
    for (let position = terminalPositions.length - 1; position >= 1; position -= 1) {
      const below = terminalPositions[position - 1];
      const at = terminalPositions[position];
      const cell = result.relations.get(cellKey(stack[below], stack[at]));
      if (cell?.relations.includes('<') || cell?.relations.includes('=')) {
        boundary = below;
        break;
      }
    }
    const handle = stack.slice(boundary + 1);
    const candidates = matchProduction(grammar, handle, reach);
    if (candidates.length === 0) {
      rows.push({
        step,
        stack: stack.join(' '),
        input: input.slice(index).join(' '),
        relation,
        action: 'error',
        note: `No production matches handle ${handle.join(' ') || 'ε'}`,
      });
      return {
        accepted: false,
        status: 'error',
        rows,
        error: `No production matches handle ${handle.join(' ') || 'ε'}`,
      };
    }
    if (candidates.length > 1) {
      rows.push({
        step,
        stack: stack.join(' '),
        input: input.slice(index).join(' '),
        relation,
        action: 'error',
        note: `Ambiguous handle ${handle.join(' ')}: ${candidates
          .map((candidate) => `P${candidate.id}`)
          .join(', ')}`,
      });
      return {
        accepted: false,
        status: 'conflict',
        rows,
        error: `Ambiguous handle ${handle.join(' ')}`,
      };
    }
    const production = candidates[0];
    stack.length = boundary + 1;
    stack.push(production.lhs);
    rows.push({
      step,
      stack: stack.join(' '),
      input: input.slice(index).join(' '),
      relation,
      action: `reduce ${production.lhs} → ${handle.join(' ') || 'ε'}`,
    });
  }

  return {
    accepted: false,
    status: 'limit',
    rows,
    error: `Operator-precedence parser exceeded ${maxSteps} steps`,
  };
}
