import { describe, expect, it } from 'vitest';
import {
  DiagnosticBag,
  isBlocking,
  makeDiagnostic,
  resetDiagnosticIds,
  toCompileError,
} from '../../core/common/diagnostic.ts';
import { spanFromOffsets } from '../../core/common/span.ts';

describe('diagnostics', () => {
  it('creates stable ids and carries phase, code and span', () => {
    resetDiagnosticIds();
    const span = spanFromOffsets('let x : int = "hi";', 14, 18);
    const diagnostic = makeDiagnostic({
      code: 'TYP001',
      phase: 'type',
      message: 'Cannot assign string to int',
      span,
      hint: 'Use an int value',
    });
    expect(diagnostic.id).toBe('d-1');
    expect(diagnostic.severity).toBe('error');
    expect(diagnostic.span?.line).toBe(1);
    expect(diagnostic.code).toBe('TYP001');
    expect(toCompileError(diagnostic)).toMatchObject({
      phase: 'type',
      line: 1,
      message: 'Cannot assign string to int',
    });
  });

  it('caps collected diagnostics and records truncation', () => {
    const bag = new DiagnosticBag(2);
    bag.add({ code: 'SYN001', phase: 'syntax', message: 'one' });
    bag.add({ code: 'SYN002', phase: 'syntax', message: 'two' });
    expect(bag.add({ code: 'SYN003', phase: 'syntax', message: 'three' })).toBeNull();
    expect(bag.items).toHaveLength(2);
    expect(bag.truncated).toBe(true);
    expect(bag.hasErrors).toBe(true);
    expect(isBlocking(bag.items)).toBe(true);
  });

  it('treats warnings as non-blocking', () => {
    const bag = new DiagnosticBag();
    bag.add({ code: 'CTL010', phase: 'semantic', severity: 'warning', message: 'unreachable' });
    expect(bag.hasErrors).toBe(false);
    expect(isBlocking(bag.items)).toBe(false);
  });
});
