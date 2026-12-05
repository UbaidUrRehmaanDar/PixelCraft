import type { Diagnostic } from '../common/diagnostic.ts';
import type {
  IRProgram,
  Operand,
  SlotRef,
  TacInstruction,
  TempOperand,
} from '../icg/tac.ts';
import type { SemanticType } from '../semantic/types.ts';
import type { FunctionAllocation, FunctionFrame, TempLocation } from './model.ts';
import type { TargetAnalysisResult } from './model.ts';

export interface AsmEmitResult {
  status: 'ok' | 'error';
  text: string;
  diagnostics: Diagnostic[];
  functions: number;
  instructions: number;
  constants: number;
  labels: number;
}

interface EmitContext {
  program: IRProgram;
  target: TargetAnalysisResult;
  constants: Map<string, { id: string; type: SemanticType; value: number | string | boolean }>;
  errors: Diagnostic[];
  body: string[];
  instructionCount: number;
  labelCount: number;
}

function addError(context: EmitContext, code: string, message: string) {
  context.errors.push({
    id: `asm-emit:${context.errors.length + 1}`,
    code,
    phase: 'target',
    severity: 'error',
    message,
  });
}

function valueText(value: number | string | boolean): string {
  if (typeof value === 'string') return JSON.stringify(value);
  if (typeof value === 'boolean') return String(value);
  if (Object.is(value, -0)) return '-0';
  return String(value);
}

function constantKey(value: number | string | boolean, type: SemanticType): string {
  if (typeof value === 'number' && Object.is(value, -0)) return `number:-0:${type}`;
  return `${typeof value}:${String(value)}:${type}`;
}

function constantRef(context: EmitContext, value: number | string | boolean, type: SemanticType): string {
  const key = constantKey(value, type);
  const existing = context.constants.get(key);
  if (existing) return existing.id;
  const id = `c${context.constants.size}`;
  context.constants.set(key, { id, type, value });
  return id;
}

function functionFor(context: EmitContext, functionId: string) {
  return context.program.functions.find((candidate) => candidate.id === functionId);
}

function allocationFor(context: EmitContext, functionId: string): FunctionAllocation | null {
  return context.target.allocations.find((candidate) => candidate.functionId === functionId) ?? null;
}

function frameFor(context: EmitContext, functionId: string): FunctionFrame | null {
  return context.target.frames.find((candidate) => candidate.functionId === functionId) ?? null;
}

function tempLocation(allocation: FunctionAllocation | null, temp: TempOperand): TempLocation | null {
  return allocation?.assignments[temp.id] ?? null;
}

function tempText(allocation: FunctionAllocation | null, temp: TempOperand, context: EmitContext): string {
  const location = tempLocation(allocation, temp);
  if (!location) {
    addError(context, 'TGT003', `No target location for temp ${temp.id}.`);
    return 'R7';
  }
  return location.kind === 'register' ? location.register : `S${location.slotIndex}`;
}

function globalIndex(context: EmitContext, slot: SlotRef): number | null {
  const index = context.program.globals.findIndex((candidate) => candidate.id === slot.id);
  if (index < 0) {
    addError(context, 'TGT003', `Global slot ${slot.name} has no G index.`);
    return null;
  }
  return index;
}

function slotIndex(context: EmitContext, functionId: string, slot: SlotRef): number | null {
  if (slot.storage === 'global') return null;
  const frame = frameFor(context, functionId);
  const index = frame?.slots.find((candidate) => candidate.slotId === slot.id)?.index;
  if (index === undefined) {
    addError(context, 'TGT003', `Frame slot ${slot.name} (${slot.id}) has no S index.`);
    return null;
  }
  return index;
}

function slotOperandText(context: EmitContext, functionId: string, slot: SlotRef): string {
  if (slot.storage === 'global') {
    const index = globalIndex(context, slot);
    return index === null ? 'G0' : `G${index}`;
  }
  const index = slotIndex(context, functionId, slot);
  return index === null ? 'S0' : `S${index}`;
}

function operandText(
  context: EmitContext,
  functionId: string,
  allocation: FunctionAllocation | null,
  operand: Operand,
): string {
  if (operand.kind === 'imm') return constantRef(context, operand.value, operand.type);
  if (operand.kind === 'temp') return tempText(allocation, operand, context);
  return slotOperandText(context, functionId, operand.slot);
}

function destinationRegister(context: EmitContext, allocation: FunctionAllocation | null, temp: TempOperand): string {
  const location = tempLocation(allocation, temp);
  if (!location) {
    addError(context, 'TGT003', `No destination location for temp ${temp.id}.`);
    return 'R6';
  }
  return location.kind === 'register' ? location.register : 'R6';
}

