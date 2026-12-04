import { buildCfg } from '../icg/cfg.ts';
import {
  immOperand,
  instructionDefs,
  instructionUses,
  type BinInstr,
  type IRProgram,
  type ImmOperand,
  type Operand,
  type TacInstruction,
  type UnInstr,
} from '../icg/tac.ts';
import type { SemanticType } from '../semantic/types.ts';
import type { ChangeRecord, PassId } from './model.ts';

export interface PassOutcome {
  program: IRProgram;
  changes: ChangeRecord[];
  reason: string;
}

export function cloneProgram(program: IRProgram): IRProgram {
  return structuredClone(program);
}

function countTemps(program: IRProgram): number {
  const ids = new Set<string>();
  for (const fn of program.functions) {
    for (const instruction of fn.instructions) {
      for (const id of instructionDefs(instruction)) ids.add(`${fn.id}:${id}`);
    }
  }
  return ids.size;
}

export function instructionCount(program: IRProgram): number {
  return program.functions.reduce((sum, fn) => sum + fn.instructions.length, 0);
}

export function tempCount(program: IRProgram): number {
  return countTemps(program);
}

export function blockCount(program: IRProgram): number {
  const cfg = buildCfg(program);
  return cfg.functions.reduce((sum, fn) => sum + fn.blocks.length, 0);
}

function change(
  pass: PassId,
  id: string,
  beforeIds: string[],
  afterIds: string[],
  reason: string,
  preconditions: string[],
  instructions: TacInstruction[],
): ChangeRecord {
  return {
    id,
    pass,
    beforeIds,
    afterIds,
    reason,
    preconditions,
    sourceSpans: instructions.flatMap((instruction) => instruction.span),
  };
}

function valueText(value: number | string | boolean): string {
  if (typeof value === 'string') return JSON.stringify(value);
  if (typeof value === 'boolean') return String(value);
  if (Object.is(value, -0)) return '-0';
  if (Number.isNaN(value)) return 'NaN';
  if (!Number.isFinite(value)) return value > 0 ? 'Infinity' : '-Infinity';
  return String(value);
}

function operandConstant(operand: Operand, known: Map<string, ImmOperand>): ImmOperand | null {
  if (operand.kind === 'imm') return operand;
  if (operand.kind === 'temp') return known.get(operand.id) ?? null;
  return null;
}

function safeValue(value: number | string | boolean, type: SemanticType): boolean {
  if (typeof value === 'number') {
    if (Number.isNaN(value) || !Number.isFinite(value)) return false;
    if (type === 'int' && !Number.isSafeInteger(value)) return false;
  }
  return true;
}

function evaluateBinary(
  operator: string,
  left: number | string | boolean,
  right: number | string | boolean,
  type: SemanticType,
): number | string | boolean | null {
  switch (operator) {
    case '+':
      if (typeof left === 'string' && typeof right === 'string') return left + right;
      if (typeof left === 'string' || typeof right === 'string') return null;
      return Number(left) + Number(right);
    case '-':
      return Number(left) - Number(right);
    case '*':
      return Number(left) * Number(right);
    case '/':
      return Number(left) / Number(right);
    case '%':
      return Number(left) % Number(right);
    case '==':
      return left === right;
    case '!=':
      return left !== right;
    case '<':
      return Number(left) < Number(right);
    case '<=':
      return Number(left) <= Number(right);
    case '>':
      return Number(left) > Number(right);
    case '>=':
      return Number(left) >= Number(right);
    default:
      void type;
      return null;
  }
}

function evaluateUnary(
  operator: string,
  operand: number | string | boolean,
): number | boolean | null {
  if (operator === '!') return !operand;
  if (operator === '-') return -Number(operand);
  return null;
}

