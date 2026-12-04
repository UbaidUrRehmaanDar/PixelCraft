import { describe, expect, it } from 'vitest';
import { parseRegex, RegexSyntaxError } from '../../core/regex/parser.ts';
import { buildNfa } from '../../core/regex/nfa.ts';
import { buildDfa, dfaAccepts } from '../../core/regex/dfa.ts';
import { simulateDfa, simulateNfa } from '../../core/regex/simulate.ts';

function accepts(pattern: string, input: string): boolean {
  const nfa = buildNfa(parseRegex(pattern));
  return dfaAccepts(buildDfa(nfa), input);
}

function allStrings(alphabet: string[], maxLength: number): string[] {
  const out = [''];
  let frontier = [''];
  for (let length = 1; length <= maxLength; length += 1) {
    const next: string[] = [];
    for (const prefix of frontier) {
      for (const char of alphabet) next.push(prefix + char);
    }
    out.push(...next);
    frontier = next;
  }
  return out;
}

describe('regex parser', () => {
  it('parses precedence: union < concat < repetition', () => {
    expect(parseRegex('a|bc*')).toEqual({
      kind: 'union',
      left: { kind: 'literal', char: 'a' },
      right: {
        kind: 'concat',
        left: { kind: 'literal', char: 'b' },
        right: { kind: 'star', child: { kind: 'literal', char: 'c' } },
      },
    });
  });

  it('expands character-class ranges', () => {
    const node = parseRegex('[a-c0-2]');
    expect(node).toEqual({ kind: 'class', chars: ['0', '1', '2', 'a', 'b', 'c'], negated: false });
  });

  it('rejects malformed patterns with a position', () => {
    for (const pattern of ['(', '[a-', 'a)', '*a', '[z-a]', '[]']) {
      try {
        parseRegex(pattern);
        throw new Error(`expected failure for ${pattern}`);
      } catch (error) {
        expect(error).toBeInstanceOf(RegexSyntaxError);
        expect((error as RegexSyntaxError).position).toBeGreaterThanOrEqual(0);
      }
    }
  });
});

describe('Thompson NFA and subset DFA', () => {
  it('builds a nonempty epsilon automaton for epsilon', () => {
    const nfa = buildNfa(parseRegex(''));
    expect(nfa.states.length).toBeGreaterThan(1);
    expect(accepts('', '')).toBe(true);
    expect(accepts('', 'a')).toBe(false);
  });

  it('accepts the canonical (a|b)*abb language', () => {
    expect(accepts('(a|b)*abb', 'abb')).toBe(true);
    expect(accepts('(a|b)*abb', 'aabb')).toBe(true);
    expect(accepts('(a|b)*abb', 'babb')).toBe(true);
    expect(accepts('(a|b)*abb', 'ab')).toBe(false);
    expect(accepts('(a|b)*abb', 'abba')).toBe(false);
  });

  it('accepts digit runs with + and optional digits with ?', () => {
    expect(accepts('[0-9]+', '123')).toBe(true);
    expect(accepts('[0-9]+', '')).toBe(false);
    expect(accepts('a?b', 'b')).toBe(true);
    expect(accepts('a?b', 'ab')).toBe(true);
    expect(accepts('a?b', 'aab')).toBe(false);
  });

  it('simulates the DFA with a concrete trace', () => {
    const dfa = buildDfa(buildNfa(parseRegex('ab')));
    const result = simulateDfa(dfa, 'ab');
    expect(result.accepted).toBe(true);
    expect(result.rows).toHaveLength(2);
    expect(result.rows[0]).toMatchObject({ index: 0, char: 'a', from: 'D0', ok: true });
    expect(result.rows[1].ok).toBe(true);
    expect(simulateDfa(dfa, 'ax').accepted).toBe(false);
    expect(simulateDfa(dfa, 'ax').stoppedAt).toBe(1);
  });

  it('agrees with independent NFA simulation on all bounded strings', () => {
    const patterns = ['(a|b)*abb', 'a?b', 'a+b*', '(ab|ba)*', 'a|b', '(a|b)(a|b)'];
    const strings = allStrings(['a', 'b'], 5);
    for (const pattern of patterns) {
      const nfa = buildNfa(parseRegex(pattern));
      const dfa = buildDfa(nfa);
      for (const input of strings) {
        const byDfa = dfaAccepts(dfa, input);
        const byNfa = simulateNfa(nfa, input);
        expect({ pattern, input, byDfa }).toEqual({ pattern, input, byDfa: byNfa });
      }
    }
  });

  it('is deterministic: no state has two targets for one character', () => {
    const dfa = buildDfa(buildNfa(parseRegex('(a|b)*abb')));
    for (const state of dfa.states) {
      const chars = state.edges.flatMap((edge) => edge.chars);
      expect(new Set(chars).size).toBe(chars.length);
    }
  });
});
