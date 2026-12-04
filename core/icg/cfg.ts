import type { Span } from '../common/span.ts';
import {
  instructionDefs,
  instructionUses,
  isTerminator,
  type IRFunction,
  type IRProgram,
} from './tac.ts';

export type CfgEdgeKind = 'fallthrough' | 'jump' | 'true' | 'false' | 'exception';

export interface CfgEdge {
  from: string;
  to: string;
  kind: CfgEdgeKind;
}

export interface CfgBlock {
  id: string;
  functionId: string;
  start: number;
  end: number;
  label: string | null;
  leaderReason: string;
  instructionIds: string[];
  terminator: string | null;
  handlerDepth: number;
  successors: string[];
  predecessors: string[];
  unreachable: boolean;
}

export interface CfgError {
  code: string;
  message: string;
  span?: Span;
}

export interface FunctionCfg {
  functionId: string;
  functionName: string;
  blocks: CfgBlock[];
  edges: CfgEdge[];
  entry: string | null;
  labels: Record<string, string>;
  unreachable: string[];
}

export interface CfgResult {
  status: 'ok' | 'error';
  functions: FunctionCfg[];
  errors: CfgError[];
}

interface RawFunctionCfg {
  function: IRFunction;
  blocks: CfgBlock[];
  edges: CfgEdge[];
  entry: string | null;
  labels: Record<string, string>;
  errors: CfgError[];
}

export function buildCfg(program: IRProgram): CfgResult {
  const raw = program.functions.map((fn) => buildFunctionCfg(fn));
  const functions: FunctionCfg[] = raw.map((entry) => ({
    functionId: entry.function.id,
    functionName: entry.function.name,
    blocks: entry.blocks,
    edges: entry.edges,
    entry: entry.entry,
    labels: entry.labels,
    unreachable: entry.blocks.filter((block) => block.unreachable).map((block) => block.id),
  }));
  const errors = raw.flatMap((entry) => entry.errors);
  return { status: errors.length > 0 ? 'error' : 'ok', functions, errors };
}

