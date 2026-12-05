import { describe, expect, it } from 'vitest';
import { parseGrammarText, tokenizeLabInput } from '../../core/grammar/model.ts';
import { computeFirstFollow, formatSet } from '../../core/grammar/firstFollow.ts';
import { buildLl1Table, runLl1 } from '../../core/grammar/ll1.ts';
import { buildLr } from '../../core/grammar/lr.ts';
import {
  computeOperatorPrecedence,
  parseOperatorPrecedence,
} from '../../core/grammar/operatorPrecedence.ts';
import { findAmbiguityWitness } from '../../core/grammar/ambiguity.ts';
import {
  eliminateLeftRecursion,
  leftFactor,
} from '../../core/grammar/transforms.ts';
import { GRAMMAR_PRESETS, getPreset } from '../../core/grammar/presets.ts';

const LL = getPreset('ll-expression')?.grammar as string;
const LR0 = getPreset('lr0')?.grammar as string;
const SLR_NOT_LR0 = getPreset('slr-not-lr0')?.grammar as string;
const CLR_NOT_SLR = getPreset('clr-not-slr')?.grammar as string;
const CLR_NOT_LALR = getPreset('clr-not-lalr')?.grammar as string;
const AMBIGUOUS = getPreset('ambiguous-expression')?.grammar as string;
const NULLABLE = getPreset('nullable-chain')?.grammar as string;
const OPERATOR = getPreset('operator-grammar')?.grammar as string;

function parse(text: string) {
  return parseGrammarText(text);
}

