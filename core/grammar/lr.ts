import {
  END,
  augmentGrammar,
  type Grammar,
  type GrammarProduction,
  type GrammarSymbol,
} from './model.ts';
import { computeFirstFollow } from './firstFollow.ts';

export type LrKind = 'lr0' | 'slr' | 'clr' | 'lalr';

export interface LrItem {
  production: number;
  dot: number;
  lookaheads: string[];
}

export interface LrState {
  id: number;
  items: LrItem[];
  transitions: Map<string, number>;
}

export interface LrAction {
  kind: 'shift' | 'reduce' | 'accept';
  state?: number;
  production?: number;
}

export interface LrConflict {
  state: number;
  symbol: string;
  actions: LrAction[];
  kind: 'shift/reduce' | 'reduce/reduce' | 'accept/reduce';
}

export interface LrResult {
  kind: LrKind;
  augmentedStart: string;
  productions: GrammarProduction[];
  nonterminals: string[];
  terminals: string[];
  states: LrState[];
  edges: Array<{ from: number; to: number; symbol: string }>;
  actions: Map<string, LrAction[]>;
  gotos: Map<string, number>;
  conflicts: LrConflict[];
  status: 'ok' | 'conflict';
  steps: string[];
  mergedFrom?: number;
}

interface Prepared {
  grammar: Grammar;
  start: string;
  productions: GrammarProduction[];
  byLhs: Map<string, GrammarProduction[]>;
  symbolOrder: string[];
}

type FirstFollow = ReturnType<typeof computeFirstFollow>;

function prepare(grammar: Grammar): Prepared {
  const augmented = augmentGrammar(grammar);
  const byLhs = new Map<string, GrammarProduction[]>();
  for (const production of augmented.productions) {
    const list = byLhs.get(production.lhs) ?? [];
    list.push(production);
    byLhs.set(production.lhs, list);
  }
  return {
    grammar,
    start: augmented.start,
    productions: augmented.productions,
    byLhs,
    symbolOrder: [...grammar.nonterminals, ...grammar.terminals, END],
  };
}

const itemKey = (item: LrItem, withLookahead: boolean): string =>
  withLookahead
    ? `${item.production}:${item.dot}:${item.lookaheads.join(',')}`
    : `${item.production}:${item.dot}`;

function sortItems(items: Iterable<LrItem>): LrItem[] {
  return [...items].sort((a, b) => {
    if (a.production !== b.production) return a.production - b.production;
    if (a.dot !== b.dot) return a.dot - b.dot;
    return a.lookaheads.join(',').localeCompare(b.lookaheads.join(','));
  });
}

function closureLr0(seeds: Iterable<LrItem>, prepared: Prepared): LrItem[] {
  const items = new Map<string, LrItem>();
  const add = (item: LrItem): boolean => {
    const key = itemKey(item, false);
    if (items.has(key)) return false;
    items.set(key, { ...item, lookaheads: [] });
    return true;
  };
  for (const seed of seeds) add(seed);
  let changed = true;
  while (changed) {
    changed = false;
    for (const item of [...items.values()]) {
      const production = prepared.productions[item.production];
      const symbol = production.rhs[item.dot];
      if (!symbol || symbol.kind !== 'nonterminal') continue;
      for (const next of prepared.byLhs.get(symbol.name) ?? []) {
        if (add({ production: next.id, dot: 0, lookaheads: [] })) changed = true;
      }
    }
  }
  return sortItems(items.values());
}

function firstOfSequenceLocal(
  sequence: readonly GrammarSymbol[],
  firstFollow: FirstFollow,
): { set: Set<string>; nullable: boolean } {
  const set = new Set<string>();
  for (const symbol of sequence) {
    if (symbol.kind === 'terminal') {
      set.add(symbol.name);
      return { set, nullable: false };
    }
    for (const terminal of firstFollow.first.get(symbol.name) ?? []) {
      if (terminal !== 'ε') set.add(terminal);
    }
    if (!firstFollow.nullable.has(symbol.name)) return { set, nullable: false };
  }
  return { set, nullable: true };
}

