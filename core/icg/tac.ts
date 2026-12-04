import type { Diagnostic } from '../common/diagnostic.ts';
import type { Span } from '../common/span.ts';
import type { Step } from '../common/trace.ts';
import type { SemanticType } from '../semantic/types.ts';

export type IRStorage = 'global' | 'local' | 'parameter';
export type IREffect =
  | 'pure'
  | 'read'
  | 'write'
  | 'call'
  | 'host'
  | 'control'
  | 'handler'
  | 'throw'
  | 'return';

export interface SlotRef {
  id: string;
  name: string;
  type: SemanticType;
  storage: IRStorage;
}

export interface TempOperand {
  kind: 'temp';
  id: string;
  type: SemanticType;
}

export interface SlotOperand {
  kind: 'slot';
  slot: SlotRef;
}

export interface ImmOperand {
  kind: 'imm';
  value: number | string | boolean;
  type: SemanticType;
}

export type Operand = TempOperand | SlotOperand | ImmOperand;

interface InstrBase {
  id: string;
  span: Span;
  originIds: string[];
  effect: IREffect;
}

export interface ConstInstr extends InstrBase {
  op: 'CONST';
  dst: TempOperand;
  src: ImmOperand;
}
export interface MoveInstr extends InstrBase {
  op: 'MOVE';
  dst: TempOperand;
  src: Operand;
}
export interface LoadSlotInstr extends InstrBase {
  op: 'LOAD_SLOT';
  dst: TempOperand;
  slot: SlotRef;
}
export interface StoreSlotInstr extends InstrBase {
  op: 'STORE_SLOT';
  slot: SlotRef;
  src: Operand;
}
export interface BinInstr extends InstrBase {
  op: 'BIN';
  operator: string;
  dst: TempOperand;
  left: Operand;
  right: Operand;
  resultType: SemanticType;
}
export interface UnInstr extends InstrBase {
  op: 'UN';
  operator: string;
  dst: TempOperand;
  operand: Operand;
  resultType: SemanticType;
}
export interface ReadTickInstr extends InstrBase {
  op: 'READ_TICK';
  dst: TempOperand;
  which: 'frame' | 'time';
}
export interface LabelInstr extends InstrBase {
  op: 'LABEL';
  label: string;
}
export interface JmpInstr extends InstrBase {
  op: 'JMP';
  target: string;
}
export interface BranchInstr extends InstrBase {
  op: 'BR_TRUE' | 'BR_FALSE';
  cond: Operand;
  target: string;
}
export interface CallInstr extends InstrBase {
  op: 'CALL';
  dst: TempOperand | null;
  functionId: string;
  functionName: string;
  args: Operand[];
  resultType: SemanticType;
}
export interface HostInstr extends InstrBase {
  op: 'HOST';
  dst: TempOperand | null;
  builtin: string;
  args: Operand[];
  resultType: SemanticType;
}
export interface RetInstr extends InstrBase {
  op: 'RET';
  value: Operand | null;
}
export interface PushHandlerInstr extends InstrBase {
  op: 'PUSH_HANDLER';
  target: string;
}
export interface PopHandlerInstr extends InstrBase {
  op: 'POP_HANDLER';
}
export interface GetExceptionInstr extends InstrBase {
  op: 'GET_EXCEPTION';
  dst: TempOperand;
}
export interface ThrowInstr extends InstrBase {
  op: 'THROW';
  value: Operand;
}

export type TacInstruction =
  | ConstInstr
  | MoveInstr
  | LoadSlotInstr
  | StoreSlotInstr
  | BinInstr
  | UnInstr
  | ReadTickInstr
  | LabelInstr
  | JmpInstr
  | BranchInstr
  | CallInstr
  | HostInstr
  | RetInstr
  | PushHandlerInstr
  | PopHandlerInstr
  | GetExceptionInstr
  | ThrowInstr;

export interface IRFunction {
  id: string;
  name: string;
  kind: 'init' | 'render' | 'user';
  params: SlotRef[];
  locals: SlotRef[];
  returnType: SemanticType;
  instructions: TacInstruction[];
}

export interface CanvasMetadata {
  width: number;
  height: number;
}

export interface ConstantEntry {
  id: string;
  value: number | string | boolean;
  type: SemanticType;
}

export interface IRProgram {
  version: 1;
  globals: SlotRef[];
  functions: IRFunction[];
  initId: string;
  renderId?: string;
  canvas: CanvasMetadata;
  constants: ConstantEntry[];
}

export interface TacGenerationResult {
  status: 'ok' | 'error';
  program: IRProgram;
  instructions: TacInstruction[];
  diagnostics: Diagnostic[];
  steps: Step[];
  backpatch: BackpatchEvent[];
  traceTruncated: boolean;
}

export interface BackpatchEvent {
  kind: 'makelist' | 'merge' | 'patch';
  listId: number;
  detail: string;
  label?: string;
  patched?: number;
  otherList?: number;
}

export function tempOperand(id: string, type: SemanticType): TempOperand {
  return { kind: 'temp', id, type };
}

export function slotOperand(slot: SlotRef): SlotOperand {
  return { kind: 'slot', slot };
}

export function immOperand(value: number | string | boolean, type: SemanticType): ImmOperand {
  return { kind: 'imm', value, type };
}

