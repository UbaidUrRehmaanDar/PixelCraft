import type { Nfa } from './nfa.ts';
import { epsilonClosure, moveOnChar } from './nfa.ts';
import type { Dfa } from './dfa.ts';
import { dfaTransition } from './dfa.ts';

export interface SimulationRow {
  index: number;
  char: string;
  from: string;
  to: string | null;
  ok: boolean;
}

export interface SimulationResult {
  accepted: boolean;
  rows: SimulationRow[];
  stoppedAt: number | null;
}

export function simulateDfa(dfa: Dfa, input: string): SimulationResult {
  const rows: SimulationRow[] = [];
  let current: string | null = dfa.start;
  for (let index = 0; index < input.length; index += 1) {
    const char = input[index];
    const next: string | null =
      current === null ? null : dfaTransition(dfa, current, char);
    rows.push({
      index,
      char,
      from: current ?? '—',
      to: next,
      ok: next !== null,
    });
    current = next;
    if (current === null) {
      return { accepted: false, rows, stoppedAt: index };
    }
  }
  return {
    accepted: current !== null && dfa.accepting.includes(current),
    rows,
    stoppedAt: null,
  };
}

/** Independent NFA simulation used as a differential oracle for the DFA. */
export function simulateNfa(nfa: Nfa, input: string): boolean {
  let active = new Set<number>(
    epsilonClosure(nfa.states, [nfa.start]),
  );
  for (const char of input) {
    const moved = moveOnChar(nfa.states, active, char);
    if (moved.length === 0) return false;
    active = new Set<number>(epsilonClosure(nfa.states, moved));
  }
  return active.has(nfa.accept);
}
