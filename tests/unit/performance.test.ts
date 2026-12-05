import { performance } from 'node:perf_hooks';
import { describe, expect, it } from 'vitest';
import { lex } from '../../core/lexer/lexer.ts';
import { parse } from '../../core/parsers/recursiveDescent.ts';
import { analyze } from '../../core/semantic/analyzer.ts';
import { SymbolTable } from '../../core/semantic/symbols.ts';
import type { SemanticType } from '../../core/semantic/types.ts';

/**
 * Regression guards for two real quadratic blowups found during the G13
 * performance pass:
 *   1. `positionAt` rebuilt the line-start table per span (fixed with a cache);
 *   2. `SymbolTable.local/lookup` scanned every symbol in the scope (fixed by
 *      using the name index).
 * Both are covered by correct-results tests below plus one coarse scaling
 * check that compares two sizes measured in the same process, so it does not
 * depend on machine speed.
 */

const span = { start: 0, end: 1, line: 1, col: 1, endLine: 1, endCol: 2 };
const intType: SemanticType = 'int';

function declarationProgram(count: number): string {
  const declarations = Array.from(
    { length: count },
    (_, index) => `let v${index}:int=${index % 500};`,
  ).join('\n');
  return `canvas(320, 200);\n${declarations}\nprint(v0);\n`;
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

function timeFrontEnd(source: string): number {
  return median(
    Array.from({ length: 3 }, () => {
      const started = performance.now();
      const lexed = lex(source);
      const parsed = parse(lexed, source);
      const semantic = analyze(parsed.ast);
      expect(semantic.status, 'benchmark source must be valid').toBe('ok');
      return performance.now() - started;
    }),
  );
}

describe('symbol table scope resolution', () => {
  it('finds the innermost visible declaration and keeps duplicates per scope', () => {
    let counter = 0;
    const table = new SymbolTable(() => `sym:${++counter}`);
    const outer = table.enterScope('global', span);
    const outerX = table.declare({
      name: 'x',
      kind: 'variable',
      type: intType,
      declSpan: span,
      mutable: true,
      storageClass: 'global',
    });
    expect(table.local('x')).toBe(outerX);
    expect(table.lookup('x')).toBe(outerX);

    const inner = table.enterScope('block', span);
    const innerX = table.declare({
      name: 'x',
      kind: 'variable',
      type: intType,
      declSpan: span,
      mutable: true,
      storageClass: 'local',
    });
    expect(table.lookup('x')).toBe(innerX);
    expect(table.local('x')).toBe(innerX);

    table.exitScope();
    expect(table.lookup('x')).toBe(outerX);
    expect(table.local('x')).toBe(outerX);
    expect(table.scope(inner.id)?.closed).toBe(true);
    expect(table.scope(outer.id)?.symbols).toEqual([outerX.id]);
  });

  it('does not leak a declaration from a closed sibling scope', () => {
    let counter = 0;
    const table = new SymbolTable(() => `sym:${++counter}`);
    table.enterScope('global', span);
    table.enterScope('block', span);
    table.declare({
      name: 'hidden',
      kind: 'variable',
      type: intType,
      declSpan: span,
      mutable: true,
      storageClass: 'local',
    });
    table.exitScope();
    expect(table.lookup('hidden')).toBeUndefined();
  });
});

describe('front-end scaling', () => {
  it('grows roughly linearly rather than quadratically in source size', () => {
    // Warm up both paths so JIT state does not favour either measurement.
    timeFrontEnd(declarationProgram(50));
    const small = timeFrontEnd(declarationProgram(150));
    const large = timeFrontEnd(declarationProgram(1500));
    // 10x the declarations; a quadratic front end would be ~100x slower.
    expect(large / Math.max(small, 0.05)).toBeLessThan(20);
  });
});
