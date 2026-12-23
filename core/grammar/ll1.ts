import {
  END,
  EPSILON,
  type Grammar,
  type GrammarProduction,
} from './model.ts';
import {
  computeFirstFollow,
  firstOfProduction,
  type FirstFollowResult,
} from './firstFollow.ts';

export interface Ll1Action {
  production: GrammarProduction;
  /** `first` or `follow` — why this cell was filled. */
  reason: 'first' | 'follow';
}

export interface Ll1Cell {
  nonterminal: string;
  terminal: string;
  actions: Ll1Action[];
  conflict:
    | null
    | { kind: 'first/first' | 'first/follow'; productions: number[] };
  reason: string;
}

export interface Ll1Result {
  firstFollow: FirstFollowResult;
  table: Map<string, Ll1Cell>;
  conflicts: Ll1Cell[];
  rows: string[];
  columns: string[];
  status: 'ok' | 'conflict';
  steps: string[];
}

const key = (nonterminal: string, terminal: string): string =>
  `${nonterminal}\u0000${terminal}`;

export function buildLl1Table(grammar: Grammar): Ll1Result {
  const firstFollow = computeFirstFollow(grammar);
  const table = new Map<string, Ll1Cell>();
  const steps: string[] = [];

  const add = (
    nonterminal: string,
    terminal: string,
    action: Ll1Action,
  ): void => {
    const cellKey = key(nonterminal, terminal);
    const existing = table.get(cellKey);
    if (existing) {
      existing.actions.push(action);
      steps.push(
        `M[${nonterminal}, ${terminal}] gets P${action.production.id} (${action.reason}); cell now has ${existing.actions.length} actions`,
      );
    } else {
      table.set(cellKey, {
        nonterminal,
        terminal,
        actions: [action],
        conflict: null,
        reason:
          action.reason === 'first'
            ? `${terminal} ∈ FIRST(${nonterminal} → …)`
            : `α is nullable and ${terminal} ∈ FOLLOW(${nonterminal})`,
      });
      steps.push(
        `M[${nonterminal}, ${terminal}] = P${action.production.id} via ${action.reason}`,
      );
    }
  };

  for (const production of grammar.productions) {
    const first = firstOfProduction(production, firstFollow);
    for (const terminal of first.set) {
      if (terminal === EPSILON) continue;
      add(production.lhs, terminal, { production, reason: 'first' });
    }
    if (first.nullable) {
      for (const terminal of firstFollow.follow.get(production.lhs) ?? []) {
        add(production.lhs, terminal, { production, reason: 'follow' });
      }
    }
  }

  const conflicts: Ll1Cell[] = [];
  for (const cell of table.values()) {
    if (cell.actions.length <= 1) continue;
    const firstCount = cell.actions.filter((action) => action.reason === 'first').length;
    const kind = firstCount >= 2 ? 'first/first' : 'first/follow';
    cell.conflict = {
      kind,
      productions: cell.actions.map((action) => action.production.id),
    };
    cell.reason = `${kind} conflict in M[${cell.nonterminal}, ${cell.terminal}]`;
    conflicts.push(cell);
    steps.push(
      `GRM003: ${kind} conflict at M[${cell.nonterminal}, ${cell.terminal}] between ${cell.actions
        .map((action) => `P${action.production.id}`)
        .join(', ')}`,
    );
  }

  const rows = grammar.nonterminals;
  const columns = [...grammar.terminals, END];

  return {
    firstFollow,
    table,
    conflicts,
    rows,
    columns,
    status: conflicts.length > 0 ? 'conflict' : 'ok',
    steps,
  };
}

export function ll1Cell(
  result: Ll1Result,
  nonterminal: string,
  terminal: string,
): Ll1Cell | undefined {
  return result.table.get(key(nonterminal, terminal));
}

export interface Ll1TraceRow {
  step: number;
  stack: string;
  input: string;
  production: string;
  action: string;
  note?: string;
  /** Table cell consulted at this step, when the top of stack is a nonterminal. */
  nonterminal?: string;
  /** Lookahead terminal consulted at this step. */
  terminal?: string;
  /** Production chosen at this step, when the action is an expansion. */
  productionId?: number;
}

export interface Ll1RunResult {
  accepted: boolean;
  status: 'ok' | 'conflict' | 'error' | 'limit';
  rows: Ll1TraceRow[];
  error?: string;
}

export function runLl1(
  grammar: Grammar,
  result: Ll1Result,
  inputTokens: readonly string[],
): Ll1RunResult {
  if (result.conflicts.length > 0) {
    return {
      accepted: false,
      status: 'conflict',
      rows: [],
      error: 'The LL(1) table has conflicts; no deterministic parse is possible.',
    };
  }
  const stack: string[] = [END, grammar.start];
  const input = [...inputTokens, END];
  let inputIndex = 0;
  const rows: Ll1TraceRow[] = [];
  const maxSteps = 1000;

  for (let step = 1; step <= maxSteps; step += 1) {
    const top = stack[stack.length - 1];
    const lookahead = input[inputIndex];
    const stackText = stack.join(' ');
    const inputText = input.slice(inputIndex).join(' ');
    if (top === END && lookahead === END) {
      rows.push({
        step,
        stack: stackText,
        input: inputText,
        production: '—',
        action: 'accept',
        terminal: lookahead,
      });
      return { accepted: true, status: 'ok', rows };
    }
    if (top === lookahead) {
      stack.pop();
      inputIndex += 1;
      rows.push({
        step,
        stack: stackText,
        input: inputText,
        production: '—',
        action: `match ${lookahead}`,
        terminal: lookahead,
      });
      continue;
    }
    const cell = result.table.get(key(top, lookahead));
    if (!cell || cell.actions.length === 0) {
      rows.push({
        step,
        stack: stackText,
        input: inputText,
        production: '—',
        action: 'error',
        note: `No entry M[${top}, ${lookahead}]`,
        nonterminal: top,
        terminal: lookahead,
      });
      return {
        accepted: false,
        status: 'error',
        rows,
        error: `No LL(1) entry M[${top}, ${lookahead}]`,
      };
    }
    if (cell.actions.length > 1) {
      return {
        accepted: false,
        status: 'conflict',
        rows,
        error: `Conflict at M[${top}, ${lookahead}]`,
      };
    }
    const production = cell.actions[0].production;
    stack.pop();
    for (let index = production.rhs.length - 1; index >= 0; index -= 1) {
      const symbol = production.rhs[index];
      stack.push(symbol.name);
    }
    rows.push({
      step,
      stack: stackText,
      input: inputText,
      production: `P${production.id}: ${production.lhs} → ${
        production.rhs.map((symbol) => symbol.name).join(' ') || EPSILON
      }`,
      action: `expand ${production.lhs}`,
      nonterminal: production.lhs,
      terminal: lookahead,
      productionId: production.id,
    });
  }
  return {
    accepted: false,
    status: 'limit',
    rows,
    error: `LL(1) driver exceeded ${maxSteps} steps`,
  };
}