describe('grammar text model', () => {
  it('parses quoted terminals, alternatives and epsilon', () => {
    const grammar = parse(`S -> 'a' A | ε
A -> 'b' | 'c'`);
    expect(grammar.start).toBe('S');
    expect(grammar.nonterminals).toEqual(['S', 'A']);
    expect(grammar.terminals).toEqual(['a', 'b', 'c']);
    expect(grammar.productions).toHaveLength(4);
    expect(grammar.productions.some((production) => production.rhs.length === 0)).toBe(true);
  });

  it('rejects malformed grammar text', () => {
    expect(() => parse('S = a')).toThrow(/expected "A ->/);
    expect(() => parse('')).toThrow(/empty/);
  });

  it('tokenizes lab input by longest terminal match', () => {
    const grammar = parse(`S -> id '+' id`);
    expect(tokenizeLabInput('id+id', grammar.terminals)).toEqual(['id', '+', 'id']);
    expect(tokenizeLabInput('id + id', grammar.terminals)).toEqual(['id', '+', 'id']);
  });

  it('every preset parses', () => {
    for (const preset of GRAMMAR_PRESETS) {
      expect(() => parse(preset.grammar)).not.toThrow();
    }
  });
});

describe('nullable, FIRST and FOLLOW', () => {
  it('matches the hand-computed nullable chain', () => {
    const grammar = parse(NULLABLE);
    const result = computeFirstFollow(grammar);
    expect([...result.nullable].sort()).toEqual(['A', 'B', 'S']);
    expect(formatSet(result.first.get('S'))).toBe('{ a, b, ε }');
    expect(formatSet(result.follow.get('A'))).toBe('{ b, $ }');
    expect(formatSet(result.follow.get('B'))).toBe('{ $ }');
    expect(formatSet(result.follow.get('S'))).toBe('{ $ }');
  });

  it('matches the LL expression sets', () => {
    const grammar = parse(LL);
    const result = computeFirstFollow(grammar);
    expect([...((result.first.get('E')) ?? [])].sort()).toEqual(['(', 'id']);
    expect([...((result.first.get("E'")) ?? [])].sort()).toEqual(['+', 'ε']);
    expect([...((result.follow.get('E')) ?? [])].sort()).toEqual(['$', ')']);
    expect([...((result.follow.get("E'")) ?? [])].sort()).toEqual(['$', ')']);
    expect([...((result.follow.get('T')) ?? [])].sort()).toEqual(['$', ')', '+']);
  });

  it('never puts epsilon in FOLLOW', () => {
    for (const preset of GRAMMAR_PRESETS) {
      const grammar = parse(preset.grammar);
      const result = computeFirstFollow(grammar);
      for (const set of result.follow.values()) {
        expect(set.has('ε')).toBe(false);
      }
    }
  });
});

describe('LL(1) table and driver', () => {
  it('builds a conflict-free table for the LL grammar', () => {
    const grammar = parse(LL);
    const result = buildLl1Table(grammar);
    expect(result.status).toBe('ok');
    expect(result.conflicts).toEqual([]);
  });

  it('accepts a valid input and rejects an invalid one', () => {
    const grammar = parse(LL);
    const table = buildLl1Table(grammar);
    const tokens = tokenizeLabInput('id + id * id', grammar.terminals);
    const accepted = runLl1(grammar, table, tokens);
    expect(accepted.accepted).toBe(true);
    expect(accepted.status).toBe('ok');
    expect(accepted.rows.length).toBeGreaterThan(5);
    const rejected = runLl1(grammar, table, tokenizeLabInput('id + * id', grammar.terminals));
    expect(rejected.accepted).toBe(false);
  });

  it('reports a FIRST/FIRST conflict for the ambiguous grammar', () => {
    const result = buildLl1Table(parse(AMBIGUOUS));
    expect(result.status).toBe('conflict');
    expect(result.conflicts.length).toBeGreaterThan(0);
    expect(result.conflicts.some((cell) => cell.conflict?.kind === 'first/first')).toBe(true);
  });

  it('fills epsilon productions through FOLLOW', () => {
    const result = buildLl1Table(parse(LL));
    const cell = [...result.table.values()].find(
      (entry) => entry.actions.some((action) => action.reason === 'follow'),
    );
    expect(cell).toBeDefined();
  });
});

describe('LR family', () => {
  it('builds a conflict-free LR(0) automaton for the LR0 preset', () => {
    const result = buildLr(parse(LR0), 'lr0');
    expect(result.status).toBe('ok');
    expect(result.conflicts).toEqual([]);
    expect(result.states.length).toBeGreaterThan(3);
    expect(result.edges.length).toBeGreaterThan(3);
  });

  it('distinguishes SLR(1) from LR(0)', () => {
    const grammar = parse(SLR_NOT_LR0);
    expect(buildLr(grammar, 'lr0').conflicts.length).toBeGreaterThan(0);
    expect(buildLr(grammar, 'slr').conflicts).toEqual([]);
  });

  it('distinguishes CLR(1) from SLR(1)', () => {
    const grammar = parse(CLR_NOT_SLR);
    expect(buildLr(grammar, 'slr').conflicts.length).toBeGreaterThan(0);
    expect(buildLr(grammar, 'clr').conflicts).toEqual([]);
    expect(buildLr(grammar, 'lalr').conflicts).toEqual([]);
  });

  it('distinguishes CLR(1) from LALR(1)', () => {
    const grammar = parse(CLR_NOT_LALR);
    const clr = buildLr(grammar, 'clr');
    const lalr = buildLr(grammar, 'lalr');
    expect(clr.conflicts).toEqual([]);
    expect(lalr.conflicts.length).toBeGreaterThan(0);
    expect(lalr.conflicts.some((conflict) => conflict.kind === 'reduce/reduce')).toBe(true);
    expect(lalr.mergedFrom).toBeGreaterThan(lalr.states.length);
  });

  it('keeps LR(1) lookaheads distinct and LALR cores merged', () => {
    const grammar = parse(CLR_NOT_SLR);
    const clr = buildLr(grammar, 'clr');
    const lalr = buildLr(grammar, 'lalr');
    const clrLookaheads = clr.states.flatMap((state) =>
      state.items.flatMap((item) => item.lookaheads.length),
    );
    expect(clrLookaheads.every((count) => count === 1)).toBe(true);
    expect(
      lalr.states.some((state) =>
        state.items.some((item) => item.lookaheads.length > 1),
      ),
    ).toBe(true);
  });
});

describe('operator precedence', () => {
  it('computes FIRSTVT/LASTVT and relations for the expression grammar', () => {
    const result = computeOperatorPrecedence(parse(OPERATOR));
    expect(result.eligible).toBe(true);
    expect(result.status).toBe('ok');
    expect([...(result.firstvt.get('E') ?? [])].sort()).toEqual(['(', '*', '+', 'id']);
    expect([...(result.lastvt.get('E') ?? [])].sort()).toEqual([')', '*', '+', 'id']);
    expect(result.relations.get("'+\u0000'*") ?? result.relations.get("+\u0000*")).toBeDefined();
    expect(result.relations.size).toBeGreaterThan(4);
  });

  it('accepts id + id * id and rejects a broken input', () => {
    const grammar = parse(OPERATOR);
    const result = computeOperatorPrecedence(grammar);
    const tokens = tokenizeLabInput('id + id * id', grammar.terminals);
    const accepted = parseOperatorPrecedence(grammar, result, tokens);
    expect(accepted.accepted).toBe(true);
    expect(accepted.status).toBe('ok');
    const rejected = parseOperatorPrecedence(
      grammar,
      result,
      tokenizeLabInput('id + * id', grammar.terminals),
    );
    expect(rejected.accepted).toBe(false);
  });

  it('rejects grammars with epsilon or adjacent nonterminals', () => {
    expect(computeOperatorPrecedence(parse('S -> A B\nA -> id\nB -> id')).eligible).toBe(false);
    expect(computeOperatorPrecedence(parse("S -> 'a' | ε")).eligible).toBe(false);
  });
});

describe('bounded ambiguity', () => {
  it('finds two derivations for id + id * id', () => {
    const result = findAmbiguityWitness(parse(AMBIGUOUS));
    expect(result.status).toBe('witness');
    expect(result.witness?.terminalString.replace(/\s+/g, ' ')).toMatch(/^id \+ id/);
    expect(result.witness?.derivations).toHaveLength(2);
    expect(result.witness?.derivations[0].join('|')).not.toBe(
      result.witness?.derivations[1].join('|'),
    );
  });

  it('does not claim unambiguity when no witness is found', () => {
    const result = findAmbiguityWitness(parse(LL));
    expect(['no-witness', 'inconclusive']).toContain(result.status);
    expect(result.note).toMatch(/not proof of unambiguity/);
  });
});

describe('grammar transformations', () => {
  it('removes direct left recursion', () => {
    const result = eliminateLeftRecursion(parse(`A -> A 'a' | 'b'`));
    expect(result.text).not.toMatch(/A -> A/);
    expect(result.text).toContain("A'");
    expect(result.steps.join(' ')).toContain('Eliminated direct left recursion');
  });

  it('removes indirect left recursion', () => {
    const result = eliminateLeftRecursion(
      parse(`S -> A 'a' | 'b'\nA -> S 'c' | 'd'`),
    );
    expect(result.text).not.toMatch(/A -> S/);
    expect(result.text).not.toMatch(/A -> A/);
  });

  it('left-factors a shared prefix', () => {
    const result = leftFactor(parse(`S -> 'a' 'b' | 'a' 'c' | 'd'`));
    expect(result.text).toContain("S -> 'd' | 'a' S'");
    expect(result.text).toContain("S' -> 'b' | 'c'");
  });
});

describe('instructor-mandated LALR witness', () => {
  it('shows the reduce/reduce conflict created by merging CLR(1) states', () => {
    // The recorded ruling mandates this exact grammar as the witness.
    const preset = getPreset('clr-not-lalr');
    expect(preset).toBeDefined();
    if (!preset) return;
    const grammar = parseGrammarText(preset.grammar);

    const clr = buildLr(grammar, 'clr');
    const lalr = buildLr(grammar, 'lalr');

    // Canonical LR(1) is conflict-free; only the merge introduces the conflict.
    expect(clr.conflicts).toEqual([]);
    expect(lalr.status).toBe('conflict');
    expect(lalr.mergedFrom).toBeGreaterThan(0);

    const reduceReduce = lalr.conflicts.filter((conflict) => conflict.kind === 'reduce/reduce');
    expect(reduceReduce.length).toBeGreaterThan(0);

    // The merged conflict must be between reducing A -> c and B -> c.
    const conflicted = reduceReduce[0];
    const reducedLhs = conflicted.actions
      .filter((action) => action.kind === 'reduce' && action.production !== undefined)
      .map((action) => lalr.productions[action.production as number]?.lhs)
      .sort();
    expect(reducedLhs).toEqual(['A', 'B']);
  });
});