function buildFunctionCfg(fn: IRFunction): RawFunctionCfg {
  const instructions = fn.instructions;
  const errors: CfgError[] = [];
  const labelToIndex = new Map<string, number>();
  instructions.forEach((instruction, index) => {
    if (instruction.op === 'LABEL') {
      if (labelToIndex.has(instruction.label)) {
        errors.push({ code: 'ICG002', message: `Duplicate label ${instruction.label}`, span: instruction.span });
      }
      labelToIndex.set(instruction.label, index);
    }
  });

  const leaders = new Set<number>();
  if (instructions.length > 0) leaders.add(0);
  for (const [label, index] of labelToIndex) {
    leaders.add(index);
    void label;
  }
  instructions.forEach((instruction, index) => {
    if (isTerminator(instruction)) {
      if (index + 1 < instructions.length) leaders.add(index + 1);
    }
    if ('target' in instruction && instruction.target !== '?') {
      const target = labelToIndex.get(instruction.target);
      if (target === undefined) {
        errors.push({
          code: 'ICG002',
          message: `Unresolved label ${instruction.target} in ${instruction.id}`,
          span: instruction.span,
        });
      } else {
        leaders.add(target);
      }
    }
  });

  const sortedLeaders = [...leaders].sort((a, b) => a - b);
  const indexToBlock = new Map<number, CfgBlock>();
  const blocks: CfgBlock[] = [];
  sortedLeaders.forEach((start, blockIndex) => {
    const next = sortedLeaders[blockIndex + 1] ?? instructions.length;
    const end = next - 1;
    const first = instructions[start];
    const id = `B${blockIndex}`;
    const label = first?.op === 'LABEL' ? first.label : null;
    const block: CfgBlock = {
      id,
      functionId: fn.id,
      start,
      end,
      label,
      leaderReason:
        start === 0
          ? 'function entry'
          : first?.op === 'LABEL'
            ? `label ${first.label}`
            : 'instruction after a branch/terminator',
      instructionIds: instructions.slice(start, end + 1).map((instruction) => instruction.id),
      terminator: instructions[end]?.op ?? null,
      handlerDepth: 0,
      successors: [],
      predecessors: [],
      unreachable: false,
    };
    indexToBlock.set(start, block);
    blocks.push(block);
  });

  const blockAt = (index: number): CfgBlock | null => {
    for (const block of blocks) {
      if (index >= block.start && index <= block.end) return block;
    }
    return null;
  };

  const edges: CfgEdge[] = [];
  const addEdge = (from: CfgBlock, to: CfgBlock, kind: CfgEdgeKind) => {
    if (!edges.some((edge) => edge.from === from.id && edge.to === to.id && edge.kind === kind)) {
      edges.push({ from: from.id, to: to.id, kind });
    }
  };

  // Build normal edges first. Exceptional edges are added after the handler-stack
  // dataflow below, because a POP on one branch must not hide a handler that is
  // still active on another path.
  for (const block of blocks) {
    const lastIndex = block.end;
    const last = instructions[lastIndex];
    if (!last) continue;
    const fallthrough = blockAt(lastIndex + 1);

    if (last.op === 'JMP') {
      const targetIndex = labelToIndex.get(last.target);
      const target = targetIndex === undefined ? null : blockAt(targetIndex);
      if (target) addEdge(block, target, 'jump');
    } else if (last.op === 'BR_TRUE' || last.op === 'BR_FALSE') {
      const targetIndex = labelToIndex.get(last.target);
      const target = targetIndex === undefined ? null : blockAt(targetIndex);
      if (target) addEdge(block, target, last.op === 'BR_TRUE' ? 'true' : 'false');
      if (fallthrough) addEdge(block, fallthrough, 'fallthrough');
    } else if (last.op !== 'RET' && last.op !== 'THROW') {
      if (fallthrough) addEdge(block, fallthrough, 'fallthrough');
    }
  }

  const reported = new Set<string>();
  const reportOnce = (code: string, message: string, span?: Span) => {
    const key = `${code}:${message}`;
    if (reported.has(key)) return;
    reported.add(key);
    errors.push(span ? { code, message, span } : { code, message });
  };

  const sameStack = (a: string[], b: string[]) =>
    a.length === b.length && a.every((value, index) => value === b[index]);

  const entryHandlers = new Map<string, string[]>();
  const handlerEntryStacks = new Map<string, string[]>();
  const setBlockHandlers = (block: CfgBlock, stack: string[], reason: string): boolean => {
    const existing = entryHandlers.get(block.id);
    if (existing) {
      if (!sameStack(existing, stack)) {
        reportOnce(
          'ICG004',
          `Handler stack mismatch at ${block.id} (${reason}): [${existing.join(', ')}] vs [${stack.join(', ')}]`,
        );
      }
      return false;
    }
    entryHandlers.set(block.id, [...stack]);
    return true;
  };

  const entryBlockForHandlers = entry0(blocks);
  if (entryBlockForHandlers) setBlockHandlers(entryBlockForHandlers, [], 'entry');

  let handlerChanged = true;
  while (handlerChanged) {
    handlerChanged = false;
    for (const block of blocks) {
      const base = entryHandlers.get(block.id);
      if (!base) continue;
      block.handlerDepth = base.length;
      const stack = [...base];
      for (let index = block.start; index <= block.end; index += 1) {
        const instruction = instructions[index];
        if (!instruction) continue;
        if (instruction.op === 'PUSH_HANDLER') {
          handlerEntryStacks.set(instruction.target, [...stack]);
          stack.push(instruction.target);
        } else if (instruction.op === 'POP_HANDLER') {
          if (stack.length === 0) {
            reportOnce('ICG004', `POP_HANDLER underflow in ${block.id}`, instruction.span);
          } else {
            stack.pop();
          }
        }
        if (instruction.op === 'CALL' || instruction.op === 'THROW') {
          const active = stack[stack.length - 1];
          if (!active) continue;
          const targetIndex = labelToIndex.get(active);
          if (targetIndex === undefined) {
            reportOnce('ICG002', `Missing handler label ${active}`, instruction.span);
            continue;
          }
          const target = blockAt(targetIndex);
          if (!target) continue;
          addEdge(block, target, 'exception');
          const expected = handlerEntryStacks.get(active) ?? stack.slice(0, -1);
          if (setBlockHandlers(target, expected, `exception ${block.id}->${target.id}`)) {
            handlerChanged = true;
          }
        }
      }

      for (const edge of edges) {
        if (edge.from !== block.id || edge.kind === 'exception') continue;
        const target = blocks.find((candidate) => candidate.id === edge.to);
        if (!target) continue;
        if (setBlockHandlers(target, stack, `normal ${block.id}->${edge.to}`)) {
          handlerChanged = true;
        }
      }
    }
  }

  for (const block of blocks) {
    block.successors = [...new Set(edges.filter((edge) => edge.from === block.id).map((edge) => edge.to))];
    block.predecessors = [...new Set(edges.filter((edge) => edge.to === block.id).map((edge) => edge.from))];
  }

  for (const block of blocks) {
    if (!entryHandlers.has(block.id)) continue;
    for (let index = block.start; index <= block.end; index += 1) {
      const instruction = instructions[index];
      if (!instruction || instruction.op !== 'PUSH_HANDLER') continue;
      const targetIndex = labelToIndex.get(instruction.target);
      if (targetIndex === undefined) continue;
      const targetBlock = blockAt(targetIndex);
      const expected = handlerEntryStacks.get(instruction.target)?.length ?? 0;
      if (targetBlock && targetBlock.handlerDepth !== expected) {
        reportOnce(
          'ICG004',
          `Handler ${instruction.target} entered at depth ${targetBlock.handlerDepth}, expected ${expected}`,
          instruction.span,
        );
      }
    }
  }

  // Must-definition dataflow over normal (non-exceptional) edges.
  const allTemps = new Set<string>();
  for (const instruction of instructions) {
    for (const def of instructionDefs(instruction)) allTemps.add(def);
  }
  const defs = new Map<string, Set<string>>();
  const uses = new Map<string, Set<string>>();
  for (const block of blocks) {
    const blockDefs = new Set<string>();
    const blockUses = new Set<string>();
    for (const instruction of instructions.slice(block.start, block.end + 1)) {
      for (const use of instructionUses(instruction)) {
        if (!blockDefs.has(use)) blockUses.add(use);
      }
      for (const def of instructionDefs(instruction)) blockDefs.add(def);
    }
    defs.set(block.id, blockDefs);
    uses.set(block.id, blockUses);
  }
  const normalPredecessors = new Map<string, string[]>();
  for (const block of blocks) normalPredecessors.set(block.id, []);
  for (const edge of edges) {
    if (edge.kind === 'exception') continue;
    normalPredecessors.get(edge.to)?.push(edge.from);
  }
  const entryBlock = blocks[0]?.id ?? null;
  const inSets = new Map<string, Set<string>>();
  const outSets = new Map<string, Set<string>>();
  for (const block of blocks) {
    inSets.set(block.id, block.id === entryBlock ? new Set() : new Set(allTemps));
    outSets.set(block.id, new Set(allTemps));
  }
  let changed = true;
  while (changed) {
    changed = false;
    for (const block of blocks) {
      const predecessors = normalPredecessors.get(block.id) ?? [];
      let nextIn: Set<string>;
      if (block.id === entryBlock || predecessors.length === 0) {
        nextIn = new Set();
      } else {
        nextIn = new Set(allTemps);
        for (const predecessor of predecessors) {
          const out = outSets.get(predecessor) ?? new Set<string>();
          for (const temp of [...nextIn]) if (!out.has(temp)) nextIn.delete(temp);
        }
      }
      const nextOut = new Set(nextIn);
      for (const def of defs.get(block.id) ?? []) nextOut.add(def);
      const previousIn = inSets.get(block.id) as Set<string>;
      const previousOut = outSets.get(block.id) as Set<string>;
      if (!sameSet(previousIn, nextIn) || !sameSet(previousOut, nextOut)) {
        inSets.set(block.id, nextIn);
        outSets.set(block.id, nextOut);
        changed = true;
      }
    }
  }
  for (const block of blocks) {
    const available = new Set(inSets.get(block.id) ?? []);
    for (const instruction of instructions.slice(block.start, block.end + 1)) {
      for (const use of instructionUses(instruction)) {
        if (!available.has(use)) {
          errors.push({
            code: 'ICG003',
            message: `Temp ${use} may be used before definition in ${block.id}`,
            span: instruction.span,
          });
        }
      }
      for (const def of instructionDefs(instruction)) available.add(def);
    }
  }

  const entry = blocks[0]?.id ?? null;
  const reachable = new Set<string>();
  if (entry) {
    const queue = [entry];
    while (queue.length > 0) {
      const id = queue.shift() as string;
      if (reachable.has(id)) continue;
      reachable.add(id);
      const block = blocks.find((candidate) => candidate.id === id);
      for (const successor of block?.successors ?? []) {
        if (!reachable.has(successor)) queue.push(successor);
      }
    }
  }
  for (const block of blocks) block.unreachable = !reachable.has(block.id);

  const labels: Record<string, string> = {};
  for (const [label, index] of labelToIndex) {
    const block = blockAt(index);
    if (block) labels[label] = block.id;
  }

  return { function: fn, blocks, edges, entry, labels, errors };
}

function entry0(blocks: readonly CfgBlock[]): CfgBlock | undefined {
  return blocks[0];
}

function sameSet(left: Set<string>, right: Set<string>): boolean {
  if (left.size !== right.size) return false;
  for (const value of left) if (!right.has(value)) return false;
  return true;
}