function closureLr1(
  seeds: Iterable<LrItem>,
  prepared: Prepared,
  firstFollow: FirstFollow,
): LrItem[] {
  const items = new Map<string, LrItem>();
  const add = (production: number, dot: number, lookahead: string): boolean => {
    const key = `${production}:${dot}:${lookahead}`;
    if (items.has(key)) return false;
    items.set(key, { production, dot, lookaheads: [lookahead] });
    return true;
  };
  for (const seed of seeds) {
    for (const lookahead of seed.lookaheads) add(seed.production, seed.dot, lookahead);
  }
  let changed = true;
  while (changed) {
    changed = false;
    for (const item of [...items.values()]) {
      const production = prepared.productions[item.production];
      const symbol = production.rhs[item.dot];
      if (!symbol || symbol.kind !== 'nonterminal') continue;
      for (const lookahead of item.lookaheads) {
        const beta = production.rhs.slice(item.dot + 1);
        const sequence: GrammarSymbol[] = [
          ...beta,
          { kind: 'terminal', name: lookahead },
        ];
        const first = firstOfSequenceLocal(sequence, firstFollow);
        for (const terminal of first.set) {
          for (const next of prepared.byLhs.get(symbol.name) ?? []) {
            if (add(next.id, 0, terminal)) changed = true;
          }
        }
        if (first.nullable) {
          for (const next of prepared.byLhs.get(symbol.name) ?? []) {
            if (add(next.id, 0, lookahead)) changed = true;
          }
        }
      }
    }
  }
  return sortItems(items.values());
}

function gotoItems(
  stateItems: readonly LrItem[],
  symbolName: string,
  prepared: Prepared,
  firstFollow: FirstFollow | null,
  lr1: boolean,
): LrItem[] {
  const seeds: LrItem[] = [];
  for (const item of stateItems) {
    const production = prepared.productions[item.production];
    const symbol = production.rhs[item.dot];
    if (!symbol || symbol.name !== symbolName) continue;
    seeds.push({
      production: item.production,
      dot: item.dot + 1,
      lookaheads: [...item.lookaheads],
    });
  }
  if (seeds.length === 0) return [];
  return lr1 && firstFollow
    ? closureLr1(seeds, prepared, firstFollow)
    : closureLr0(seeds, prepared);
}

function buildStates(
  prepared: Prepared,
  lr1: boolean,
  firstFollow: FirstFollow | null,
): LrState[] {
  const startItems = lr1
    ? closureLr1(
        [{ production: 0, dot: 0, lookaheads: [END] }],
        prepared,
        firstFollow as FirstFollow,
      )
    : closureLr0([{ production: 0, dot: 0, lookaheads: [] }], prepared);
  const states: LrState[] = [];
  const byKey = new Map<string, LrState>();
  const queue: LrState[] = [];

  const addState = (items: LrItem[]): LrState => {
    const key = items.map((item) => itemKey(item, lr1)).join('|');
    const existing = byKey.get(key);
    if (existing) return existing;
    const state: LrState = { id: states.length, items, transitions: new Map() };
    states.push(state);
    byKey.set(key, state);
    queue.push(state);
    return state;
  };

  addState(startItems);
  while (queue.length > 0) {
    const state = queue.shift() as LrState;
    const after = new Map<string, LrItem[]>();
    for (const item of state.items) {
      const production = prepared.productions[item.production];
      const symbol = production.rhs[item.dot];
      if (!symbol) continue;
      const list = after.get(symbol.name) ?? [];
      list.push(item);
      after.set(symbol.name, list);
    }
    for (const symbolName of prepared.symbolOrder) {
      if (!after.has(symbolName)) continue;
      const targetItems = gotoItems(
        after.get(symbolName) as LrItem[],
        symbolName,
        prepared,
        firstFollow,
        lr1,
      );
      if (targetItems.length === 0) continue;
      const target = addState(targetItems);
      state.transitions.set(symbolName, target.id);
    }
  }
  return states;
}

function coreKey(state: LrState): string {
  return [
    ...new Set(state.items.map((item) => `${item.production}:${item.dot}`)),
  ]
    .sort()
    .join('|');
}