/** Fold literal and block-local literal-temp operations. Never propagates user consts. */
export function constantFolding(program: IRProgram, maxRounds = 6): PassOutcome {
  const next = cloneProgram(program);
  const changes: ChangeRecord[] = [];
  let changed = true;
  let rounds = 0;
  while (changed && rounds < maxRounds) {
    changed = false;
    rounds += 1;
    for (const fn of next.functions) {
      const known = new Map<string, ImmOperand>();
      for (let index = 0; index < fn.instructions.length; index += 1) {
        const instruction = fn.instructions[index];
        if (!instruction) continue;
        if (
          instruction.op === 'LABEL' ||
          instruction.op === 'JMP' ||
          instruction.op === 'BR_TRUE' ||
          instruction.op === 'BR_FALSE' ||
          instruction.op === 'RET' ||
          instruction.op === 'THROW' ||
          instruction.op === 'PUSH_HANDLER' ||
          instruction.op === 'POP_HANDLER'
        ) {
          known.clear();
        }
        if (instruction.op === 'CONST') {
          known.set(instruction.dst.id, instruction.src);
          continue;
        }
        if (instruction.op !== 'BIN' && instruction.op !== 'UN') continue;
        const result =
          instruction.op === 'BIN' ? foldBinary(instruction, known) : foldUnary(instruction, known);
        if (!result) continue;
        const replacement: TacInstruction = {
          op: 'CONST',
          id: instruction.id,
          span: instruction.span,
          originIds: instruction.originIds,
          effect: 'pure',
          dst: instruction.dst,
          src: immOperand(result.value, result.type),
        };
        fn.instructions[index] = replacement;
        known.set(instruction.dst.id, replacement.src);
        changes.push(
          change(
            'constant-folding',
            `fold:${fn.id}:${instruction.id}`,
            [instruction.id],
            [replacement.id],
            `${instructionTextSafe(instruction)} -> ${valueText(result.value)}`,
            ['all operands are literals or block-local literal temps', 'result is finite and safe for its type'],
            [instruction],
          ),
        );
        changed = true;
      }
    }
  }
  return {
    program: next,
    changes,
    reason:
      changes.length === 0
        ? 'No literal or block-local literal-temp operation could be folded safely.'
        : `Folded ${changes.length} operation(s) over ${rounds} round(s).`,
  };
}

function foldBinary(
  instruction: BinInstr,
  known: Map<string, ImmOperand>,
): { value: number | string | boolean; type: SemanticType } | null {
  const left = operandConstant(instruction.left, known);
  const right = operandConstant(instruction.right, known);
  if (!left || !right) return null;
  const value = evaluateBinary(instruction.operator, left.value, right.value, instruction.resultType);
  if (value === null) return null;
  if (!safeValue(value, instruction.resultType)) return null;
  return { value, type: instruction.resultType };
}

function foldUnary(
  instruction: UnInstr,
  known: Map<string, ImmOperand>,
): { value: number | boolean; type: SemanticType } | null {
  const operand = operandConstant(instruction.operand, known);
  if (!operand) return null;
  const value = evaluateUnary(instruction.operator, operand.value);
  if (value === null) return null;
  if (!safeValue(value, instruction.resultType)) return null;
  return { value, type: instruction.resultType };
}

function instructionTextSafe(instruction: TacInstruction): string {
  if (instruction.op === 'BIN') {
    return `${instruction.dst.id} = ${operandLabel(instruction.left)} ${instruction.operator} ${operandLabel(instruction.right)}`;
  }
  if (instruction.op === 'UN') {
    return `${instruction.dst.id} = ${instruction.operator}${operandLabel(instruction.operand)}`;
  }
  return instruction.op;
}

function operandLabel(operand: Operand): string {
  if (operand.kind === 'temp') return operand.id;
  if (operand.kind === 'slot') return operand.slot.name;
  return valueText(operand.value);
}

function operandKey(operand: Operand): string | null {
  if (operand.kind === 'temp') return `t:${operand.id}`;
  if (operand.kind === 'imm') {
    const suffix = typeof operand.value === 'number' && Object.is(operand.value, -0) ? '-0' : String(operand.value);
    return `i:${operand.type}:${suffix}`;
  }
  return null;
}

function invalidateTemp(tempId: string, maps: Array<Map<string, string>>): void {
  for (const map of maps) {
    for (const [key, value] of map) if (value === tempId) map.delete(key);
  }
}

