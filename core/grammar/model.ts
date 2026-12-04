/**
 * User-supplied BNF grammar model for the Grammar Lab.
 *
 * Notation: one production per line, `A -> α | β`, whitespace-separated
 * symbols. Quoted symbols ('+' or 'if') are terminals; ε/epsilon/empty
 * alternative is the empty string. Unquoted symbols on a RHS are nonterminals
 * when they also appear on a LHS, otherwise terminals.
 */

export const EPSILON = 'ε';
export const END = '$';

export interface GrammarSymbol {
  kind: 'terminal' | 'nonterminal';
  name: string;
}

export interface GrammarProduction {
  id: number;
  lhs: string;
  rhs: GrammarSymbol[];
  origin: string;
}

export interface Grammar {
  start: string;
  productions: GrammarProduction[];
  nonterminals: string[];
  terminals: string[];
  byLhs: Map<string, GrammarProduction[]>;
}

export class GrammarSyntaxError extends Error {
  readonly line: number;

  constructor(message: string, line: number) {
    super(message);
    this.name = 'GrammarSyntaxError';
    this.line = line;
  }
}

function stripComment(line: string): string {
  let quote: string | null = null;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quote) {
      if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === '/' && line[i + 1] === '/') {
      return line.slice(0, i);
    }
  }
  return line;
}

function quoteStartsAt(text: string, index: number): boolean {
  const ch = text[index];
  if (ch !== '"' && ch !== "'") return false;
  const previous = index > 0 ? text[index - 1] : '';
  return previous === '' || /\s/.test(previous) || previous === '(' || previous === '|';
}

function splitTopLevel(text: string, separator: string): string[] {
  const parts: string[] = [];
  let current = '';
  let quote: string | null = null;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quote) {
      current += ch;
      if (ch === quote) quote = null;
      continue;
    }
    if (quoteStartsAt(text, i)) {
      quote = ch;
      current += ch;
      continue;
    }
    if (ch === separator) {
      parts.push(current);
      current = '';
      continue;
    }
    current += ch;
  }
  parts.push(current);
  return parts;
}

function splitSymbols(text: string): string[] {
  const symbols: string[] = [];
  let current = '';
  let quote: string | null = null;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quote) {
      if (ch === quote) {
        quote = null;
        symbols.push(current + ch);
        current = '';
      } else {
        current += ch;
      }
      continue;
    }
    if (quoteStartsAt(text, i)) {
      if (current) symbols.push(current);
      quote = ch;
      current = ch;
      continue;
    }
    if (/\s/.test(ch)) {
      if (current) {
        symbols.push(current);
        current = '';
      }
      continue;
    }
    current += ch;
  }
  if (quote) throw new GrammarSyntaxError('Unterminated quoted terminal', 0);
  if (current) symbols.push(current);
  return symbols;
}

function decodeQuoted(token: string): string | null {
  if (token.length < 2) return null;
  const first = token[0];
  const last = token[token.length - 1];
  if ((first === '"' || first === "'") && first === last) {
    return token.slice(1, -1);
  }
  return null;
}

