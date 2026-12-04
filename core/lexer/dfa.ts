/**
 * Master lexical DFA contract.
 *
 * The scanner records a transition for every consumed character; this module
 * is the single registry those transitions must conform to. The master graph,
 * the transition table and the conformance test all read this file, so the
 * diagram cannot silently drift away from the real scanner.
 */

export const LEX_STATES = {
  S: 'S',
  ID: 'ID',
  INT: 'INT',
  DOT: 'DOT',
  FLOAT: 'FLOAT',
  STR: 'STR',
  ESC: 'ESC',
  STR_END: 'STR_END',
  BAD_NUM: 'BAD_NUM',
  WS: 'WS',
  SLASH: 'SLASH',
  COMMENT: 'COMMENT',
  EQ: 'EQ',
  NOT: 'NOT',
  LT: 'LT',
  GT: 'GT',
  PLUS: 'PLUS',
  MINUS: 'MINUS',
  AMP: 'AMP',
  BAR: 'BAR',
} as const;

export type LexState = (typeof LEX_STATES)[keyof typeof LEX_STATES];

export interface DfaStateDef {
  id: LexState;
  category: 'start' | 'identifier' | 'number' | 'string' | 'trivia' | 'operator' | 'error';
  accepting: boolean;
  description: string;
}

export interface DfaTransitionDef {
  from: LexState;
  to: LexState;
  /** Character class (`letter`, `digit`, …), exact character, or `any`. */
  on: string;
  exact?: boolean;
  label: string;
  action: 'consume' | 'lookahead' | 'accept' | 'reset' | 'skip' | 'error' | 'keyword';
}

export function classifyChar(ch: string): string {
  if (ch === '') return 'EOF';
  if (ch === '_' || /[A-Za-z]/.test(ch)) return 'letter';
  if (/[0-9]/.test(ch)) return 'digit';
  if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') return 'whitespace';
  if (ch === '"') return 'quote';
  if (ch === '\\') return 'backslash';
  if ('+-*/%'.includes(ch)) return 'arithmetic';
  if ('=!<>'.includes(ch)) return 'operator';
  if ('&|'.includes(ch)) return 'logical';
  if ('(){}[],;:'.includes(ch)) return 'delimiter';
  if (ch === '.') return 'dot';
  return 'other';
}

export const DFA_STATES: readonly DfaStateDef[] = [
  { id: 'S', category: 'start', accepting: false, description: 'Start / reset state before every token.' },
  { id: 'ID', category: 'identifier', accepting: true, description: 'Identifier or keyword; keyword lookup happens only on accept.' },
  { id: 'INT', category: 'number', accepting: true, description: 'Decimal integer, 0…2147483647.' },
  { id: 'DOT', category: 'number', accepting: false, description: 'Dot after an integer; must be followed by a digit.' },
  { id: 'FLOAT', category: 'number', accepting: true, description: 'Float digits after the dot.' },
  { id: 'STR', category: 'string', accepting: false, description: 'Ordinary characters inside a string.' },
  { id: 'ESC', category: 'string', accepting: false, description: 'Escape state: only n, t, quote and backslash are legal.' },
  { id: 'STR_END', category: 'string', accepting: true, description: 'Closing quote; the string token is emitted here.' },
  { id: 'BAD_NUM', category: 'error', accepting: false, description: 'Committed malformed number (no fallback to a valid INT).' },
  { id: 'WS', category: 'trivia', accepting: false, description: 'Whitespace run; skipped from parser tokens, kept as trivia.' },
  { id: 'SLASH', category: 'trivia', accepting: false, description: 'Slash: either division or the start of a line comment.' },
  { id: 'COMMENT', category: 'trivia', accepting: false, description: 'Line comment until newline; skipped from parser tokens.' },
  { id: 'EQ', category: 'operator', accepting: false, description: 'First equals sign: assignment or equality.' },
  { id: 'NOT', category: 'operator', accepting: false, description: 'First exclamation: logical not or not-equal.' },
  { id: 'LT', category: 'operator', accepting: false, description: 'First less-than: comparison or less-or-equal.' },
  { id: 'GT', category: 'operator', accepting: false, description: 'First greater-than: comparison or greater-or-equal.' },
  { id: 'PLUS', category: 'operator', accepting: false, description: 'First plus: addition or plus-assign.' },
  { id: 'MINUS', category: 'operator', accepting: false, description: 'First minus: subtraction or minus-assign.' },
  { id: 'AMP', category: 'operator', accepting: false, description: 'First ampersand: logical AND only when doubled.' },
  { id: 'BAR', category: 'operator', accepting: false, description: 'First bar: logical OR only when doubled.' },
];

