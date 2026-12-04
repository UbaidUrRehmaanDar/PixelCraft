import {
  operandText,
  type ImmOperand,
  type IRFunction,
  type Operand,
  type TacInstruction,
  type TempOperand,
} from './tac.ts';

export interface Quadruple {
  index: number;
  id: string;
  op: string;
  arg1: string;
  arg2: string;
  result: string;
  meta: string;
}

export interface Triple {
  index: number;
  op: string;
  arg1: string;
  arg2: string;
  destination: string;
}

export interface IndirectTriples {
  triples: Triple[];
  pointers: number[];
  note: string;
}

function tempOf(instruction: TacInstruction): TempOperand | null {
  switch (instruction.op) {
    case 'CONST':
    case 'MOVE':
    case 'LOAD_SLOT':
    case 'BIN':
    case 'UN':
    case 'READ_TICK':
    case 'GET_EXCEPTION':
      return instruction.dst;
    case 'CALL':
    case 'HOST':
      return instruction.dst;
    default:
      return null;
  }
}

function quadOf(instruction: TacInstruction, index: number): Quadruple {
  const base = { index, id: instruction.id, meta: instruction.effect };
  switch (instruction.op) {
    case 'CONST':
      return { ...base, op: 'const', arg1: operandText(instruction.src), arg2: '', result: instruction.dst.id };
    case 'MOVE':
      return { ...base, op: '=', arg1: operandText(instruction.src), arg2: '', result: instruction.dst.id };
    case 'LOAD_SLOT':
      return { ...base, op: 'load', arg1: instruction.slot.name, arg2: '', result: instruction.dst.id };
    case 'STORE_SLOT':
      return { ...base, op: 'store', arg1: instruction.slot.name, arg2: operandText(instruction.src), result: '' };
    case 'BIN':
      return {
        ...base,
        op: instruction.operator,
        arg1: operandText(instruction.left),
        arg2: operandText(instruction.right),
        result: instruction.dst.id,
      };
    case 'UN':
      return { ...base, op: `unary ${instruction.operator}`, arg1: operandText(instruction.operand), arg2: '', result: instruction.dst.id };
    case 'READ_TICK':
      return { ...base, op: 'tick', arg1: instruction.which, arg2: '', result: instruction.dst.id };
    case 'LABEL':
      return { ...base, op: 'label', arg1: instruction.label, arg2: '', result: '' };
    case 'JMP':
      return { ...base, op: 'goto', arg1: instruction.target, arg2: '', result: '' };
    case 'BR_TRUE':
    case 'BR_FALSE':
      return {
        ...base,
        op: instruction.op === 'BR_TRUE' ? 'if' : 'ifFalse',
        arg1: operandText(instruction.cond),
        arg2: instruction.target,
        result: '',
      };
    case 'CALL':
      return {
        ...base,
        op: 'call',
        arg1: instruction.functionName,
        arg2: instruction.args.map((arg) => operandText(arg)).join(', '),
        result: instruction.dst?.id ?? '',
      };
    case 'HOST':
      return {
        ...base,
        op: 'host',
        arg1: instruction.builtin,
        arg2: instruction.args.map((arg) => operandText(arg)).join(', '),
        result: instruction.dst?.id ?? '',
      };
    case 'RET':
      return { ...base, op: 'return', arg1: instruction.value ? operandText(instruction.value) : '', arg2: '', result: '' };
    case 'PUSH_HANDLER':
      return { ...base, op: 'push_handler', arg1: instruction.target, arg2: '', result: '' };
    case 'POP_HANDLER':
      return { ...base, op: 'pop_handler', arg1: '', arg2: '', result: '' };
    case 'GET_EXCEPTION':
      return { ...base, op: 'get_exception', arg1: '', arg2: '', result: instruction.dst.id };
    case 'THROW':
      return { ...base, op: 'throw', arg1: operandText(instruction.value), arg2: '', result: '' };
    default:
      return { ...base, op: 'nop', arg1: '', arg2: '', result: '' };
  }
}

