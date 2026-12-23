import { describe, expect, it } from 'vitest';
import {
  PRODUCTIONS,
  languageGrammarText,
  tokensToGrammarInput,
} from '../../core/grammar/grammar.ts';
import { parseGrammarText } from '../../core/grammar/model.ts';
import { computeFirstFollow } from '../../core/grammar/firstFollow.ts';
import { buildLl1Table } from '../../core/grammar/ll1.ts';
import { lex } from '../../core/lexer/lexer.ts';

describe('language grammar preset', () => {
  it('parses into the registry grammar and builds real tables', () => {
    const grammar = parseGrammarText(languageGrammarText());
    expect(grammar.start).toBe('Program');
    expect(grammar.productions.length).toBe(PRODUCTIONS.length);
    expect(grammar.nonterminals.length).toBe(new Set(PRODUCTIONS.map((p) => p.lhs)).size);
    const firstFollow = computeFirstFollow(grammar);
    expect(firstFollow.nullable.size).toBeGreaterThan(0);
    expect(buildLl1Table(grammar).rows.length).toBe(grammar.nonterminals.length);
  });

  it('maps scanner tokens from any user program to grammar terminals', () => {
    const lexed = lex('let x : int = 1; print(x + 2);');
    const input = tokensToGrammarInput(lexed.tokens);
    expect(input).toBe('let ID : int = INT ; print ( ID + INT ) ;');
  });
});