function mergeLalr(clr: LrState[]): {
  states: LrState[];
  edges: Array<{ from: number; to: number; symbol: string }>;
} {
  const groups = new Map<string, LrState[]>();
  for (const state of clr) {
    const key = coreKey(state);
    const group = groups.get(key) ?? [];
    group.push(state);
    groups.set(key, group);
  }
  const groupKeys = [...groups.keys()].sort((a, b) => {
    const firstA = groups.get(a)?.[0]?.id ?? 0;
    const firstB = groups.get(b)?.[0]?.id ?? 0;
    return firstA - firstB;
  });
  const idByGroup = new Map<string, number>();
  groupKeys.forEach((key, index) => idByGroup.set(key, index));

  const states: LrState[] = groupKeys.map((key, index) => {
    const core = groups.get(key) as LrState[];
    const merged = new Map<string, LrItem>();
    for (const state of core) {
      for (const item of state.items) {
        const itemId = `${item.production}:${item.dot}`;
        const existing = merged.get(itemId);
        if (existing) {
          for (const lookahead of item.lookaheads) {
            if (!existing.lookaheads.includes(lookahead)) {
              existing.lookaheads.push(lookahead);
            }
          }
          existing.lookaheads.sort();
        } else {
          merged.set(itemId, {
            production: item.production,
            dot: item.dot,
            lookaheads: [...item.lookaheads].sort(),
          });
        }
      }
    }
    return {
      id: index,
      items: sortItems(merged.values()),
      transitions: new Map(),
    };
  });

  const edges: Array<{ from: number; to: number; symbol: string }> = [];
  const seen = new Set<string>();
  for (const key of groupKeys) {
    const core = groups.get(key) as LrState[];
    const from = idByGroup.get(key) as number;
    for (const state of core) {
      for (const [symbol, target] of state.transitions) {
        const targetKey = coreKey(clr[target]);
        const targetId = idByGroup.get(targetKey) as number;
        const edgeKey = `${from}:${symbol}:${targetId}`;
        if (seen.has(edgeKey)) continue;
        seen.add(edgeKey);
        states[from].transitions.set(symbol, targetId);
        edges.push({ from, to: targetId, symbol });
      }
    }
  }
  return { states: states.map((state) => ({ ...state, transitions: new Map(state.transitions) })), edges };
}

function tableFor(
  states: LrState[],
  prepared: Prepared,
  kind: LrKind,
  firstFollow: FirstFollow,
): {
  actions: Map<string, LrAction[]>;
  gotos: Map<string, number>;
  conflicts: LrConflict[];
} {
  const actions = new Map<string, LrAction[]>();
  const gotos = new Map<string, number>();
  const conflicts: LrConflict[] = [];
  const terminals = new Set([...prepared.grammar.terminals, END]);

  const addAction = (state: number, symbol: string, action: LrAction): void => {
    const key = `${state}\u0000${symbol}`;
    const list = actions.get(key) ?? [];
    list.push(action);
    actions.set(key, list);
  };

  for (const state of states) {
    for (const [symbol, target] of state.transitions) {
      if (terminals.has(symbol)) {
        addAction(state.id, symbol, { kind: 'shift', state: target });
      } else {
        gotos.set(`${state.id}\u0000${symbol}`, target);
      }
    }
    for (const item of state.items) {
      const production = prepared.productions[item.production];
      if (item.dot !== production.rhs.length) continue;
      if (item.production === 0) {
        if (kind === 'lr0' || kind === 'slr' || item.lookaheads.includes(END)) {
          addAction(state.id, END, { kind: 'accept' });
        }
        continue;
      }
      let reduceOn: readonly string[];
      if (kind === 'lr0') reduceOn = [...terminals];
      else if (kind === 'slr') {
        reduceOn = [...(firstFollow.follow.get(production.lhs) ?? [])];
      } else {
        reduceOn = item.lookaheads;
      }
      for (const terminal of reduceOn) {
        addAction(state.id, terminal, {
          kind: 'reduce',
          production: item.production,
        });
      }
    }
  }

  for (const [key, list] of actions) {
    if (list.length <= 1) continue;
    const [stateText, symbol] = key.split('\u0000');
    const state = Number(stateText);
    const hasShift = list.some((action) => action.kind === 'shift');
    const hasReduce = list.some((action) => action.kind === 'reduce');
    const hasAccept = list.some((action) => action.kind === 'accept');
    const conflictKind =
      hasAccept && hasReduce
        ? 'accept/reduce'
        : hasShift && hasReduce
          ? 'shift/reduce'
          : 'reduce/reduce';
    conflicts.push({ state, symbol, actions: list, kind: conflictKind });
  }

  return { actions, gotos, conflicts };
}

