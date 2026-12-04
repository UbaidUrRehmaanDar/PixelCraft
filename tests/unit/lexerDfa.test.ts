import { describe, expect, it } from 'vitest';
import { lex } from '../../core/lexer/lexer.ts';
import {
  DFA_STATES,
  DFA_TRANSITIONS,
  LEX_STATES,
  findMissingTransition,
  transitionDefined,
} from '../../core/lexer/dfa.ts';
import { EXAMPLES } from '../../ui/editor/samples.ts';

const CORPUS = [
  ...EXAMPLES.map((example) => example.source),
  'let x : int = 10;',
  'x>=5&&y!=3',
  '// comment\nprint(x);',
  '"a\\n\\t\\"\\\\b"',
  '',
  '3.5',
  '3.',
  '12abc',
  '99999999999',
  'let s : string = "abc',
  'a & b | c',
  'let @ x;',
  'x += 1; y -= 2;',
  'if (x <= 3 || !flag) { break; }',
];

describe('master DFA conformance', () => {
  it('declares unique states and only known transition endpoints', () => {
    expect(new Set(DFA_STATES.map((state) => state.id)).size).toBe(DFA_STATES.length);
    const ids = new Set(DFA_STATES.map((state) => state.id));
    for (const transition of DFA_TRANSITIONS) {
      expect(ids.has(transition.from)).toBe(true);
      expect(ids.has(transition.to)).toBe(true);
    }
  });

  it('covers every real scanner transition in the corpus', () => {
    const problems: string[] = [];
    for (const source of CORPUS) {
      for (const step of lex(source).steps) {
        const missing = findMissingTransition(step.from, step.to, step.charClass, step.char);
        if (missing) {
          problems.push(`${JSON.stringify(source.slice(0, 24))}: ${missing}`);
        }
      }
    }
    expect(problems).toEqual([]);
  });

  it('reaches every declared state from the corpus except none left untested', () => {
    const seen = new Set<string>();
    for (const source of CORPUS) {
      for (const step of lex(source).steps) {
        seen.add(step.from);
        seen.add(step.to);
      }
    }
    const missing = DFA_STATES.map((state) => state.id).filter((id) => !seen.has(id));
    expect(missing).toEqual([]);
  });

  it('keeps the committed-number error path explicit', () => {
    expect(transitionDefined('INT', 'DOT', 'dot', '.')).toBe(true);
    expect(transitionDefined('DOT', 'BAD_NUM', 'EOF', '')).toBe(true);
    expect(transitionDefined('INT', 'BAD_NUM', 'letter', 'a')).toBe(true);
    expect(transitionDefined('BAD_NUM', 'S', 'whitespace', ' ')).toBe(true);
  });

  it('never allows a valid INT accept from a malformed suffix', () => {
    const result = lex('12abc');
    expect(result.tokens.map((token) => token.kind)).toEqual(['EOF']);
    expect(result.steps.some((step) => step.to === LEX_STATES.BAD_NUM)).toBe(true);
  });
});
