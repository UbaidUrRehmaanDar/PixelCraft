import type { Nfa } from './nfa.ts';
import { epsilonClosure, moveOnChar } from './nfa.ts';

export interface DfaEdge {
  chars: string[];
  to: string;
}

export interface DfaState {
  id: string;
  nfaStates: number[];
  accepting: boolean;
  edges: DfaEdge[];
}

export interface Dfa {
  start: string;
  states: DfaState[];
  alphabet: string[];
  accepting: string[];
}

/**
 * Subset construction with canonical (sorted) state sets and BFS numbering.
 * Equivalence: same subset, same DFA state; state order is deterministic.
 */
export function buildDfa(nfa: Nfa): Dfa {
  const startSet = epsilonClosure(nfa.states, [nfa.start]);
  const key = (set: readonly number[]): string => set.join(',');
  const states: DfaState[] = [];
  const byKey = new Map<string, DfaState>();
  const queue: DfaState[] = [];

  const makeState = (set: number[]): DfaState => {
    const id = `D${states.length}`;
    const state: DfaState = {
      id,
      nfaStates: set,
      accepting: set.includes(nfa.accept),
      edges: [],
    };
    states.push(state);
    byKey.set(key(set), state);
    queue.push(state);
    return state;
  };

  const start = makeState(startSet);

  while (queue.length > 0) {
    const state = queue.shift() as DfaState;
    const grouped = new Map<string, { chars: string[]; to: DfaState }>();
    for (const char of nfa.alphabet) {
      const moved = moveOnChar(nfa.states, state.nfaStates, char);
      if (moved.length === 0) continue;
      const closed = epsilonClosure(nfa.states, moved);
      const closedKey = key(closed);
      let target = byKey.get(closedKey);
      if (!target) target = makeState(closed);
      const existing = grouped.get(target.id);
      if (existing) existing.chars.push(char);
      else grouped.set(target.id, { chars: [char], to: target });
    }
    state.edges = [...grouped.values()].map((entry) => ({
      chars: entry.chars,
      to: entry.to.id,
    }));
  }

  return {
    start: start.id,
    states,
    alphabet: nfa.alphabet,
    accepting: states.filter((state) => state.accepting).map((state) => state.id),
  };
}

export function dfaTransition(dfa: Dfa, from: string, char: string): string | null {
  const state = dfa.states.find((candidate) => candidate.id === from);
  if (!state) return null;
  const edge = state.edges.find((candidate) => candidate.chars.includes(char));
  return edge ? edge.to : null;
}

export function dfaAccepts(dfa: Dfa, input: string): boolean {
  let current: string | null = dfa.start;
  for (const char of input) {
    if (current === null) return false;
    current = dfaTransition(dfa, current, char);
  }
  return current !== null && dfa.accepting.includes(current);
}