export function toQuadruples(fn: IRFunction): Quadruple[] {
  return fn.instructions.map((instruction, index) => quadOf(instruction, index));
}

function tripleValue(operand: Operand, producers: ReadonlyMap<string, number>): string {
  if (operand.kind === 'temp') {
    const row = producers.get(operand.id);
    return row === undefined ? operand.id : `(${row})`;
  }
  if (operand.kind === 'slot') return operand.slot.name;
  const imm = operand as ImmOperand;
  if (typeof imm.value === 'string') return JSON.stringify(imm.value);
  if (typeof imm.value === 'number' && Object.is(imm.value, -0)) return '-0';
  return String(imm.value);
}

export function toTriples(fn: IRFunction): Triple[] {
  const producers = new Map<string, number>();
  fn.instructions.forEach((instruction, index) => {
    const dst = tempOf(instruction);
    if (dst) producers.set(dst.id, index);
  });

  return fn.instructions.map((instruction, index) => {
    const dest = tempOf(instruction)?.id ?? '';
    const v = (operand: Operand) => tripleValue(operand, producers);
    switch (instruction.op) {
      case 'CONST':
        return { index, op: 'const', arg1: operandText(instruction.src), arg2: '', destination: dest };
      case 'MOVE':
        return { index, op: '=', arg1: v(instruction.src), arg2: '', destination: dest };
      case 'LOAD_SLOT':
        return { index, op: 'load', arg1: instruction.slot.name, arg2: '', destination: dest };
      case 'STORE_SLOT':
        return { index, op: 'store', arg1: instruction.slot.name, arg2: v(instruction.src), destination: '' };
      case 'BIN':
        return { index, op: instruction.operator, arg1: v(instruction.left), arg2: v(instruction.right), destination: dest };
      case 'UN':
        return { index, op: `unary ${instruction.operator}`, arg1: v(instruction.operand), arg2: '', destination: dest };
      case 'READ_TICK':
        return { index, op: 'tick', arg1: instruction.which, arg2: '', destination: dest };
      case 'LABEL':
        return { index, op: 'label', arg1: instruction.label, arg2: '', destination: '' };
      case 'JMP':
        return { index, op: 'goto', arg1: instruction.target, arg2: '', destination: '' };
      case 'BR_TRUE':
      case 'BR_FALSE':
        return {
          index,
          op: instruction.op === 'BR_TRUE' ? 'if' : 'ifFalse',
          arg1: v(instruction.cond),
          arg2: instruction.target,
          destination: '',
        };
      case 'CALL':
        return {
          index,
          op: 'call',
          arg1: instruction.functionName,
          arg2: instruction.args.map((arg) => v(arg)).join(', '),
          destination: dest,
        };
      case 'HOST':
        return {
          index,
          op: 'host',
          arg1: instruction.builtin,
          arg2: instruction.args.map((arg) => v(arg)).join(', '),
          destination: dest,
        };
      case 'RET':
        return { index, op: 'return', arg1: instruction.value ? v(instruction.value) : '', arg2: '', destination: '' };
      case 'PUSH_HANDLER':
        return { index, op: 'push_handler', arg1: instruction.target, arg2: '', destination: '' };
      case 'POP_HANDLER':
        return { index, op: 'pop_handler', arg1: '', arg2: '', destination: '' };
      case 'GET_EXCEPTION':
        return { index, op: 'get_exception', arg1: '', arg2: '', destination: dest };
      case 'THROW':
        return { index, op: 'throw', arg1: v(instruction.value), arg2: '', destination: '' };
      default:
        return { index, op: 'nop', arg1: '', arg2: '', destination: '' };
    }
  });
}

export function toIndirectTriples(fn: IRFunction): IndirectTriples {
  const triples = toTriples(fn);
  return {
    triples,
    pointers: triples.map((triple) => triple.index),
    note:
      'The pointer order is the identity order. Reordering is an optimization, not a G6 transformation; no referenced IDs are rewritten.',
  };
}
