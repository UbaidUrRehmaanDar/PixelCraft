import { describe, expect, it } from 'vitest';
import {
  DIAGNOSTIC_CODES,
  DIAGNOSTIC_PREFIXES,
  allDiagnosticCodes,
  diagnosticPrefixOf,
  isPrimaryDiagnosticCode,
  legacyAliasFor,
  resolveDiagnosticCode,
} from '../../core/common/diagnosticCodes.ts';

describe('diagnostic registry', () => {
  it('has globally unique primary codes', () => {
    const codes = allDiagnosticCodes();
    expect(new Set(codes).size).toBe(codes.length);
    expect(codes.length).toBeGreaterThan(60);
  });

  it('groups every code under a known prefix', () => {
    for (const code of allDiagnosticCodes()) {
      expect(DIAGNOSTIC_PREFIXES).toContain(diagnosticPrefixOf(code));
      expect(code).toMatch(/^[A-Z]{3}[0-9]{3}$/);
    }
    for (const prefix of DIAGNOSTIC_PREFIXES) {
      expect(DIAGNOSTIC_CODES[prefix].length).toBeGreaterThan(0);
    }
  });

  it('rejects legacy ids as primary codes but resolves them as aliases', () => {
    expect(isPrimaryDiagnosticCode('T01')).toBe(false);
    expect(resolveDiagnosticCode('T01')).toBe('TYP001');
    expect(resolveDiagnosticCode('C001')).toBe('TGT001');
    expect(resolveDiagnosticCode('L01')).toBe('LEX007');
    expect(resolveDiagnosticCode('NOPE')).toBeNull();
  });

  it('can report the legacy aliases for a primary code', () => {
    expect(legacyAliasFor('TYP010')).toContain('F10');
    expect(legacyAliasFor('SEM011')).toContain('C01');
  });
});
