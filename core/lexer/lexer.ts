import { DiagnosticBag } from '../common/diagnostic.ts';
import { IdFactory } from '../common/ids.ts';
import { spanFromOffsets, type Span } from '../common/span.ts';
import { KEYWORD_BY_WORD } from '../common/keywords.ts';
import { LEX_STATES, classifyChar, type LexState } from './dfa.ts';
import type {
  LexResult,
  LexStep,
  Token,
  TokenKind,
  TokenValue,
  Trivia,
} from './tokens.ts';

/**
 * Hand-written PixelCraft scanner over the explicit states in `dfa.ts`.
 *
 * Every consumed character records a transition; the master DFA, the
 * per-line view and the conformance test read the same event stream. Maximal
 * munch is implemented with committed error states, so `3.` and `12abc` can
 * never fall back to a valid INT token.
 */

const INT_MAX = 2147483647;

function decodeEscape(ch: string): string | null {
  switch (ch) {
    case 'n':
      return '\n';
    case 't':
      return '\t';
    case '"':
      return '"';
    case '\\':
      return '\\';
    default:
      return null;
  }
}

export function lex(source: string): LexResult {
  const tokens: Token[] = [];
  const trivia: Trivia[] = [];
  const steps: LexStep[] = [];
  const diagnostics = new DiagnosticBag(20);
  const ids = new IdFactory();

  let offset = 0;

  const spanAt = (start: number, end: number): Span => spanFromOffsets(source, start, end);

  const step = (
    index: number,
    ch: string,
    from: LexState,
    to: LexState,
    action: LexStep['action'],
    consumed: boolean,
    reason?: string,
    tokenId?: string,
  ): void => {
    steps.push({
      id: ids.next('ev'),
      index,
      char: ch,
      charClass: classifyChar(ch),
      from,
      to,
      action,
      consumed,
      span: spanAt(index, index + (consumed && ch.length > 0 ? 1 : 0)),
      ...(tokenId ? { tokenId } : {}),
      ...(reason ? { reason } : {}),
    });
  };

  const pushToken = (
    kind: TokenKind,
    start: number,
    end: number,
    value: TokenValue,
  ): Token => {
    const token: Token = {
      id: ids.next('tok'),
      kind,
      lexeme: source.slice(start, end),
      value,
      span: spanAt(start, end),
    };
    tokens.push(token);
    return token;
  };

  const pushTrivia = (kind: Trivia['kind'], start: number, end: number): void => {
    trivia.push({
      id: ids.next('ev'),
      kind,
      lexeme: source.slice(start, end),
      span: spanAt(start, end),
    });
  };

  const error = (
    code: string,
    message: string,
    start: number,
    end: number,
    hint?: string,
  ): void => {
    diagnostics.add({
      code,
      phase: 'lexical',
      message,
      span: spanAt(start, end),
      ...(hint ? { hint } : {}),
    });
  };

  const reset = (index: number, ch: string, from: LexState, reason?: string): void => {
    step(index, ch, from, LEX_STATES.S, 'reset', false, reason);
  };

  while (offset < source.length) {
    const ch = source[offset];

    // Whitespace: one logical trivia unit, CRLF folded for line counting.
    if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') {
      const start = offset;
      step(offset, ch, LEX_STATES.S, LEX_STATES.WS, 'consume', true);
      while (offset < source.length) {
        const c = source[offset];
        if (!(c === ' ' || c === '\t' || c === '\r' || c === '\n')) break;
        if (c === '\r' && source[offset + 1] === '\n') {
          step(offset, c, LEX_STATES.WS, LEX_STATES.WS, 'consume', true);
          step(offset + 1, '\n', LEX_STATES.WS, LEX_STATES.WS, 'consume', true);
          offset += 2;
          continue;
        }
        step(offset, c, LEX_STATES.WS, LEX_STATES.WS, 'consume', true);
        offset += 1;
      }
      pushTrivia('WS', start, offset);
      reset(offset, source[offset] ?? '', LEX_STATES.WS, 'end whitespace');
      continue;
    }

    // Slash, division or line comment.
    if (ch === '/') {
      const start = offset;
      step(offset, '/', LEX_STATES.S, LEX_STATES.SLASH, 'consume', true);
      if (source[offset + 1] === '/') {
        step(offset + 1, '/', LEX_STATES.SLASH, LEX_STATES.COMMENT, 'consume', true);
        offset += 2;
        while (
          offset < source.length &&
          source[offset] !== '\n' &&
          source[offset] !== '\r'
        ) {
          step(offset, source[offset], LEX_STATES.COMMENT, LEX_STATES.COMMENT, 'skip', true);
          offset += 1;
        }
        pushTrivia('COMMENT', start, offset);
        reset(offset, source[offset] ?? '', LEX_STATES.COMMENT, 'end comment');
      } else {
        const token = pushToken('SLASH', offset, offset + 1, null);
        step(offset + 1, source[offset + 1] ?? '', LEX_STATES.SLASH, LEX_STATES.S, 'accept', false, undefined, token.id);
        offset += 1;
      }
      continue;
    }

    // Identifier or keyword (lookup only after the full identifier).
    if (ch === '_' || /[A-Za-z]/.test(ch)) {
      const start = offset;
      step(offset, ch, LEX_STATES.S, LEX_STATES.ID, 'consume', true);
      offset += 1;
      while (offset < source.length && /[A-Za-z0-9_]/.test(source[offset])) {
        step(offset, source[offset], LEX_STATES.ID, LEX_STATES.ID, 'consume', true);
        offset += 1;
      }
      const word = source.slice(start, offset);
      const keyword = KEYWORD_BY_WORD.get(word);
      if (keyword) {
        const token = pushToken(keyword.token as TokenKind, start, offset, word);
        step(offset, source[offset] ?? '', LEX_STATES.ID, LEX_STATES.S, 'keyword', false, undefined, token.id);
      } else {
        const token = pushToken('IDENT', start, offset, word);
        step(offset, source[offset] ?? '', LEX_STATES.ID, LEX_STATES.S, 'accept', false, undefined, token.id);
      }
      continue;
    }

    // Number, float, or a committed malformed-number error.
    if (/[0-9]/.test(ch)) {
      const start = offset;
      step(offset, ch, LEX_STATES.S, LEX_STATES.INT, 'consume', true);
      offset += 1;
      while (offset < source.length && /[0-9]/.test(source[offset])) {
        step(offset, source[offset], LEX_STATES.INT, LEX_STATES.INT, 'consume', true);
        offset += 1;
      }

      if (source[offset] === '.') {
        step(offset, '.', LEX_STATES.INT, LEX_STATES.DOT, 'consume', true);
        offset += 1;
        if (/[0-9]/.test(source[offset] ?? '')) {
          step(offset, source[offset], LEX_STATES.DOT, LEX_STATES.FLOAT, 'consume', true);
          offset += 1;
          while (offset < source.length && /[0-9]/.test(source[offset])) {
            step(offset, source[offset], LEX_STATES.FLOAT, LEX_STATES.FLOAT, 'consume', true);
            offset += 1;
          }
        } else {
          // Committed error: DOT cannot fall back to INT for `3.`.
          step(offset, source[offset] ?? '', LEX_STATES.DOT, LEX_STATES.BAD_NUM, 'error', false, 'trailing decimal point');
          error('LEX005', 'Trailing decimal point: a float needs digits after "."', start, offset);
          reset(offset, source[offset] ?? '', LEX_STATES.BAD_NUM);
          continue;
        }
      }

      if (/[A-Za-z_]/.test(source[offset] ?? '')) {
        step(offset, source[offset], LEX_STATES.INT, LEX_STATES.BAD_NUM, 'consume', true);
        offset += 1;
        while (offset < source.length && /[A-Za-z0-9_]/.test(source[offset])) {
          step(offset, source[offset], LEX_STATES.BAD_NUM, LEX_STATES.BAD_NUM, 'consume', true);
          offset += 1;
        }
        error(
          'LEX006',
          'Invalid number: unexpected identifier characters after the numeric literal',
          start,
          offset,
          'Separate the number and the identifier with whitespace or an operator.',
        );
        reset(offset, source[offset] ?? '', LEX_STATES.BAD_NUM);
        continue;
      }

      const text = source.slice(start, offset);
      const value = Number(text);
      const endState = text.includes('.') ? LEX_STATES.FLOAT : LEX_STATES.INT;
      if (text.includes('.')) {
        if (!Number.isFinite(value)) {
          error('LEX008', 'Float literal is not finite', start, offset);
        } else {
          pushToken('FLOAT_LIT', start, offset, value);
        }
      } else if (value > INT_MAX) {
        error('LEX007', 'Integer literal too large (maximum 2147483647)', start, offset);
      } else {
        pushToken('INT_LIT', start, offset, value);
      }
      step(offset, source[offset] ?? '', endState, LEX_STATES.S, 'accept', false);
      continue;
    }

    // String literal with an explicit escape state.
    if (ch === '"') {
      const start = offset;
      step(offset, '"', LEX_STATES.S, LEX_STATES.STR, 'consume', true);
      offset += 1;
      let decoded = '';
      let ended = false;
      let failed = false;
      while (offset < source.length) {
        const c = source[offset];
        if (c === '\n' || c === '\r') break;
        if (c === '"') {
          step(offset, '"', LEX_STATES.STR, LEX_STATES.STR_END, 'consume', true);
          offset += 1;
          ended = true;
          break;
        }
        if (c === '\\') {
          step(offset, '\\', LEX_STATES.STR, LEX_STATES.ESC, 'consume', true);
          offset += 1;
          const esc = source[offset] ?? '';
          if (esc === '') {
            reset(offset, '', LEX_STATES.ESC, 'unterminated escape');
            break;
          }
          const value = decodeEscape(esc);
          step(offset, esc, LEX_STATES.ESC, LEX_STATES.STR, 'consume', true);
          offset += 1;
          if (value === null) {
            error('LEX003', `Invalid escape sequence "\\${esc}"`, offset - 2, offset);
            failed = true;
            continue;
          }
          decoded += value;
          continue;
        }
        step(offset, c, LEX_STATES.STR, LEX_STATES.STR, 'consume', true);
        decoded += c;
        offset += 1;
      }
      if (!ended) {
        error(
          'LEX002',
          'Unterminated string literal',
          start,
          offset,
          'Close the string with a double quote before the end of the line.',
        );
        failed = true;
        if (offset >= source.length) {
          reset(offset, '', LEX_STATES.STR, 'unterminated string');
        }
      } else {
        reset(offset, source[offset] ?? '', LEX_STATES.STR_END, 'string literal');
      }
      if (!failed && ended) {
        pushToken('STRING_LIT', start, offset, decoded);
      }
      continue;
    }

    // Potential two-character operators. The intermediate state is real; a
    // reset transition with no consumption is the lookahead fallback.
    const pairOperators: Record<
      string,
      { intermediate: LexState; second: string; single: TokenKind; double?: TokenKind }
    > = {
      '=': { intermediate: LEX_STATES.EQ, second: '=', single: 'ASSIGN', double: 'EQ' },
      '!': { intermediate: LEX_STATES.NOT, second: '=', single: 'NOT', double: 'NEQ' },
      '<': { intermediate: LEX_STATES.LT, second: '=', single: 'LT', double: 'LE' },
      '>': { intermediate: LEX_STATES.GT, second: '=', single: 'GT', double: 'GE' },
      '+': { intermediate: LEX_STATES.PLUS, second: '=', single: 'PLUS', double: 'PLUS_ASSIGN' },
      '-': { intermediate: LEX_STATES.MINUS, second: '=', single: 'MINUS', double: 'MINUS_ASSIGN' },
      '&': { intermediate: LEX_STATES.AMP, second: '&', single: 'AND', double: 'AND' },
      '|': { intermediate: LEX_STATES.BAR, second: '|', single: 'OR', double: 'OR' },
    };
    const pair = pairOperators[ch];
    if (pair) {
      step(offset, ch, LEX_STATES.S, pair.intermediate, 'consume', true);
      const isDoubled = source[offset + 1] === pair.second;
      if (isDoubled && pair.double) {
        step(offset + 1, source[offset + 1], pair.intermediate, LEX_STATES.S, 'consume', true);
        pushToken(pair.double, offset, offset + 2, null);
        offset += 2;
        continue;
      }
      if (ch === '&' || ch === '|') {
        error(
          'LEX004',
          `Lone "${ch}" is not a PixelCraft operator`,
          offset,
          offset + 1,
          `Use "${ch}${ch}" for the logical operator.`,
        );
        step(offset + 1, source[offset + 1] ?? '', pair.intermediate, LEX_STATES.S, 'error', false);
        offset += 1;
        continue;
      }
      const token = pushToken(pair.single, offset, offset + 1, null);
      step(offset + 1, source[offset + 1] ?? '', pair.intermediate, LEX_STATES.S, 'accept', false, undefined, token.id);
      offset += 1;
      continue;
    }

    const single: Record<string, TokenKind> = {
      '*': 'STAR',
      '%': 'PERCENT',
      '(': 'LPAREN',
      ')': 'RPAREN',
      '{': 'LBRACE',
      '}': 'RBRACE',
      ',': 'COMMA',
      ';': 'SEMI',
      ':': 'COLON',
    };
    if (single[ch]) {
      step(offset, ch, LEX_STATES.S, LEX_STATES.S, 'consume', true);
      pushToken(single[ch], offset, offset + 1, null);
      offset += 1;
      continue;
    }

    error('LEX001', `Unexpected character "${ch}"`, offset, offset + 1);
    step(offset, ch, LEX_STATES.S, LEX_STATES.S, 'error', true);
    offset += 1;
  }

  const eofSpan = spanFromOffsets(source, source.length, source.length);
  tokens.push({
    id: ids.next('tok'),
    kind: 'EOF',
    lexeme: '',
    value: null,
    span: eofSpan,
  });
  step(source.length, '', LEX_STATES.S, LEX_STATES.S, 'accept', false, 'EOF');

  const tokenCount = tokens.filter((token) => token.kind !== 'EOF').length;
  return {
    tokens,
    trivia,
    diagnostics: diagnostics.items.slice(),
    steps,
    tokenCount,
  };
}