function storeSpillIfNeeded(
  context: EmitContext,
  allocation: FunctionAllocation | null,
  temp: TempOperand,
  register: string,
) {
  const location = tempLocation(allocation, temp);
  if (location?.kind === 'spill') context.body.push(`  STS S${location.slotIndex}, ${register}`);
}

function scratchLoad(
  context: EmitContext,
  functionId: string,
  allocation: FunctionAllocation | null,
  operand: Operand,
  register: string,
): string {
  if (operand.kind === 'temp') {
    const text = tempText(allocation, operand, context);
    if (text.startsWith('R')) return text;
    context.body.push(`  LDS ${register}, ${text}`);
    return register;
  }
  if (operand.kind === 'slot') {
    const text = slotOperandText(context, functionId, operand.slot);
    if (text.startsWith('G')) context.body.push(`  LDG ${register}, ${text}`);
    else context.body.push(`  LDS ${register}, ${text}`);
    return register;
  }
  const ref = constantRef(context, operand.value, operand.type);
  context.body.push(`  LDI ${register}, ${ref}`);
  return register;
}

function arithmeticOperand(
  context: EmitContext,
  functionId: string,
  allocation: FunctionAllocation | null,
  operand: Operand,
  scratch: string,
): string {
  if (operand.kind === 'imm') return constantRef(context, operand.value, operand.type);
  if (operand.kind === 'temp') {
    const location = tempLocation(allocation, operand);
    if (location?.kind === 'spill') {
      context.body.push(`  LDS ${scratch}, S${location.slotIndex}`);
      return scratch;
    }
    return tempText(allocation, operand, context);
  }
  const text = slotOperandText(context, functionId, operand.slot);
  context.body.push(text.startsWith('G') ? `  LDG ${scratch}, ${text}` : `  LDS ${scratch}, ${text}`);
  return scratch;
}

function widenIfNeeded(
  context: EmitContext,
  functionId: string,
  allocation: FunctionAllocation | null,
  operand: Operand,
  from: SemanticType,
  to: SemanticType,
): string {
  const text = operandText(context, functionId, allocation, operand);
  if (from === 'int' && to === 'float') {
    const source = text.startsWith('R') ? text : scratchLoad(context, functionId, allocation, operand, 'R5');
    context.body.push(`  WIDEN R5, ${source}`);
    return 'R5';
  }
  return text;
}

function opcodeForBinary(operator: string, resultType: SemanticType): string | null {
  if (operator === '+' && resultType === 'string') return 'CONCAT.s';
  if (operator === '/') return 'DIV.f';
  if (operator === '%') return 'MOD.i';
  if (operator === '==') return 'EQ.b';
  if (operator === '!=') return 'NE.b';
  if (operator === '<') return 'LT.b';
  if (operator === '<=') return 'LE.b';
  if (operator === '>') return 'GT.b';
  if (operator === '>=') return 'GE.b';
  const suffix = resultType === 'float' ? 'f' : 'i';
  if (operator === '+') return `ADD.${suffix}`;
  if (operator === '-') return `SUB.${suffix}`;
  if (operator === '*') return `MUL.${suffix}`;
  return null;
}

