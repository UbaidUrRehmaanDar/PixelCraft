import { RegexSyntaxError, type RegexNode } from './ast.ts';

export { RegexSyntaxError } from './ast.ts';

/**
 * Restricted regex parser:
 *   union = concat ('|' concat)*
 *   concat = repeat*
 *   repeat = atom ('*' | '+' | '?')*
 *   atom = '(' union ')' | '[' class ']' | '\\' char | literal
 * No lookaround, anchors or backreferences. Empty alternatives are epsilon.
 */

const META = new Set(['|', '*', '+', '?', '(', ')', '[', ']', '\\']);

class RegexParser {
  readonly #source: string;
  #pos = 0;

  constructor(source: string) {
    this.#source = source;
  }

  parse(): RegexNode {
    const node = this.parseUnion();
    if (this.#pos !== this.#source.length) {
      throw new RegexSyntaxError(
        `Unexpected "${this.#source[this.#pos]}" after a complete expression`,
        this.#pos,
      );
    }
    return node;
  }

  #peek(): string | undefined {
    return this.#source[this.#pos];
  }

  #consume(ch: string): boolean {
    if (this.#source[this.#pos] === ch) {
      this.#pos += 1;
      return true;
    }
    return false;
  }

  parseUnion(): RegexNode {
    let left = this.parseConcat();
    while (this.#consume('|')) {
      const right = this.parseConcat();
      left = { kind: 'union', left, right };
    }
    return left;
  }

  parseConcat(): RegexNode {
    const parts: RegexNode[] = [];
    while (this.#pos < this.#source.length) {
      const ch = this.#peek();
      if (ch === '|' || ch === ')') break;
      parts.push(this.parseRepeat());
    }
    if (parts.length === 0) return { kind: 'epsilon' };
    return parts.reduce((left, right) => ({ kind: 'concat', left, right }));
  }

  parseRepeat(): RegexNode {
    let node = this.parseAtom();
    for (;;) {
      if (this.#consume('*')) node = { kind: 'star', child: node };
      else if (this.#consume('+')) node = { kind: 'plus', child: node };
      else if (this.#consume('?')) node = { kind: 'optional', child: node };
      else break;
    }
    return node;
  }

  parseAtom(): RegexNode {
    const ch = this.#peek();
    if (ch === undefined) {
      throw new RegexSyntaxError('Expected a literal, class or group', this.#pos);
    }
    if (ch === '(') {
      this.#pos += 1;
      const node = this.parseUnion();
      if (!this.#consume(')')) {
        throw new RegexSyntaxError('Missing closing ")"', this.#pos);
      }
      return node;
    }
    if (ch === '[') return this.parseClass();
    if (ch === '\\') {
      this.#pos += 1;
      const escaped = this.#peek();
      if (escaped === undefined) {
        throw new RegexSyntaxError('Dangling escape at end of pattern', this.#pos);
      }
      this.#pos += 1;
      return { kind: 'literal', char: escaped };
    }
    if (ch === ']' || ch === ')' || ch === '*' || ch === '+' || ch === '?') {
      throw new RegexSyntaxError(`Unexpected metacharacter "${ch}"`, this.#pos);
    }
    if (META.has(ch) && ch !== '|') {
      throw new RegexSyntaxError(`Unexpected metacharacter "${ch}"`, this.#pos);
    }
    this.#pos += 1;
    return { kind: 'literal', char: ch };
  }

  parseClass(): RegexNode {
    const start = this.#pos;
    this.#pos += 1;
    let negated = false;
    if (this.#consume('^')) negated = true;
    const chars = new Set<string>();
    let closed = false;

    while (this.#pos < this.#source.length) {
      if (this.#consume(']')) {
        closed = true;
        break;
      }
      let from = this.#peek() as string;
      if (from === '\\') {
        this.#pos += 1;
        from = this.#peek() as string;
        if (from === undefined) {
          throw new RegexSyntaxError('Dangling escape in character class', this.#pos);
        }
      }
      this.#pos += 1;
      if (this.#consume('-') && this.#peek() !== ']' && this.#pos < this.#source.length) {
        let to = this.#peek() as string;
        if (to === '\\') {
          this.#pos += 1;
          to = this.#peek() as string;
          if (to === undefined) {
            throw new RegexSyntaxError('Dangling range escape', this.#pos);
          }
        }
        this.#pos += 1;
        if (from.charCodeAt(0) > to.charCodeAt(0)) {
          throw new RegexSyntaxError(
            `Invalid range "${from}-${to}" (start is above end)`,
            this.#pos,
          );
        }
        for (let code = from.charCodeAt(0); code <= to.charCodeAt(0); code += 1) {
          chars.add(String.fromCharCode(code));
        }
      } else {
        chars.add(from);
      }
    }

    if (!closed) {
      throw new RegexSyntaxError('Missing closing "]" for character class', start);
    }
    if (chars.size === 0) {
      throw new RegexSyntaxError('Empty character class', start);
    }
    return { kind: 'class', chars: [...chars].sort(), negated };
  }
}

export function parseRegex(source: string): RegexNode {
  return new RegexParser(source).parse();
}

export function regexSourceOf(node: RegexNode): string {
  switch (node.kind) {
    case 'epsilon':
      return 'ε';
    case 'literal':
      return node.char;
    case 'class':
      return `[${node.negated ? '^' : ''}${node.chars.join('')}]`;
    case 'concat':
      return `${regexSourceOf(node.left)}${regexSourceOf(node.right)}`;
    case 'union':
      return `(${regexSourceOf(node.left)}|${regexSourceOf(node.right)})`;
    case 'star':
      return `${regexSourceOf(node.child)}*`;
    case 'plus':
      return `${regexSourceOf(node.child)}+`;
    case 'optional':
      return `${regexSourceOf(node.child)}?`;
  }
}
