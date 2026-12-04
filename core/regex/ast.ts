/** Restricted regular-expression AST for the Grammar Lab. */

export type RegexNode =
  | { kind: 'epsilon' }
  | { kind: 'literal'; char: string }
  | { kind: 'class'; chars: string[]; negated: boolean }
  | { kind: 'concat'; left: RegexNode; right: RegexNode }
  | { kind: 'union'; left: RegexNode; right: RegexNode }
  | { kind: 'star'; child: RegexNode }
  | { kind: 'plus'; child: RegexNode }
  | { kind: 'optional'; child: RegexNode };

export class RegexSyntaxError extends Error {
  readonly position: number;

  constructor(message: string, position: number) {
    super(message);
    this.name = 'RegexSyntaxError';
    this.position = position;
  }
}