function emitInstruction(
  context: EmitContext,
  functionId: string,
  allocation: FunctionAllocation | null,
  instruction: TacInstruction,
) {
  const opText = (operand: Operand) => operandText(context, functionId, allocation, operand);
  const comment = ` ; ${instruction.id} L${instruction.span.line}:${instruction.span.col}`;
  const push = (text: string) => {
    context.body.push(`  ${text}${comment}`);
    context.instructionCount += 1;
  };
  switch (instruction.op) {
    case 'CONST': {
      const dst = destinationRegister(context, allocation, instruction.dst);
      push(`LDI ${dst}, ${constantRef(context, instruction.src.value, instruction.src.type)}`);
      storeSpillIfNeeded(context, allocation, instruction.dst, dst);
      break;
    }
    case 'MOVE': {
      const dst = destinationRegister(context, allocation, instruction.dst);
      if (instruction.src.kind === 'imm') {
        push(`LDI ${dst}, ${constantRef(context, instruction.src.value, instruction.src.type)}`);
      } else if (instruction.src.kind === 'temp') {
        const source = tempText(allocation, instruction.src, context);
        if (source.startsWith('R')) push(`MOV ${dst}, ${source}`);
        else {
          push(`LDS ${dst}, ${source}`);
        }
      } else {
        const source = slotOperandText(context, functionId, instruction.src.slot);
        push(source.startsWith('G') ? `LDG ${dst}, ${source}` : `LDS ${dst}, ${source}`);
      }
      storeSpillIfNeeded(context, allocation, instruction.dst, dst);
      break;
    }
    case 'LOAD_SLOT': {
      const dst = destinationRegister(context, allocation, instruction.dst);
      const source = slotOperandText(context, functionId, instruction.slot);
      push(source.startsWith('G') ? `LDG ${dst}, ${source}` : `LDS ${dst}, ${source}`);
      storeSpillIfNeeded(context, allocation, instruction.dst, dst);
      break;
    }
    case 'STORE_SLOT': {
      const sourceType = operandTypeOf(instruction.src);
      const register =
        instruction.slot.type === 'float' && sourceType === 'int'
          ? widenIfNeeded(context, functionId, allocation, instruction.src, sourceType, 'float')
          : scratchLoad(context, functionId, allocation, instruction.src, 'R4');
      const target = slotOperandText(context, functionId, instruction.slot);
      push(target.startsWith('G') ? `STG ${target}, ${register}` : `STS ${target}, ${register}`);
      break;
    }
    case 'BIN': {
      const opcode = opcodeForBinary(instruction.operator, instruction.resultType);
      if (!opcode) {
        addError(context, 'TGT003', `Unsupported binary operator ${instruction.operator}.`);
        break;
      }
      const dst = destinationRegister(context, allocation, instruction.dst);
      const left = arithmeticOperand(context, functionId, allocation, instruction.left, 'R4');
      const right = arithmeticOperand(context, functionId, allocation, instruction.right, 'R5');
      push(`${opcode} ${dst}, ${left}, ${right}`);
      storeSpillIfNeeded(context, allocation, instruction.dst, dst);
      break;
    }
    case 'UN': {
      const dst = destinationRegister(context, allocation, instruction.dst);
      const opcode =
        instruction.operator === '!'
          ? 'NOT.b'
          : instruction.resultType === 'float'
            ? 'NEG.f'
            : 'NEG.i';
      push(
        `${opcode} ${dst}, ${arithmeticOperand(context, functionId, allocation, instruction.operand, 'R4')}`,
      );
      storeSpillIfNeeded(context, allocation, instruction.dst, dst);
      break;
    }
    case 'READ_TICK': {
      const dst = destinationRegister(context, allocation, instruction.dst);
      push(`${instruction.which === 'frame' ? 'READ_FRAME' : 'READ_TIME'} ${dst}`);
      storeSpillIfNeeded(context, allocation, instruction.dst, dst);
      break;
    }
    case 'LABEL':
      context.body.push(`${instruction.label}:`);
      context.labelCount += 1;
      break;
    case 'JMP':
      push(`JMP ${instruction.target}`);
      break;
    case 'BR_TRUE':
      push(`JNZ ${scratchLoad(context, functionId, allocation, instruction.cond, 'R4')}, ${instruction.target}`);
      break;
    case 'BR_FALSE':
      push(`JZ ${scratchLoad(context, functionId, allocation, instruction.cond, 'R4')}, ${instruction.target}`);
      break;
    case 'CALL': {
      const callee = functionFor(context, instruction.functionId);
      const args = instruction.args
        .map((arg, index) => {
          const paramType = callee?.params[index]?.type;
          if (paramType === 'float' && operandTypeOf(arg) === 'int') {
            return widenIfNeeded(context, functionId, allocation, arg, 'int', 'float');
          }
          return opText(arg);
        })
        .join(',');
      const dst = instruction.dst
        ? destinationRegister(context, allocation, instruction.dst)
        : null;
      if (instruction.dst) push(`CALL ${dst}, ${instruction.functionName}, [${args}]`);
      else push(`CALLV ${instruction.functionName}, [${args}]`);
      if (instruction.dst) storeSpillIfNeeded(context, allocation, instruction.dst, dst ?? 'R6');
      break;
    }
    case 'HOST': {
      const args = instruction.args.map(opText).join(',');
      const dst = instruction.dst
        ? destinationRegister(context, allocation, instruction.dst)
        : null;
      if (instruction.dst) push(`HOST ${dst}, ${instruction.builtin}, [${args}]`);
      else push(`HOSTV ${instruction.builtin}, [${args}]`);
      if (instruction.dst) storeSpillIfNeeded(context, allocation, instruction.dst, dst ?? 'R6');
      break;
    }
    case 'RET': {
      if (!instruction.value) {
        push('RETV');
        break;
      }
      const value = widenIfNeeded(
        context,
        functionId,
        allocation,
        instruction.value,
        operandTypeOf(instruction.value),
        functionFor(context, functionId)?.returnType ?? 'int',
      );
      // Approved ABI: R0 carries the return value, so a value living in R1–R3
      // or a spill slot is moved into R0 first. `RET` always names R0.
      if (value !== 'R0') push(`MOV R0, ${value}`);
      push('RET R0');
      break;
    }
    case 'PUSH_HANDLER':
      push(`PUSH_H ${instruction.target}`);
      break;
    case 'POP_HANDLER':
      push('POP_H');
      break;
    case 'GET_EXCEPTION': {
      const dst = destinationRegister(context, allocation, instruction.dst);
      push(`GET_ERR ${dst}`);
      storeSpillIfNeeded(context, allocation, instruction.dst, dst);
      break;
    }
    case 'THROW':
      push(`THROW ${opText(instruction.value)}`);
      break;
    default:
      addError(context, 'TGT003', `Unsupported TAC instruction ${(instruction as { op: string }).op}.`);
  }
}

