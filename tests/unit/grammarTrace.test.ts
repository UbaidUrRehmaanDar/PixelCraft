import { describe, expect, it } from 'vitest';
import { parseGrammarText, tokenizeLabInput } from '../../core/grammar/model.ts';
import { buildLl1Table, runLl1 } from '../../core/grammar/ll1.ts';
import { buildLr, runLr } from '../../core/grammar/lr.ts';
import { getPreset } from '../../core/grammar/presets.ts';

function expressionGrammar() {
  const preset = getPreset('ll-expression');
  if (!preset) throw new Error('ll-expression preset is missing');
  return parseGrammarText(preset.grammar);
}

describe('LL(1) trace table references', () => {
  it('records the consulted cell and production for each expansion', () => {
    const grammar = expressionGrammar();
    const ll1 = buildLl1Table(grammar);
    const run = runLl1(grammar, ll1, tokenizeLabInput('id + id', grammar.terminals));
    expect(run.accepted).toBe(true);
    const expanded = run.rows.filter((row) => row.nonterminal !== undefined);
    expect(expanded.length).toBeGreaterThan(0);
    expect(expanded.every((row) => typeof row.terminal === 'string' && row.terminal.length > 0)).toBe(
      true,
    );
    expect(run.rows.some((row) => row.productionId !== undefined)).toBe(true);
  });
});

describe('LR driver', () => {
  it('accepts a real expression with shift/reduce steps over the SLR table', () => {
    const grammar = expressionGrammar();
    const lr = buildLr(grammar, 'slr');
    expect(lr.status).toBe('ok');
    const run = runLr(lr, tokenizeLabInput('id + id * id', grammar.terminals));
    expect(run.accepted).toBe(true);
    expect(run.status).toBe('ok');
    expect(run.rows.some((row) => row.action === 'shift')).toBe(true);
    expect(run.rows.some((row) => row.action === 'reduce')).toBe(true);
    expect(run.rows[run.rows.length - 1].action).toBe('accept');
    const shift = run.rows.find((row) => row.action === 'shift');
    expect(shift?.fromState).toBe(0);
    expect(shift?.toState).toBeDefined();
    expect(shift?.edgeSymbol).toBe('id');
    const reduce = run.rows.find((row) => row.action === 'reduce');
    expect(reduce?.fromState).toBeDefined();
    expect(reduce?.edgeSymbol).toBeDefined();
    expect(reduce?.toState).toBeDefined();
  });

  it('reports the exact ACTION cell for invalid input', () => {
    const grammar = expressionGrammar();
    const lr = buildLr(grammar, 'slr');
    const run = runLr(lr, tokenizeLabInput('id +', grammar.terminals));
    expect(run.accepted).toBe(false);
    expect(run.status).toBe('error');
    const last = run.rows[run.rows.length - 1];
    expect(last.action).toBe('error');
    expect(last.note).toContain(`ACTION[I${last.state}, ${last.symbol}]`);
  });

  it('refuses conflicted tables instead of guessing', () => {
    const grammar = expressionGrammar();
    const lr = buildLr(grammar, 'lr0');
    expect(lr.conflicts.length).toBeGreaterThan(0);
    const run = runLr(lr, tokenizeLabInput('id', grammar.terminals));
    expect(run.accepted).toBe(false);
    expect(run.status).toBe('conflict');
    expect(run.rows).toHaveLength(0);
  });
});
