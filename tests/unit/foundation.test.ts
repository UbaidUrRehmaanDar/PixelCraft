import { describe, expect, it } from 'vitest';
import { DEFAULT_LIMITS, HARD_LIMITS, clampLimits } from '../../core/common/limits.ts';
import { createRunId, fnv1a, IdFactory, sanitizeFileName } from '../../core/common/ids.ts';
import { runFixture, validateFixture } from '../../core/testing/fixtureRunner.ts';
import type { Fixture } from '../../core/testing/fixtureRunner.ts';

describe('limits and ids', () => {
  it('keeps defaults under hard caps', () => {
    for (const key of Object.keys(DEFAULT_LIMITS) as (keyof typeof DEFAULT_LIMITS)[]) {
      expect(DEFAULT_LIMITS[key]).toBeLessThanOrEqual(HARD_LIMITS[key]);
    }
    expect(clampLimits({ instructionBudget: 99_999_999 }).instructionBudget).toBe(
      HARD_LIMITS.instructionBudget,
    );
    expect(clampLimits({ sourceBytes: -3 }).sourceBytes).toBe(1);
  });

  it('creates unique stable ids and safe filenames', () => {
    const ids = new IdFactory();
    expect(ids.next('tok')).toBe('tok:1');
    expect(ids.next('tok')).toBe('tok:2');
    expect(ids.next('ast')).toBe('ast:1');
    ids.reset();
    expect(ids.next('tok')).toBe('tok:1');

    const id = createRunId(0, () => 0);
    expect(id).toBe('run-0-0000');
    expect(fnv1a('abc')).toBe(fnv1a('abc'));
    expect(fnv1a('abc')).not.toBe(fnv1a('abd'));
    expect(sanitizeFileName('../bad name!.pxl')).toBe('..-bad-name-.pxl');
    expect(sanitizeFileName('')).toBe('pixelcraft');
  });
});

describe('fixture runner', () => {
  const fixture: Fixture = {
    version: 1,
    id: 'p1-keywords',
    kind: 'lexer',
    description: 'A minimal declared fixture',
    input: 'let x : int = 1;',
    expected: { status: 'ok', codes: [], log: ['KW_LET', 'IDENT'] },
  };

  it('validates and compares an outcome without regenerating goldens', () => {
    expect(validateFixture(fixture)).toEqual([]);
    const check = runFixture(fixture, () => ({
      status: 'ok',
      codes: [],
      log: ['KW_LET', 'IDENT'],
      facts: {},
    }));
    expect(check).toEqual({ ok: true, failures: [] });
  });

  it('reports concrete mismatches', () => {
    const check = runFixture(fixture, () => ({
      status: 'error',
      codes: ['LEX001'],
      log: [],
      facts: {},
    }));
    expect(check.ok).toBe(false);
    expect(check.failures.join('\n')).toContain('status: expected ok, got error');
    expect(check.failures.join('\n')).toContain('codes: expected [], got [LEX001]');
  });
});
