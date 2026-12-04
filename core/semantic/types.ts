import type { ValueType } from '../ast/nodes.ts';

/** Every type the semantic phase can carry. `error` suppresses cascades. */
export type SemanticType = ValueType | 'void' | 'error';

export type BuiltinEffect = 'pure' | 'draw' | 'print' | 'readTick' | 'metadata';

export type BuiltinParamType = ValueType | 'num' | 'any';

export interface BuiltinParam {
  name: string;
  type: BuiltinParamType;
  /** Inclusive literal range for compile-time checked integer parameters. */
  min?: number;
  max?: number;
}

export interface BuiltinSignature {
  name: string;
  params: readonly BuiltinParam[];
  result: SemanticType;
  effect: BuiltinEffect;
  /** How the signature is presented and checked. */
  kind: 'proc' | 'value';
  minArgs?: number;
  maxArgs?: number;
  note: string;
}

export const BUILTINS: readonly BuiltinSignature[] = [
  {
    name: 'canvas',
    params: [
      { name: 'width', type: 'int', min: 1, max: 4096 },
      { name: 'height', type: 'int', min: 1, max: 4096 },
    ],
    result: 'void',
    effect: 'metadata',
    kind: 'proc',
    note: 'Compile metadata only; top-level once; literal ints 1..4096.',
  },
  {
    name: 'draw_rect',
    params: [
      { name: 'x', type: 'num' },
      { name: 'y', type: 'num' },
      { name: 'w', type: 'num' },
      { name: 'h', type: 'num' },
      { name: 'color', type: 'color' },
    ],
    result: 'void',
    effect: 'draw',
    kind: 'proc',
    note: 'Filled rectangle.',
  },
  {
    name: 'draw_circle',
    params: [
      { name: 'x', type: 'num' },
      { name: 'y', type: 'num' },
      { name: 'r', type: 'num' },
      { name: 'color', type: 'color' },
    ],
    result: 'void',
    effect: 'draw',
    kind: 'proc',
    note: 'Filled circle.',
  },
  {
    name: 'draw_line',
    params: [
      { name: 'x1', type: 'num' },
      { name: 'y1', type: 'num' },
      { name: 'x2', type: 'num' },
      { name: 'y2', type: 'num' },
      { name: 'color', type: 'color' },
    ],
    result: 'void',
    effect: 'draw',
    kind: 'proc',
    note: 'Line with width 2.',
  },
  {
    name: 'draw_pixel',
    params: [
      { name: 'x', type: 'num' },
      { name: 'y', type: 'num' },
      { name: 'color', type: 'color' },
    ],
    result: 'void',
    effect: 'draw',
    kind: 'proc',
    note: 'One pixel.',
  },
  {
    name: 'draw_text',
    params: [
      { name: 'text', type: 'string' },
      { name: 'x', type: 'num' },
      { name: 'y', type: 'num' },
      { name: 'color', type: 'color' },
    ],
    result: 'void',
    effect: 'draw',
    kind: 'proc',
    note: '16px monospace text, top-left anchored.',
  },
  {
    name: 'clear',
    params: [],
    result: 'void',
    effect: 'draw',
    kind: 'proc',
    note: 'Clear the canvas.',
  },
  {
    name: 'print',
    params: [{ name: 'value', type: 'any' }],
    result: 'void',
    effect: 'print',
    kind: 'proc',
    note: 'Print any value except void.',
  },
  {
    name: 'rgb',
    params: [
      { name: 'r', type: 'int', min: 0, max: 255 },
      { name: 'g', type: 'int', min: 0, max: 255 },
      { name: 'b', type: 'int', min: 0, max: 255 },
    ],
    result: 'color',
    effect: 'pure',
    kind: 'value',
    note: 'Color from three integer channels; literal range checked.',
  },
  {
    name: 'rgba',
    params: [
      { name: 'r', type: 'int', min: 0, max: 255 },
      { name: 'g', type: 'int', min: 0, max: 255 },
      { name: 'b', type: 'int', min: 0, max: 255 },
      { name: 'a', type: 'float', min: 0, max: 1 },
    ],
    result: 'color',
    effect: 'pure',
    kind: 'value',
    note: 'Color with alpha; literal range checked.',
  },
];

export const BUILTIN_BY_NAME = new Map(BUILTINS.map((signature) => [signature.name, signature]));

export const BUILTIN_VARS: Readonly<Record<'frame' | 'time', SemanticType>> = {
  frame: 'int',
  time: 'float',
};