function operandTypeOf(operand: Operand): SemanticType {
  return operand.kind === 'imm'
    ? operand.type
    : operand.kind === 'temp'
      ? operand.type
      : operand.slot.type;
}

function functionHeader(
  context: EmitContext,
  fn: IRProgram['functions'][number],
  frame: FunctionFrame | null,
): string[] {
  if (!frame) {
    addError(context, 'TGT003', `Function ${fn.name} has no frame layout.`);
    return [];
  }
  const lines = [
    `.func ${fn.name} params=${frame.params} slots=${frame.totalSlots} ret=${fn.returnType}`,
  ];
  for (const slot of frame.slots) {
    if (slot.kind === 'param') lines.push(`  .param ${slot.index} ${slot.type}`);
    else lines.push(`  .slot ${slot.index} ${slot.type}`);
  }
  return lines;
}


/**
 * TAC keeps instructions that follow an unconditional terminator: a `return`
 * inside a switch arm is emitted before the arm's completion jump, and a
 * trailing label-only instruction ends up at the very end of the function. The
 * assembler resolves such a label to `instructions.length`, which the verifier
 * correctly rejects as "points outside the function".
 *
 * Emitting only instructions reachable from the function entry removes dead
 * jumps and drops labels nobody can jump to. Handler entry labels are treated as
 * reachable because an exception may arrive there.
 */
function reachableInstructions(fn: IRProgram['functions'][number]): TacInstruction[] {
  const labelIndex = new Map<string, number>();
  fn.instructions.forEach((instruction, index) => {
    if (instruction.op === 'LABEL') labelIndex.set(instruction.label, index);
  });
  const reachable = new Set<number>();
  const queue: number[] = [0];
  while (queue.length > 0) {
    const index = queue.pop() as number;
    if (index < 0 || index >= fn.instructions.length || reachable.has(index)) continue;
    reachable.add(index);
    const instruction = fn.instructions[index];
    switch (instruction.op) {
      case 'JMP': {
        const target = labelIndex.get(instruction.target);
        if (target !== undefined) queue.push(target);
        break;
      }
      case 'RET':
      case 'THROW':
        break;
      case 'BR_TRUE':
      case 'BR_FALSE': {
        const target = labelIndex.get(instruction.target);
        if (target !== undefined) queue.push(target);
        queue.push(index + 1);
        break;
      }
      case 'PUSH_HANDLER': {
        const target = labelIndex.get(instruction.target);
        if (target !== undefined) queue.push(target);
        queue.push(index + 1);
        break;
      }
      default:
        queue.push(index + 1);
        break;
    }
  }
  return fn.instructions.filter((_, index) => reachable.has(index));
}

export function emitAssembly(program: IRProgram, target: TargetAnalysisResult): AsmEmitResult {
  const context: EmitContext = {
    program,
    target,
    constants: new Map(),
    errors: [],
    body: [],
    instructionCount: 0,
    labelCount: 0,
  };
  const functions: string[] = [];
  for (const fn of program.functions) {
    const allocation = allocationFor(context, fn.id);
    const frame = frameFor(context, fn.id);
    const lines = functionHeader(context, fn, frame);
    context.body = lines;
    if (allocation) {
      for (const instruction of reachableInstructions(fn)) {
        emitInstruction(context, fn.id, allocation, instruction);
      }
    }
    context.body.push('.end');
    functions.push(...context.body, '');
  }
  const header: string[] = [
    '.pcasm 1',
    `.canvas ${program.canvas.width} ${program.canvas.height}`,
    `.globals ${program.globals.length}`,
    ...program.globals.map((slot, index) => `.global ${index} ${slot.type}`),
    `.entry ${program.functions.find((fn) => fn.id === program.initId)?.name ?? '__init'}`,
    `.render ${program.renderId ? program.functions.find((fn) => fn.id === program.renderId)?.name ?? 'none' : 'none'}`,
  ];
  const constants = [...context.constants.values()]
    .sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)))
    .map((constant) => `.const ${constant.id} ${constant.type} ${valueText(constant.value)}`);
  const text = [...header, ...constants, '', ...functions].join('\n').replace(/\n+$/, '\n');
  return {
    status: context.errors.length > 0 ? 'error' : 'ok',
    text,
    diagnostics: context.errors,
    functions: program.functions.length,
    instructions: context.instructionCount,
    constants: context.constants.size,
    labels: context.labelCount,
  };
}
