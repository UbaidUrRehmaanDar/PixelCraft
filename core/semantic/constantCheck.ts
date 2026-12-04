import type { Binary, Expression, Literal, Unary } from '../ast/nodes.ts';
import type { SemanticType } from './types.ts';

export interface ConstantValue {
  known: boolean;
  type: SemanticType;
  value?: number | string | boolean;
  /** Why the expression is not a literal-only constant. */
  reason?: string;
}

const UNKNOWN = (type: SemanticType, reason: string): ConstantValue => ({
  known: false,
  type,
  reason,
});

/**
 * Bottom-up literal-only evaluator. It never propagates user constants and is
 * deliberately separate from the optional optimizer. Numbers follow JS Number
 * semantics, including `-0`; strings use JS concatenation for `+`.
 */
export function evaluateConstant(expression: Expression): ConstantValue {
  if (expression.kind === 'Literal') return evaluateLiteral(expression);
  if (expression.kind === 'Unary') return evaluateUnary(expression);
  if (expression.kind === 'Binary') return evaluateBinary(expression);
  if (expression.kind === 'BuiltinVar') {
    return expression.name === 'frame'
      ? UNKNOWN('int', 'frame is read at runtime')
      : UNKNOWN('float', 'time is read at runtime');
  }
  if (expression.kind === 'Identifier') return UNKNOWN('error', 'identifier is not a literal');
  if (expression.kind === 'Call') return UNKNOWN('error', 'call is not a literal');
  return UNKNOWN('error', 'expression is not a literal');
}

function evaluateLiteral(literal: Literal): ConstantValue {
  return { known: true, type: literal.literalType, value: literal.value };
}

function evaluateUnary(unary: Unary): ConstantValue {
  const operand = evaluateConstant(unary.operand);
  if (!operand.known) return UNKNOWN('error', operand.reason ?? 'operand is not constant');
  if (unary.op === '!' && operand.type === 'bool' && typeof operand.value === 'boolean') {
    return { known: true, type: 'bool', value: !operand.value };
  }
  if (unary.op === '-' && (operand.type === 'int' || operand.type === 'float')) {
    if (typeof operand.value !== 'number') return UNKNOWN(operand.type, 'numeric value missing');
    return { known: true, type: operand.type, value: -operand.value };
  }
  return UNKNOWN('error', 'unary operator is not defined for the operand');
}

function evaluateBinary(binary: Binary): ConstantValue {
  const left = evaluateConstant(binary.left);
  const right = evaluateConstant(binary.right);

  // Short-circuit still evaluates both children for static validation; the
  // right operand is never folded away here.
  if (binary.op === '&&' || binary.op === '||') {
    if (
      left.known &&
      left.type === 'bool' &&
      typeof left.value === 'boolean' &&
      right.known &&
      right.type === 'bool' &&
      typeof right.value === 'boolean'
    ) {
      const value = binary.op === '&&' ? left.value && right.value : left.value || right.value;
      return { known: true, type: 'bool', value };
    }
    return UNKNOWN('bool', 'logical operands are not both literal');
  }

  if (!left.known || !right.known) return UNKNOWN('error', 'operand is not a literal');
  if (left.value === undefined || right.value === undefined) {
    return UNKNOWN('error', 'literal value missing');
  }

  switch (binary.op) {
    case '+':
      if (left.type === 'string' && right.type === 'string') {
        return { known: true, type: 'string', value: String(left.value) + String(right.value) };
      }
      if (
        (left.type === 'int' || left.type === 'float') &&
        (right.type === 'int' || right.type === 'float')
      ) {
        return {
          known: true,
          type: left.type === 'float' || right.type === 'float' ? 'float' : 'int',
          value: Number(left.value) + Number(right.value),
        };
      }
      return UNKNOWN('error', 'addition is not defined for these literals');
    case '-':
      if (
        (left.type === 'int' || left.type === 'float') &&
        (right.type === 'int' || right.type === 'float')
      ) {
        return {
          known: true,
          type: left.type === 'float' || right.type === 'float' ? 'float' : 'int',
          value: Number(left.value) - Number(right.value),
        };
      }
      return UNKNOWN('error', 'subtraction is not defined for these literals');
    case '*':
      if (
        (left.type === 'int' || left.type === 'float') &&
        (right.type === 'int' || right.type === 'float')
      ) {
        return {
          known: true,
          type: left.type === 'float' || right.type === 'float' ? 'float' : 'int',
          value: Number(left.value) * Number(right.value),
        };
      }
      return UNKNOWN('error', 'multiplication is not defined for these literals');
    case '/':
      if (
        (left.type === 'int' || left.type === 'float') &&
        (right.type === 'int' || right.type === 'float')
      ) {
        return { known: true, type: 'float', value: Number(left.value) / Number(right.value) };
      }
      return UNKNOWN('error', 'division is not defined for these literals');
    case '%':
      if (left.type === 'int' && right.type === 'int') {
        return { known: true, type: 'int', value: Number(left.value) % Number(right.value) };
      }
      return UNKNOWN('error', 'remainder requires int literals');
    case '==':
    case '!=':
      if (
        ((left.type === 'int' || left.type === 'float') &&
          (right.type === 'int' || right.type === 'float')) ||
        (left.type === 'string' && right.type === 'string') ||
        (left.type === 'bool' && right.type === 'bool')
      ) {
        const equal = left.value === right.value;
        return { known: true, type: 'bool', value: binary.op === '==' ? equal : !equal };
      }
      return UNKNOWN('error', 'equality is not defined for these literals');
    case '<':
    case '<=':
    case '>':
    case '>=':
      if (
        (left.type === 'int' || left.type === 'float') &&
        (right.type === 'int' || right.type === 'float')
      ) {
        const a = Number(left.value);
        const b = Number(right.value);
        const value =
          binary.op === '<' ? a < b : binary.op === '<=' ? a <= b : binary.op === '>' ? a > b : a >= b;
        return { known: true, type: 'bool', value };
      }
      return UNKNOWN('error', 'comparison is not defined for these literals');
    default:
      return UNKNOWN('error', `unknown operator ${binary.op}`);
  }
}

/** True when the right operand of `/` or `%` is a statically known zero. */
export function isKnownZeroDivisor(expression: Expression): boolean {
  if (expression.kind !== 'Binary' || (expression.op !== '/' && expression.op !== '%')) return false;
  const right = evaluateConstant(expression.right);
  return right.known && typeof right.value === 'number' && right.value === 0;
}

export function constantValueText(value: ConstantValue): string | null {
  if (!value.known || value.value === undefined) return null;
  if (typeof value.value === 'string') return JSON.stringify(value.value);
  if (typeof value.value === 'number' && Object.is(value.value, -0)) return '-0';
  return String(value.value);
}
