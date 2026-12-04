import type { Diagnostic } from '../common/diagnostic.ts';
import type { Span } from '../common/span.ts';

export type KeywordTokenKind = `KW_${string}`;

export type TokenKind =
  | KeywordTokenKind
  | 'IDENT'
  | 'INT_LIT'
  | 'FLOAT_LIT'
  | 'STRING_LIT'
  | 'PLUS'
  | 'MINUS'
  | 'STAR'
  | 'SLASH'
  | 'PERCENT'
  | 'EQ'
  | 'NEQ'
  | 'LT'
  | 'LE'
  | 'GT'
  | 'GE'
  | 'AND'
  | 'OR'
  | 'NOT'
  | 'ASSIGN'
  | 'PLUS_ASSIGN'
  | 'MINUS_ASSIGN'
  | 'LPAREN'
  | 'RPAREN'
  | 'LBRACE'
  | 'RBRACE'
  | 'COMMA'
  | 'SEMI'
  | 'COLON'
  | 'EOF';

export type TokenValue = number | string | boolean | null;

export interface Token {
  id: string;
  kind: TokenKind;
  lexeme: string;
  value: TokenValue;
  span: Span;
}

export type TriviaKind = 'WS' | 'COMMENT';

export interface Trivia {
  id: string;
  kind: TriviaKind;
  lexeme: string;
  span: Span;
}

export type LexAction =
  | 'consume'
  | 'lookahead'
  | 'accept'
  | 'reset'
  | 'skip'
  | 'error'
  | 'keyword';

/**
 * One real transition event from the scanner. The line-by-line DFA view is a
 * projection of these events, not a second, unrelated automaton.
 */
export interface LexStep {
  id: string;
  index: number;
  char: string;
  charClass: string;
  from: string;
  to: string;
  action: LexAction;
  consumed: boolean;
  span: Span;
  tokenId?: string;
  reason?: string;
}

export interface LexResult {
  tokens: Token[];
  trivia: Trivia[];
  diagnostics: Diagnostic[];
  steps: LexStep[];
  /** Token count excludes EOF and trivia. */
  tokenCount: number;
}

export function tokenDisplayName(kind: TokenKind): string {
  return kind.startsWith('KW_') ? kind : kind;
}