/** Local value numbering inside one basic block; slot loads are invalidated by stores. */
export function commonSubexpressionElimination(program: IRProgram): PassOutcome {
  const next = cloneProgram(program);
  const cfg = buildCfg(next);
  const changes: ChangeRecord[] = [];
  for (const functionCfg of cfg.functions) {
    const fn = next.functions.find((candidate) => candidate.id === functionCfg.functionId);
    if (!fn) continue;
    for (const block of functionCfg.blocks) {
      const expressions = new Map<string, string>();
      const slotLoads = new Map<string, string>();
      for (let index = block.start; index <= block.end; index += 1) {
        const instruction = fn.instructions[index];
        if (!instruction) continue;
        if (instruction.op === 'CALL' || instruction.op === 'PUSH_HANDLER' || instruction.op === 'POP_HANDLER') {
          expressions.clear();
          slotLoads.clear();
        }
        if (instructionDefs(instruction).length > 0) {
          invalidateTemp(instructionDefs(instruction)[0] as string, [expressions, slotLoads]);
        }
        if (instruction.op === 'STORE_SLOT') {
          slotLoads.delete(instruction.slot.id);
          for (const key of [...expressions.keys()]) {
            if (key.includes(`s:${instruction.slot.id}`)) expressions.delete(key);
          }
        }
        if (instruction.op === 'LOAD_SLOT') {
          const existing = slotLoads.get(instruction.slot.id);
          if (existing) {
            const replacement: TacInstruction = {
              op: 'MOVE',
              id: instruction.id,
              span: instruction.span,
              originIds: instruction.originIds,
              effect: 'pure',
              dst: instruction.dst,
              src: { kind: 'temp', id: existing, type: instruction.dst.type },
            };
            fn.instructions[index] = replacement;
            changes.push(
              change(
                'cse',
                `cse:${fn.id}:${instruction.id}`,
                [instruction.id],
                [replacement.id],
                `Reused loaded ${instruction.slot.name} from ${existing} within ${block.id}.`,
                ['no store or call to the slot between the two loads', 'same basic block'],
                [instruction],
              ),
            );
            continue;
          }
          slotLoads.set(instruction.slot.id, instruction.dst.id);
        }
        if (instruction.op === 'BIN' || instruction.op === 'UN') {
          const operands =
            instruction.op === 'BIN'
              ? [operandKey(instruction.left), operandKey(instruction.right)]
              : [operandKey(instruction.operand)];
          if (operands.some((key) => key === null)) continue;
          const key =
            instruction.op === 'BIN'
              ? `bin:${instruction.operator}:${instruction.resultType}:${operands[0]}:${operands[1]}`
              : `un:${instruction.operator}:${instruction.resultType}:${operands[0]}`;
          const existing = expressions.get(key);
          if (existing) {
            const replacement: TacInstruction = {
              op: 'MOVE',
              id: instruction.id,
              span: instruction.span,
              originIds: instruction.originIds,
              effect: 'pure',
              dst: instruction.dst,
              src: { kind: 'temp', id: existing, type: instruction.dst.type },
            };
            fn.instructions[index] = replacement;
            changes.push(
              change(
                'cse',
                `cse:${fn.id}:${instruction.id}`,
                [instruction.id],
                [replacement.id],
                `Reused ${existing} for the same pure ${instruction.op} value within ${block.id}.`,
                ['same basic block', 'pure operation', 'operands and type unchanged'],
                [instruction],
              ),
            );
            continue;
          }
          expressions.set(key, instruction.dst.id);
        }
      }
    }
  }
  return {
    program: next,
    changes,
    reason:
      changes.length === 0
        ? 'No repeated pure expression or slot load was available inside one basic block.'
        : `Reused ${changes.length} value(s) inside basic blocks.`,
  };
}