export function buildLr(grammar: Grammar, kind: LrKind): LrResult {
  const prepared = prepare(grammar);
  const firstFollow = computeFirstFollow(grammar);
  const steps: string[] = [];
  let states: LrState[];
  let edges: Array<{ from: number; to: number; symbol: string }> = [];
  let mergedFrom: number | undefined;

  if (kind === 'clr' || kind === 'lalr') {
    const clrStates = buildStates(prepared, true, firstFollow);
    if (kind === 'lalr') {
      mergedFrom = clrStates.length;
      const merged = mergeLalr(clrStates);
      states = merged.states;
      edges = merged.edges;
      steps.push(
        `LALR: merged ${clrStates.length} canonical LR(1) states into ${states.length} states by LR(0) core`,
      );
    } else {
      states = clrStates;
      steps.push(`Canonical LR(1): ${states.length} states`);
    }
  } else {
    states = buildStates(prepared, false, null);
    steps.push(`${kind.toUpperCase()}: ${states.length} LR(0) states`);
  }

  if (edges.length === 0) {
    for (const state of states) {
      for (const [symbol, target] of state.transitions) {
        edges.push({ from: state.id, to: target, symbol });
      }
    }
  }

  const table = tableFor(states, prepared, kind, firstFollow);
  for (const conflict of table.conflicts) {
    steps.push(
      `GRM003: ${conflict.kind} conflict in state I${conflict.state} on ${conflict.symbol} (${conflict.actions.length} actions)`,
    );
  }

  return {
    kind,
    augmentedStart: prepared.start,
    productions: prepared.productions,
    nonterminals: prepared.grammar.nonterminals,
    terminals: [...prepared.grammar.terminals, END],
    states,
    edges,
    actions: table.actions,
    gotos: table.gotos,
    conflicts: table.conflicts,
    status: table.conflicts.length > 0 ? 'conflict' : 'ok',
    steps,
    ...(mergedFrom !== undefined ? { mergedFrom } : {}),
  };
}

export function lrActions(
  result: LrResult,
  state: number,
  symbol: string,
): LrAction[] {
  return result.actions.get(`${state}\u0000${symbol}`) ?? [];
}

export function lrGoto(
  result: LrResult,
  state: number,
  symbol: string,
): number | undefined {
  return result.gotos.get(`${state}\u0000${symbol}`);
}

export function formatLrItem(result: LrResult, item: LrItem): string {
  const production = result.productions[item.production];
  const rhs = production.rhs.map((symbol) => symbol.name);
  rhs.splice(item.dot, 0, '·');
  const lookaheads =
    item.lookaheads.length > 0 ? ` [${item.lookaheads.join('/')}]` : '';
  return `${production.lhs} → ${rhs.join(' ')}${lookaheads}`;
}

export interface LrTraceRow {
  step: number;
  /** State stack, top on the right. */
  stateStack: string;
  /** Grammar symbol stack, bottom sentinel on the left. */
  symbolStack: string;
  input: string;
  /** Top state consulted in ACTION at this step. */
  state: number;
  /** Lookahead terminal used for the ACTION lookup. */
  symbol: string;
  action: 'shift' | 'reduce' | 'accept' | 'error';
  production?: number;
  /** Automaton state that owns the transition taken (shift state, or state after popping). */
  fromState?: number;
  /** Automaton state reached (shift target or GOTO target). */
  toState?: number;
  /** Transition label of the automaton edge taken (shifted terminal or reduced LHS). */
  edgeSymbol?: string;
  note?: string;
}

export interface LrRunResult {
  accepted: boolean;
  status: 'ok' | 'conflict' | 'error' | 'limit';
  rows: LrTraceRow[];
  error?: string;
}

