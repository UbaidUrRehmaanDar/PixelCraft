import { describe, expect, it } from 'vitest';
import {
  EBNF_TEXT,
  NONTERMINALS,
  PRODUCTIONS,
  START_SYMBOL,
  TERMINALS,
  bnfText,
  productionsFor,
} from '../../core/grammar/grammar.ts';
import { lex } from '../../core/lexer/lexer.ts';

const CORPUS = `fn f(a : int, b : float) : int { return a; }
on_render { clear(); draw_rect(1, 2, 3, 4, "#ff0000"); }
let x : int = 10; const y : string = "s";
if (x > 1 && x != 2 || !false) { print(x); } else { break; }
while (x < 3) { x += 1; continue; }
for (let i : int = 0; i < 4; i -= 1) { }
switch (x) { case 1: { } case -2: { } default: { } }
try { throw "e"; } catch (err) { print(err); }
frame += 1; time -= 1; canvas(800, 600); draw_text("t", 1, 2, rgb(0, 0, 0));`;

describe('grammar registry', () => {
  it('has unique production ids and a declared start symbol', () => {
    expect(new Set(PRODUCTIONS.map((production) => production.id)).size).toBe(
      PRODUCTIONS.length,
    );
    expect(NONTERMINALS).toContain(START_SYMBOL);
    expect(productionsFor(START_SYMBOL).length).toBeGreaterThan(0);
  });

  it('references only declared nonterminals and parser terminals', () => {
    const nonterminals = new Set(NONTERMINALS);
    const terminals = new Set(TERMINALS);
    for (const production of PRODUCTIONS) {
      for (const symbol of production.rhs) {
        if (symbol.kind === 'nonterminal') {
          expect(nonterminals.has(symbol.name)).toBe(true);
        } else {
          expect(terminals.has(symbol.name)).toBe(true);
        }
      }
    }
  });

  it('declares every token kind the lexer can produce', () => {
    const terminals = new Set(TERMINALS);
    const kinds = new Set(lex(CORPUS).tokens.map((token) => token.kind));
    for (const kind of kinds) {
      expect({ kind, declared: terminals.has(kind) }).toEqual({ kind, declared: true });
    }
  });

  it('generates BNF programmatically with helper rules', () => {
    const text = bnfText();
    expect(text.split('\n')).toHaveLength(PRODUCTIONS.length);
    expect(text).toContain('Program → ItemList $');
    expect(text).toContain('StatementList →');
    expect(text).toContain('ArgListTail →');
  });

  it('keeps the human EBNF surface and registry in agreement on key rules', () => {
    expect(EBNF_TEXT).toContain('RenderBlock');
    expect(EBNF_TEXT).toContain('TryStmt');
    expect(EBNF_TEXT).toContain('ColorFn');
    expect(productionsFor('RenderBlock')).toHaveLength(1);
    expect(productionsFor('TryStmt')).toHaveLength(1);
    expect(productionsFor('ValueType')).toHaveLength(5);
  });

  it('has no duplicate production bodies', () => {
    const seen = new Set<string>();
    for (const production of PRODUCTIONS) {
      const key = `${production.lhs}->${production.rhs
        .map((symbol) => `${symbol.kind}:${symbol.name}`)
        .join(' ')}`;
      expect(seen.has(key)).toBe(false);
      seen.add(key);
    }
  });
});