export function typeText(type: SemanticType): string {
  return type;
}

export function isNumeric(type: SemanticType): boolean {
  return type === 'int' || type === 'float';
}

export function isValueType(type: SemanticType): type is ValueType {
  return type !== 'void' && type !== 'error';
}

export function isBuiltinProc(name: string): boolean {
  return BUILTIN_BY_NAME.get(name)?.kind === 'proc';
}

export function isBuiltinVar(name: string): name is 'frame' | 'time' {
  return name === 'frame' || name === 'time';
}

export function builtinSignature(name: string): BuiltinSignature | undefined {
  return BUILTIN_BY_NAME.get(name);
}

/** int widens to float; everything else must match exactly. */
export function isAssignable(from: SemanticType, to: SemanticType): boolean {
  if (from === 'error' || to === 'error') return true;
  if (from === to) return true;
  return from === 'int' && to === 'float';
}

export function isParameterAssignable(from: SemanticType, param: BuiltinParamType): boolean {
  if (from === 'error') return true;
  if (param === 'any') return from !== 'void';
  if (param === 'num') return isNumeric(from);
  return isAssignable(from, param);
}

export type BinaryOp = '+' | '-' | '*' | '/' | '%' | '==' | '!=' | '<' | '<=' | '>' | '>=' | '&&' | '||';
export type UnaryOp = '!' | '-';

export function binaryResult(op: string, left: SemanticType, right: SemanticType): SemanticType {
  if (left === 'error' || right === 'error') return 'error';
  if (left === 'void' || right === 'void') return 'error';
  switch (op) {
    case '+':
      if (left === 'string' && right === 'string') return 'string';
      if (isNumeric(left) && isNumeric(right)) return left === 'float' || right === 'float' ? 'float' : 'int';
      return 'error';
    case '-':
    case '*':
      if (isNumeric(left) && isNumeric(right)) return left === 'float' || right === 'float' ? 'float' : 'int';
      return 'error';
    case '/':
      return isNumeric(left) && isNumeric(right) ? 'float' : 'error';
    case '%':
      return left === 'int' && right === 'int' ? 'int' : 'error';
    case '<':
    case '<=':
    case '>':
    case '>=':
      return isNumeric(left) && isNumeric(right) ? 'bool' : 'error';
    case '==':
    case '!=':
      if (isNumeric(left) && isNumeric(right)) return 'bool';
      if (left === 'string' && right === 'string') return 'bool';
      if (left === 'bool' && right === 'bool') return 'bool';
      return 'error';
    case '&&':
    case '||':
      return left === 'bool' && right === 'bool' ? 'bool' : 'error';
    default:
      return 'error';
  }
}

export function unaryResult(op: string, operand: SemanticType): SemanticType {
  if (operand === 'error') return 'error';
  if (op === '!' && operand === 'bool') return 'bool';
  if (op === '-' && isNumeric(operand)) return operand;
  return 'error';
}

export interface ColorNormalization {
  ok: boolean;
  normalized?: string;
  reason?: string;
}

/** Normalize #RGB -> #rrggbb, lowercase #RRGGBB/#RRGGBBAA and preserve alpha. */
export function normalizeColorLiteral(text: string): ColorNormalization {
  if (!text.startsWith('#')) {
    return { ok: false, reason: 'A color literal must start with "#".' };
  }
  const digits = text.slice(1);
  if (!/^[0-9a-fA-F]+$/.test(digits)) {
    return { ok: false, reason: 'A color literal may contain only hex digits.' };
  }
  if (digits.length !== 3 && digits.length !== 6 && digits.length !== 8) {
    return { ok: false, reason: 'A color literal needs exactly 3, 6 or 8 hex digits.' };
  }
  const expanded =
    digits.length === 3
      ? digits
          .split('')
          .map((digit) => digit + digit)
          .join('')
      : digits;
  return { ok: true, normalized: `#${expanded.toLowerCase()}` };
}

export function isColorLiteral(text: string): boolean {
  return normalizeColorLiteral(text).ok;
}

export function typeOfLiteral(value: number | string | boolean, literalType: ValueType): SemanticType {
  if (literalType === 'color') return normalizeColorLiteral(String(value)).ok ? 'color' : 'error';
  return literalType;
}

export function formatConstant(value: number | string | boolean): string {
  if (typeof value === 'string') return JSON.stringify(value);
  if (typeof value === 'number') {
    if (Object.is(value, -0)) return '-0';
    return String(value);
  }
  return String(value);
}