/**
 * Table-driven LR driver over a real ACTION/GOTO table. Refuses to guess when
 * the table has conflicts, and reports the exact table cell for every step so
 * the UI can highlight the consulted cell and automaton transition.
 */
export function runLr(
  result: LrResult,
  inputTokens: readonly string[],
): LrRunResult {
  if (result.conflicts.length > 0) {
    return {
      accepted: false,
      status: 'conflict',
      rows: [],
      error: `The ${result.kind.toUpperCase()} table has conflicts; no deterministic parse is possible.`,
    };
  }
  if (result.states.length === 0) {
    return {
      accepted: false,
      status: 'error',
      rows: [],
      error: 'The automaton has no states; nothing to drive.',
    };
  }
  const stateStack: number[] = [0];
  const symbolStack: string[] = [];
  const input = [...inputTokens, END];
  let inputIndex = 0;
  const rows: LrTraceRow[] = [];
  const maxSteps = 1000;

  for (let step = 1; step <= maxSteps; step += 1) {
    const state = stateStack[stateStack.length - 1];
    const lookahead = input[inputIndex] ?? END;
    const stateStackText = stateStack.map((id) => `I${id}`).join(' ');
    const symbolStackText = [END, ...symbolStack].join(' ');
    const inputText = input.slice(inputIndex).join(' ');
    const actions = lrActions(result, state, lookahead);
    if (actions.length === 0) {
      rows.push({
        step,
        stateStack: stateStackText,
        symbolStack: symbolStackText,
        input: inputText,
        state,
        symbol: lookahead,
        action: 'error',
        note: `No ACTION[I${state}, ${lookahead}]`,
      });
      return {
        accepted: false,
        status: 'error',
        rows,
        error: `No ACTION[I${state}, ${lookahead}]`,
      };
    }
    if (actions.length > 1) {
      return {
        accepted: false,
        status: 'conflict',
        rows,
        error: `Conflict at ACTION[I${state}, ${lookahead}]`,
      };
    }
    const action = actions[0];
    if (action.kind === 'shift') {
      const target = action.state as number;
      rows.push({
        step,
        stateStack: stateStackText,
        symbolStack: symbolStackText,
        input: inputText,
        state,
        symbol: lookahead,
        action: 'shift',
        fromState: state,
        toState: target,
        edgeSymbol: lookahead,
        note: `shift ${lookahead}, goto I${target}`,
      });
      stateStack.push(target);
      symbolStack.push(lookahead);
      inputIndex += 1;
      continue;
    }
    if (action.kind === 'reduce') {
      const productionId = action.production as number;
      const production = result.productions[productionId];
      const popCount = production.rhs.length;
      stateStack.length -= popCount;
      symbolStack.length -= popCount;
      const fromState = stateStack[stateStack.length - 1];
      const gotoState = lrGoto(result, fromState, production.lhs);
      const rhs = production.rhs.map((symbol) => symbol.name).join(' ') || 'ε';
      rows.push({
        step,
        stateStack: stateStackText,
        symbolStack: symbolStackText,
        input: inputText,
        state,
        symbol: lookahead,
        action: 'reduce',
        production: productionId,
        fromState,
        toState: gotoState,
        edgeSymbol: production.lhs,
        note: `P${productionId}: ${production.lhs} → ${rhs}${gotoState !== undefined ? `; goto I${gotoState}` : ''}`,
      });
      if (gotoState === undefined) {
        return {
          accepted: false,
          status: 'error',
          rows,
          error: `No GOTO[I${fromState}, ${production.lhs}] after reducing P${productionId}`,
        };
      }
      stateStack.push(gotoState);
      symbolStack.push(production.lhs);
      continue;
    }
    rows.push({
      step,
      stateStack: stateStackText,
      symbolStack: symbolStackText,
      input: inputText,
      state,
      symbol: lookahead,
      action: 'accept',
    });
    return { accepted: true, status: 'ok', rows };
  }
  return {
    accepted: false,
    status: 'limit',
    rows,
    error: `LR driver exceeded ${maxSteps} steps`,
  };
}