/** Backward liveness over the CFG; remove pure definitions with no live use. */
export function deadCodeElimination(program: IRProgram): PassOutcome {
  const next = cloneProgram(program);
  const cfg = buildCfg(next);
  const changes: ChangeRecord[] = [];
  for (const functionCfg of cfg.functions) {
    const fn = next.functions.find((candidate) => candidate.id === functionCfg.functionId);
    if (!fn) continue;
    const blocks = functionCfg.blocks;
    const indexById = new Map(blocks.map((block) => [block.id, block]));
    const liveIn = new Map<string, Set<string>>();
    const liveOut = new Map<string, Set<string>>();
    for (const block of blocks) {
      liveIn.set(block.id, new Set());
      liveOut.set(block.id, new Set());
    }
    const successorBlocks = (blockId: string) =>
      functionCfg.edges
        .filter((edge) => edge.from === blockId)
        .map((edge) => indexById.get(edge.to))
        .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));
    let changed = true;
    while (changed) {
      changed = false;
      for (let index = blocks.length - 1; index >= 0; index -= 1) {
        const block = blocks[index];
        if (!block) continue;
        const out = new Set<string>();
        for (const successor of successorBlocks(block.id)) {
          for (const live of liveIn.get(successor.id) ?? []) out.add(live);
        }
        const current = new Set(out);
        for (let cursor = block.end; cursor >= block.start; cursor -= 1) {
          const instruction = fn.instructions[cursor];
          if (!instruction) continue;
          for (const definition of instructionDefs(instruction)) current.delete(definition);
          for (const use of instructionUses(instruction)) current.add(use);
        }
        if (!sameSet(out, liveOut.get(block.id) ?? new Set()) || !sameSet(current, liveIn.get(block.id) ?? new Set())) {
          liveOut.set(block.id, out);
          liveIn.set(block.id, current);
          changed = true;
        }
      }
    }

    const remove = new Set<number>();
    for (const block of blocks) {
      const live = new Set(liveOut.get(block.id) ?? []);
      for (let cursor = block.end; cursor >= block.start; cursor -= 1) {
        const instruction = fn.instructions[cursor];
        if (!instruction) continue;
        const defs = instructionDefs(instruction);
        const removable =
          instruction.effect === 'pure' &&
          defs.length > 0 &&
          defs.every((definition) => !live.has(definition));
        if (removable) {
          remove.add(cursor);
          changes.push(
            change(
              'dead-code',
              `dce:${fn.id}:${instruction.id}`,
              [instruction.id],
              [],
              `${instruction.id} has no live result and is pure.`,
              ['backward liveness proves the result is unused', 'instruction has no effect'],
              [instruction],
            ),
          );
          continue;
        }
        for (const definition of defs) live.delete(definition);
        for (const use of instructionUses(instruction)) live.add(use);
      }
    }
    if (remove.size > 0) {
      fn.instructions = fn.instructions.filter((_instruction, index) => !remove.has(index));
    }
  }
  return {
    program: next,
    changes,
    reason:
      changes.length === 0
        ? 'Every pure definition is live, or only effectful instructions were found.'
        : `Removed ${changes.length} dead pure definition(s).`,
  };
}

/** Local safe rewrites: remove self-moves and jumps to the immediately following label. */
export function peephole(program: IRProgram): PassOutcome {
  const next = cloneProgram(program);
  const changes: ChangeRecord[] = [];
  for (const fn of next.functions) {
    const keep: TacInstruction[] = [];
    for (let index = 0; index < fn.instructions.length; index += 1) {
      const instruction = fn.instructions[index];
      if (!instruction) continue;
      if (
        instruction.op === 'MOVE' &&
        instruction.src.kind === 'temp' &&
        instruction.src.id === instruction.dst.id
      ) {
        changes.push(
          change(
            'peephole',
            `peep:${fn.id}:${instruction.id}`,
            [instruction.id],
            [],
            'Removed a self-move.',
            ['source and destination are the same temp'],
            [instruction],
          ),
        );
        continue;
      }
      if (instruction.op === 'JMP') {
        const following = fn.instructions[index + 1];
        if (following?.op === 'LABEL' && following.label === instruction.target) {
          changes.push(
            change(
              'peephole',
              `peep:${fn.id}:${instruction.id}`,
              [instruction.id],
              [],
              `Removed a jump to the immediately following label ${instruction.target}.`,
              ['target label is the next instruction', 'no handler boundary between them'],
              [instruction],
            ),
          );
          continue;
        }
      }
      keep.push(instruction);
    }
    fn.instructions = keep;
  }
  return {
    program: next,
    changes,
    reason:
      changes.length === 0
        ? 'No self-move or jump-to-next-label pattern was present.'
        : `Applied ${changes.length} local peephole rewrite(s).`,
  };
}

function sameSet(a: Set<string>, b: Set<string>): boolean {
  if (a.size !== b.size) return false;
  for (const value of a) if (!b.has(value)) return false;
  return true;
}