export function operandType(operand: Operand): SemanticType {
  return operand.kind === 'temp' || operand.kind === 'imm' ? operand.type : operand.slot.type;
}

export function operandText(operand: Operand, shortTemps = false): string {
  if (operand.kind === 'temp') return shortTemps ? operand.id.replace(/^t\d+_?/, 't') : operand.id;
  if (operand.kind === 'slot') return operand.slot.name;
  if (typeof operand.value === 'string') return JSON.stringify(operand.value);
  if (typeof operand.value === 'number' && Object.is(operand.value, -0)) return '-0';
  return String(operand.value);
}

export function instructionText(instruction: TacInstruction): string {
  switch (instruction.op) {
    case 'CONST':
      return `${instruction.dst.id} = const ${operandText(instruction.src)}`;
    case 'MOVE':
      return `${instruction.dst.id} = ${operandText(instruction.src)}`;
    case 'LOAD_SLOT':
      return `${instruction.dst.id} = ${instruction.slot.name}`;
    case 'STORE_SLOT':
      return `${instruction.slot.name} = ${operandText(instruction.src)}`;
    case 'BIN':
      return `${instruction.dst.id} = ${operandText(instruction.left)} ${instruction.operator} ${operandText(instruction.right)}`;
    case 'UN':
      return `${instruction.dst.id} = ${instruction.operator}${operandText(instruction.operand)}`;
    case 'READ_TICK':
      return `${instruction.dst.id} = tick.${instruction.which}`;
    case 'LABEL':
      return `${instruction.label}:`;
    case 'JMP':
      return `goto ${instruction.target}`;
    case 'BR_TRUE':
      return `if ${operandText(instruction.cond)} goto ${instruction.target}`;
    case 'BR_FALSE':
      return `ifFalse ${operandText(instruction.cond)} goto ${instruction.target}`;
    case 'CALL': {
      const args = instruction.args.map((arg) => operandText(arg)).join(', ');
      return `${instruction.dst ? `${instruction.dst.id} = ` : ''}call ${instruction.functionName}(${args})`;
    }
    case 'HOST': {
      const args = instruction.args.map((arg) => operandText(arg)).join(', ');
      return `${instruction.dst ? `${instruction.dst.id} = ` : ''}host ${instruction.builtin}(${args})`;
    }
    case 'RET':
      return instruction.value ? `return ${operandText(instruction.value)}` : 'return';
    case 'PUSH_HANDLER':
      return `push_handler ${instruction.target}`;
    case 'POP_HANDLER':
      return 'pop_handler';
    case 'GET_EXCEPTION':
      return `${instruction.dst.id} = get_exception`;
    case 'THROW':
      return `throw ${operandText(instruction.value)}`;
    default:
      return 'nop';
  }
}

export function isTerminator(instruction: TacInstruction): boolean {
  return (
    instruction.op === 'JMP' ||
    instruction.op === 'BR_TRUE' ||
    instruction.op === 'BR_FALSE' ||
    instruction.op === 'RET' ||
    instruction.op === 'THROW'
  );
}

export function instructionDefs(instruction: TacInstruction): string[] {
  switch (instruction.op) {
    case 'CONST':
    case 'MOVE':
    case 'LOAD_SLOT':
    case 'BIN':
    case 'UN':
    case 'READ_TICK':
    case 'GET_EXCEPTION':
      return [instruction.dst.id];
    case 'CALL':
    case 'HOST':
      return instruction.dst ? [instruction.dst.id] : [];
    default:
      return [];
  }
}

export function instructionUses(instruction: TacInstruction): string[] {
  const uses: string[] = [];
  const add = (operand: Operand | null | undefined) => {
    if (operand?.kind === 'temp') uses.push(operand.id);
  };
  switch (instruction.op) {
    case 'MOVE':
    case 'STORE_SLOT':
      add(instruction.src);
      break;
    case 'BIN':
      add(instruction.left);
      add(instruction.right);
      break;
    case 'UN':
      add(instruction.operand);
      break;
    case 'BR_TRUE':
    case 'BR_FALSE':
      add(instruction.cond);
      break;
    case 'CALL':
    case 'HOST':
      for (const arg of instruction.args) add(arg);
      break;
    case 'RET':
      add(instruction.value);
      break;
    case 'THROW':
      add(instruction.value);
      break;
    default:
      break;
  }
  return uses;
}

export function formatTac(program: IRProgram): string {
  const lines: string[] = [
    `.canvas ${program.canvas.width} ${program.canvas.height}`,
    `.globals ${program.globals.length}`,
    ...program.globals.map((slot) => `.global G ${slot.name} ${slot.type}`),
  ];
  for (const fn of program.functions) {
    lines.push(
      '',
      `.func ${fn.name} (${fn.params.map((param) => `${param.name}:${param.type}`).join(', ')}) -> ${fn.returnType}`,
    );
    for (const slot of fn.locals) lines.push(`  .local ${slot.name} ${slot.type}`);
    for (const instruction of fn.instructions) {
      lines.push(`  ${instruction.id.padEnd(9)} ${instructionText(instruction)}`);
    }
    lines.push('.end');
  }
  return lines.join('\n');
}