export function parseGrammarText(text: string, startOverride?: string): Grammar {
  const lines = text.split(/\r\n|\r|\n/);
  const lhsOrder: string[] = [];
  const raw: { lhs: string; alternatives: string[]; line: number }[] = [];

  lines.forEach((line, index) => {
    const cleaned = stripComment(line).trim();
    if (!cleaned) return;
    const match = cleaned.match(/^([A-Za-z_][A-Za-z0-9_']*)\s*(?:->|::=)\s*(.*)$/);
    if (!match) {
      throw new GrammarSyntaxError(
        `Line ${index + 1}: expected "A -> α | β"`,
        index + 1,
      );
    }
    const lhs = match[1];
    if (!lhsOrder.includes(lhs)) lhsOrder.push(lhs);
    const alternatives = splitTopLevel(match[2], '|').map((part) => part.trim());
    raw.push({ lhs, alternatives, line: index + 1 });
  });

  if (raw.length === 0) {
    throw new GrammarSyntaxError('Grammar is empty', 1);
  }

  const nonterminalSet = new Set(lhsOrder);
  const terminalsInOrder: string[] = [];
  const productions: GrammarProduction[] = [];
  let id = 0;

  const addTerminal = (name: string): void => {
    if (name !== EPSILON && name !== END && !terminalsInOrder.includes(name)) {
      terminalsInOrder.push(name);
    }
  };

  for (const rule of raw) {
    for (const alternative of rule.alternatives) {
      if (alternative === '' || alternative === EPSILON || alternative === 'epsilon' || alternative === 'EPSILON') {
        productions.push({ id, lhs: rule.lhs, rhs: [], origin: `line ${rule.line}` });
        id += 1;
        continue;
      }
      const tokens = splitSymbols(alternative);
      const rhs: GrammarSymbol[] = [];
      for (const token of tokens) {
        if (token === EPSILON || token === 'epsilon' || token === 'EPSILON') continue;
        const quoted = decodeQuoted(token);
        if (quoted !== null) {
          rhs.push({ kind: 'terminal', name: quoted });
          addTerminal(quoted);
          continue;
        }
        if (nonterminalSet.has(token)) {
          rhs.push({ kind: 'nonterminal', name: token });
        } else {
          rhs.push({ kind: 'terminal', name: token });
          addTerminal(token);
        }
      }
      productions.push({ id, lhs: rule.lhs, rhs, origin: `line ${rule.line}` });
      id += 1;
    }
  }

  const start = startOverride && nonterminalSet.has(startOverride)
    ? startOverride
    : lhsOrder[0];

  const byLhs = new Map<string, GrammarProduction[]>();
  for (const production of productions) {
    const list = byLhs.get(production.lhs) ?? [];
    list.push(production);
    byLhs.set(production.lhs, list);
  }

  return {
    start,
    productions,
    nonterminals: lhsOrder,
    terminals: terminalsInOrder,
    byLhs,
  };
}

export function grammarToText(grammar: Grammar): string {
  return grammar.nonterminals
    .map((lhs) => {
      const productions = grammar.byLhs.get(lhs) ?? [];
      const alternatives = productions.map((production) =>
        production.rhs.length === 0
          ? EPSILON
          : production.rhs
              .map((symbol) =>
                symbol.kind === 'terminal' ? `'${symbol.name}'` : symbol.name,
              )
              .join(' '),
      );
      return `${lhs} -> ${alternatives.join(' | ')}`;
    })
    .join('\n');
}

/** Longest-match tokenizer for lab input, falling back to single characters. */
export function tokenizeLabInput(input: string, terminals: readonly string[]): string[] {
  const relevant = [...new Set(terminals.filter((t) => t !== EPSILON && t !== END))].sort(
    (a, b) => b.length - a.length || a.localeCompare(b),
  );
  const tokens: string[] = [];
  let index = 0;
  while (index < input.length) {
    if (/\s/.test(input[index])) {
      index += 1;
      continue;
    }
    const match = relevant.find((terminal) => input.startsWith(terminal, index));
    if (match) {
      tokens.push(match);
      index += match.length;
    } else {
      tokens.push(input[index]);
      index += 1;
    }
  }
  return tokens;
}

export function augmentGrammar(grammar: Grammar): {
  start: string;
  productions: GrammarProduction[];
  originalCount: number;
} {
  let augmented = `${grammar.start}'`;
  const names = new Set(grammar.nonterminals);
  while (names.has(augmented)) augmented += "'";
  return {
    start: augmented,
    productions: [
      {
        id: 0,
        lhs: augmented,
        rhs: [{ kind: 'nonterminal', name: grammar.start }],
        origin: 'augmented',
      },
      ...grammar.productions.map((production) => ({
        ...production,
        id: production.id + 1,
      })),
    ],
    originalCount: grammar.productions.length,
  };
}