export const DFA_TRANSITIONS: readonly DfaTransitionDef[] = [
  { from: 'S', to: 'WS', on: 'whitespace', label: 'whitespace', action: 'skip' },
  { from: 'WS', to: 'WS', on: 'whitespace', label: 'whitespace', action: 'skip' },
  { from: 'WS', to: 'S', on: 'any', label: 'end trivia', action: 'reset' },

  { from: 'S', to: 'ID', on: 'letter', label: 'letter | _', action: 'consume' },
  { from: 'ID', to: 'ID', on: 'letter', label: 'letter | _', action: 'consume' },
  { from: 'ID', to: 'ID', on: 'digit', label: 'digit', action: 'consume' },
  { from: 'ID', to: 'S', on: 'any', label: 'keyword / identifier', action: 'accept' },

  { from: 'S', to: 'INT', on: 'digit', label: 'digit', action: 'consume' },
  { from: 'INT', to: 'INT', on: 'digit', label: 'digit', action: 'consume' },
  { from: 'INT', to: 'DOT', on: 'dot', label: '.', action: 'consume' },
  { from: 'INT', to: 'BAD_NUM', on: 'letter', label: 'letter', action: 'error' },
  { from: 'INT', to: 'S', on: 'any', label: 'integer', action: 'accept' },
  { from: 'DOT', to: 'FLOAT', on: 'digit', label: 'digit', action: 'consume' },
  { from: 'DOT', to: 'BAD_NUM', on: 'any', label: 'not a digit', action: 'error' },
  { from: 'DOT', to: 'S', on: 'any', label: 'reset', action: 'reset' },
  { from: 'FLOAT', to: 'FLOAT', on: 'digit', label: 'digit', action: 'consume' },
  { from: 'FLOAT', to: 'S', on: 'any', label: 'float', action: 'accept' },
  { from: 'BAD_NUM', to: 'BAD_NUM', on: 'letter', label: 'letter | digit | _', action: 'consume' },
  { from: 'BAD_NUM', to: 'BAD_NUM', on: 'digit', label: 'letter | digit | _', action: 'consume' },
  { from: 'BAD_NUM', to: 'S', on: 'any', label: 'reset', action: 'reset' },

  { from: 'S', to: 'STR', on: 'quote', label: '"', action: 'consume' },
  { from: 'STR', to: 'STR', on: 'any', label: 'ordinary char', action: 'consume' },
  { from: 'STR', to: 'ESC', on: 'backslash', label: '\\', action: 'consume' },
  { from: 'STR', to: 'STR_END', on: 'quote', label: '"', action: 'accept' },
  { from: 'ESC', to: 'STR', on: 'any', label: 'n | t | " | \\', action: 'consume' },
  { from: 'STR_END', to: 'S', on: 'any', label: 'string literal', action: 'reset' },
  { from: 'STR', to: 'S', on: 'whitespace', label: 'newline', action: 'error' },
  { from: 'STR', to: 'S', on: 'EOF', label: 'EOF', action: 'error' },
  { from: 'ESC', to: 'S', on: 'EOF', label: 'EOF', action: 'error' },

  { from: 'S', to: 'SLASH', on: '/', exact: true, label: '/', action: 'consume' },
  { from: 'SLASH', to: 'COMMENT', on: '/', exact: true, label: '//', action: 'consume' },
  { from: 'SLASH', to: 'S', on: 'any', label: 'divide', action: 'accept' },
  { from: 'COMMENT', to: 'COMMENT', on: 'any', label: 'not newline', action: 'skip' },
  { from: 'COMMENT', to: 'S', on: 'whitespace', label: 'newline', action: 'reset' },
  { from: 'COMMENT', to: 'S', on: 'EOF', label: 'EOF', action: 'reset' },

  { from: 'S', to: 'EQ', on: '=', exact: true, label: '=', action: 'consume' },
  { from: 'EQ', to: 'S', on: '=', exact: true, label: '==', action: 'accept' },
  { from: 'EQ', to: 'S', on: 'any', label: 'assignment', action: 'reset' },
  { from: 'S', to: 'NOT', on: '!', exact: true, label: '!', action: 'consume' },
  { from: 'NOT', to: 'S', on: '=', exact: true, label: '!=', action: 'accept' },
  { from: 'NOT', to: 'S', on: 'any', label: 'logical not', action: 'reset' },
  { from: 'S', to: 'LT', on: '<', exact: true, label: '<', action: 'consume' },
  { from: 'LT', to: 'S', on: '=', exact: true, label: '<=', action: 'accept' },
  { from: 'LT', to: 'S', on: 'any', label: 'less than', action: 'reset' },
  { from: 'S', to: 'GT', on: '>', exact: true, label: '>', action: 'consume' },
  { from: 'GT', to: 'S', on: '=', exact: true, label: '>=', action: 'accept' },
  { from: 'GT', to: 'S', on: 'any', label: 'greater than', action: 'reset' },
  { from: 'S', to: 'PLUS', on: '+', exact: true, label: '+', action: 'consume' },
  { from: 'PLUS', to: 'S', on: '=', exact: true, label: '+=', action: 'accept' },
  { from: 'PLUS', to: 'S', on: 'any', label: 'plus', action: 'reset' },
  { from: 'S', to: 'MINUS', on: '-', exact: true, label: '-', action: 'consume' },
  { from: 'MINUS', to: 'S', on: '=', exact: true, label: '-=', action: 'accept' },
  { from: 'MINUS', to: 'S', on: 'any', label: 'minus', action: 'reset' },
  { from: 'S', to: 'AMP', on: '&', exact: true, label: '&', action: 'consume' },
  { from: 'AMP', to: 'S', on: '&', exact: true, label: '&&', action: 'accept' },
  { from: 'AMP', to: 'S', on: 'any', label: 'lone &', action: 'error' },
  { from: 'S', to: 'BAR', on: '|', exact: true, label: '|', action: 'consume' },
  { from: 'BAR', to: 'S', on: '|', exact: true, label: '||', action: 'accept' },
  { from: 'BAR', to: 'S', on: 'any', label: 'lone |', action: 'error' },

  { from: 'S', to: 'S', on: 'arithmetic', label: '* %', action: 'accept' },
  { from: 'S', to: 'S', on: 'delimiter', label: '( ) { } , ; :', action: 'accept' },
  { from: 'S', to: 'S', on: 'dot', label: '.', action: 'error' },
  { from: 'S', to: 'S', on: 'other', label: 'other', action: 'error' },
  { from: 'S', to: 'S', on: 'EOF', label: 'EOF', action: 'accept' },
];

export function transitionDefined(
  from: string,
  to: string,
  charClass: string,
  ch: string,
): boolean {
  return DFA_TRANSITIONS.some((transition) => {
    if (transition.from !== from || transition.to !== to) return false;
    if (transition.on === 'any') return true;
    if (transition.exact) return transition.on === ch;
    return transition.on === charClass;
  });
}

export function findMissingTransition(
  from: string,
  to: string,
  charClass: string,
  ch: string,
): string | null {
  if (!DFA_STATES.some((state) => state.id === from)) return `unknown state: ${from}`;
  if (!DFA_STATES.some((state) => state.id === to)) return `unknown state: ${to}`;
  if (!transitionDefined(from, to, charClass, ch)) {
    return `undefined transition ${from} -> ${to} on ${JSON.stringify(ch)} (${charClass})`;
  }
  return null;
}
