import { describe, expect, it } from 'vitest';
import { lex } from '../../core/lexer/lexer.ts';

function kinds(source: string): string[] {
  return lex(source).tokens.map((token) => token.kind);
}

describe('lexer — golden tokens and spans', () => {
  it('scans the canonical declaration and emits exactly one EOF', () => {
    const result = lex('let x : int = 10;');
    expect(result.tokens.map((token) => token.kind)).toEqual([
      'KW_LET',
      'IDENT',
      'COLON',
      'KW_INT',
      'ASSIGN',
      'INT_LIT',
      'SEMI',
      'EOF',
    ]);
    expect(result.tokens[1]).toMatchObject({ lexeme: 'x', value: 'x' });
    expect(result.tokens[5]).toMatchObject({ lexeme: '10', value: 10 });
    expect(result.tokenCount).toBe(7);
    expect(result.diagnostics).toEqual([]);
    expect(result.tokens[0].span).toMatchObject({ line: 1, col: 1, endCol: 4 });
  });

  it('performs maximal munch on x>=5&&y!=3', () => {
    expect(kinds('x>=5&&y!=3')).toEqual([
      'IDENT', 'GE', 'INT_LIT', 'AND', 'IDENT', 'NEQ', 'INT_LIT', 'EOF',
    ]);
  });

  it('distinguishes let from letx and uses keyword lookup only after the full identifier', () => {
    const result = lex('let letx on_render on_renderx');
    expect(result.tokens.map((token) => token.kind)).toEqual([
      'KW_LET', 'IDENT', 'KW_ON_RENDER', 'IDENT', 'EOF',
    ]);
    expect(result.tokens[1].lexeme).toBe('letx');
    expect(result.tokens[3].lexeme).toBe('on_renderx');
  });

  it('scans floats; a leading dot is not part of a float', () => {
    const result = lex('3.5 7 / 2 .5');
    expect(result.tokens.map((token) => token.kind)).toEqual([
      'FLOAT_LIT', 'INT_LIT', 'SLASH', 'INT_LIT', 'INT_LIT', 'EOF',
    ]);
    expect(result.tokens[0].value).toBe(3.5);
    expect(result.diagnostics.map((d) => d.code)).toEqual(['LEX001']);
  });

  it('keeps comments and whitespace as trivia while parser tokens stay clean', () => {
    const result = lex('// hello\nlet x : int = 1; // tail');
    expect(result.tokens.map((token) => token.kind)).toEqual([
      'KW_LET', 'IDENT', 'COLON', 'KW_INT', 'ASSIGN', 'INT_LIT', 'SEMI', 'EOF',
    ]);
    expect(result.trivia.filter((item) => item.kind === 'COMMENT')).toHaveLength(2);
    expect(result.trivia[0].lexeme).toBe('// hello');
  });

  it('normalises CRLF lines while preserving offsets', () => {
    const result = lex('let a : int = 1;\r\nprint(a);');
    const print = result.tokens.find((token) => token.kind === 'KW_PRINT');
    expect(print?.span).toMatchObject({ line: 2, col: 1 });
  });

  it('decodes the four legal string escapes', () => {
    const result = lex('"a\\n\\t\\"\\\\b"');
    expect(result.tokens[0]).toMatchObject({
      kind: 'STRING_LIT',
      value: 'a\n\t"\\b',
    });
  });

  it('emits an empty file as a single EOF token', () => {
    const result = lex('');
    expect(result.tokens).toHaveLength(1);
    expect(result.tokens[0].kind).toBe('EOF');
    expect(result.tokenCount).toBe(0);
    expect(result.steps.length).toBeGreaterThan(0);
  });
});

describe('lexer — malformed input and recovery', () => {
  it('rejects a trailing decimal dot instead of falling back to INT', () => {
    const result = lex('3.');
    expect(result.diagnostics.map((d) => d.code)).toEqual(['LEX005']);
    expect(result.tokens.map((token) => token.kind)).toEqual(['EOF']);
  });

  it('rejects an identifier suffix on a number', () => {
    const result = lex('12abc');
    expect(result.diagnostics.map((d) => d.code)).toEqual(['LEX006']);
    expect(result.tokens.map((token) => token.kind)).toEqual(['EOF']);
  });

  it('rejects integer overflow with LEX007', () => {
    const result = lex('99999999999');
    expect(result.diagnostics.map((d) => d.code)).toEqual(['LEX007']);
  });

  it('rejects an unterminated string at EOL with LEX002', () => {
    const result = lex('let s : string = "abc\nprint(s);');
    expect(result.diagnostics.map((d) => d.code)).toEqual(['LEX002']);
    expect(result.tokens.map((token) => token.kind)).toContain('KW_PRINT');
  });

  it('rejects invalid escapes with LEX003 and continues to the closing quote', () => {
    const result = lex('"a\\qb"');
    expect(result.diagnostics.map((d) => d.code)).toEqual(['LEX003']);
    expect(result.tokens.map((token) => token.kind)).toEqual(['EOF']);
  });

  it('rejects lone & and | with LEX004', () => {
    const result = lex('a & b | c');
    expect(result.diagnostics.map((d) => d.code)).toEqual(['LEX004', 'LEX004']);
  });

  it('rejects unexpected characters with LEX001', () => {
    const result = lex('let @ x;');
    expect(result.diagnostics.map((d) => d.code)).toEqual(['LEX001']);
    expect(result.tokens.map((token) => token.kind)).toContain('KW_LET');
  });

  it('recovers with progress and reports multiple independent errors', () => {
    const result = lex('@ # 3. 12abc');
    expect(result.diagnostics.map((d) => d.code)).toEqual([
      'LEX001', 'LEX001', 'LEX005', 'LEX006',
    ]);
    expect(result.steps.some((step) => step.action === 'error')).toBe(true);
  });

  it('never accepts a keyword in the middle of an identifier', () => {
    expect(kinds('letx')).toEqual(['IDENT', 'EOF']);
    expect(kinds('xlet')).toEqual(['IDENT', 'EOF']);
    expect(kinds('on_renderx')).toEqual(['IDENT', 'EOF']);
  });
});
