import type { RegexNode } from './ast.ts';

export interface NfaEdge {
  chars: string[];
  to: number;
}

export interface NfaState {
  id: number;
  epsilon: number[];
  edges: NfaEdge[];
  label: string;
}

export interface Nfa {
  states: NfaState[];
  start: number;
  accept: number;
  alphabet: string[];
}

export interface NfaFragment {
  start: number;
  end: number;
}

class NfaBuilder {
  readonly states: NfaState[] = [];

  fresh(label: string): number {
    const id = this.states.length;
    this.states.push({ id, epsilon: [], edges: [], label });
    return id;
  }

  addEpsilon(from: number, to: number): void {
    this.states[from].epsilon.push(to);
  }

  build(node: RegexNode): NfaFragment {
    switch (node.kind) {
      case 'epsilon': {
        const start = this.fresh('ε');
        const end = this.fresh('ε');
        this.addEpsilon(start, end);
        return { start, end };
      }
      case 'literal': {
        const start = this.fresh('char');
        const end = this.fresh('accept');
        this.states[start].edges.push({ chars: [node.char], to: end });
        return { start, end };
      }
      case 'class': {
        const start = this.fresh('class');
        const end = this.fresh('accept');
        this.states[start].edges.push({ chars: expandClass(node.chars, node.negated), to: end });
        return { start, end };
      }
      case 'concat': {
        const left = this.build(node.left);
        const right = this.build(node.right);
        this.addEpsilon(left.end, right.start);
        return { start: left.start, end: right.end };
      }
      case 'union': {
        const left = this.build(node.left);
        const right = this.build(node.right);
        const start = this.fresh('split');
        const end = this.fresh('join');
        this.addEpsilon(start, left.start);
        this.addEpsilon(start, right.start);
        this.addEpsilon(left.end, end);
        this.addEpsilon(right.end, end);
        return { start, end };
      }
      case 'star': {
        const body = this.build(node.child);
        const start = this.fresh('split');
        const end = this.fresh('join');
        this.addEpsilon(start, body.start);
        this.addEpsilon(start, end);
        this.addEpsilon(body.end, body.start);
        this.addEpsilon(body.end, end);
        return { start, end };
      }
      case 'plus': {
        const body = this.build(node.child);
        const start = this.fresh('split');
        const end = this.fresh('join');
        this.addEpsilon(start, body.start);
        this.addEpsilon(body.end, body.start);
        this.addEpsilon(body.end, end);
        return { start, end };
      }
      case 'optional': {
        const body = this.build(node.child);
        const start = this.fresh('split');
        const end = this.fresh('join');
        this.addEpsilon(start, body.start);
        this.addEpsilon(start, end);
        this.addEpsilon(body.end, end);
        return { start, end };
      }
    }
  }
}

const PRINTABLE = Array.from({ length: 95 }, (_, index) =>
  String.fromCharCode(32 + index),
);

export function expandClass(chars: readonly string[], negated: boolean): string[] {
  if (!negated) return [...chars];
  const set = new Set(chars);
  return PRINTABLE.filter((char) => !set.has(char));
}

function collectAlphabet(states: readonly NfaState[]): string[] {
  const alphabet = new Set<string>();
  for (const state of states) {
    for (const edge of state.edges) {
      for (const char of edge.chars) alphabet.add(char);
    }
  }
  return [...alphabet].sort();
}

export function buildNfa(node: RegexNode): Nfa {
  const builder = new NfaBuilder();
  const fragment = builder.build(node);
  const states = builder.states;
  // A single accept state for the whole expression.
  const accept = builder.fresh('accept');
  builder.addEpsilon(fragment.end, accept);
  states[accept].label = 'accept';
  return {
    states,
    start: fragment.start,
    accept,
    alphabet: collectAlphabet(states),
  };
}

export function epsilonClosure(states: readonly NfaState[], seeds: Iterable<number>): number[] {
  const result = new Set<number>();
  const stack = [...seeds];
  while (stack.length > 0) {
    const id = stack.pop() as number;
    if (result.has(id)) continue;
    result.add(id);
    for (const next of states[id].epsilon) {
      if (!result.has(next)) stack.push(next);
    }
  }
  return [...result].sort((a, b) => a - b);
}

export function moveOnChar(
  states: readonly NfaState[],
  set: Iterable<number>,
  char: string,
): number[] {
  const targets = new Set<number>();
  for (const id of set) {
    for (const edge of states[id].edges) {
      if (edge.chars.includes(char)) targets.add(edge.to);
    }
  }
  return [...targets].sort((a, b) => a - b);
}
