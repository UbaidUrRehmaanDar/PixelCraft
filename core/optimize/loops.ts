import { buildCfg, type CfgBlock, type CfgEdge, type CfgResult, type FunctionCfg } from '../icg/cfg.ts';
import {
  instructionDefs,
  type IRFunction,
  type IRProgram,
  type Operand,
  type TacInstruction,
} from '../icg/tac.ts';
import type { ChangeRecord } from './model.ts';
import { cloneProgram } from './passes.ts';

export interface LoopCandidate {
  functionId: string;
  functionName: string;
  headerId: string;
  headerLabel: string | null;
  headerStart: number;
  start: number;
  end: number;
  blockIds: string[];
  backEdgeFrom: string[];
  contiguous: boolean;
  preheaderEligible: boolean;
  preheaderReason: string;
  invariantCandidates: number;
  unrollEligible: boolean;
  unrollReasons: string[];
  hasHandlerOrCall: boolean;
  bodyInstructionIds: string[];
}

export interface LoopReport {
  loops: LoopCandidate[];
  reasons: string[];
}

export interface LoopPassOutcome {
  program: IRProgram;
  changes: ChangeRecord[];
  reason: string;
}

interface RawLoop {
  functionCfg: FunctionCfg;
  fn: IRFunction;
  header: CfgBlock;
  backEdgeFrom: string[];
  blockIds: Set<string>;
  edges: CfgEdge[];
}

function dominators(fnCfg: FunctionCfg): Map<string, Set<string>> {
  const blocks = fnCfg.blocks;
  const entry = blocks[0]?.id;
  const dom = new Map<string, Set<string>>();
  if (!entry) return dom;
  const all = new Set(blocks.map((block) => block.id));
  for (const block of blocks) dom.set(block.id, block.id === entry ? new Set([entry]) : new Set(all));
  const normalPreds = new Map<string, string[]>();
  for (const block of blocks) normalPreds.set(block.id, []);
  for (const edge of fnCfg.edges) {
    if (edge.kind === 'exception') continue;
    normalPreds.get(edge.to)?.push(edge.from);
  }
  let changed = true;
  while (changed) {
    changed = false;
    for (const block of blocks.slice(1)) {
      const preds = normalPreds.get(block.id) ?? [];
      let next: Set<string> | null = null;
      for (const pred of preds) {
        const predSet = dom.get(pred);
        if (!predSet) continue;
        if (!next) next = new Set(predSet);
        else for (const value of [...next]) if (!predSet.has(value)) next.delete(value);
      }
      if (!next) next = new Set();
      next.add(block.id);
      const current = dom.get(block.id) as Set<string>;
      if (!sameSet(current, next)) {
        dom.set(block.id, next);
        changed = true;
      }
    }
  }
  return dom;
}

function normalPreds(fnCfg: FunctionCfg): Map<string, string[]> {
  const map = new Map<string, string[]>();
  for (const block of fnCfg.blocks) map.set(block.id, []);
  for (const edge of fnCfg.edges) {
    if (edge.kind === 'exception') continue;
    map.get(edge.to)?.push(edge.from);
  }
  return map;
}

function naturalLoop(header: string, source: string, preds: Map<string, string[]>): Set<string> {
  const nodes = new Set<string>([header, source]);
  const stack = [source];
  while (stack.length > 0) {
    const node = stack.pop() as string;
    for (const pred of preds.get(node) ?? []) {
      if (nodes.has(pred)) continue;
      nodes.add(pred);
      stack.push(pred);
    }
  }
  return nodes;
}

function rawLoops(cfg: CfgResult, functions: IRFunction[]): RawLoop[] {
  const loops: RawLoop[] = [];
  for (const functionCfg of cfg.functions) {
    const fn = functions.find((candidate) => candidate.id === functionCfg.functionId);
    if (!fn) continue;
    const dom = dominators(functionCfg);
    const preds = normalPreds(functionCfg);
    const seen = new Set<string>();
    for (const edge of functionCfg.edges) {
      if (edge.kind === 'exception') continue;
      const source = functionCfg.blocks.find((block) => block.id === edge.from);
      const target = functionCfg.blocks.find((block) => block.id === edge.to);
      if (!source || !target) continue;
      if (!dom.get(source.id)?.has(target.id)) continue;
      const nodes = naturalLoop(target.id, source.id, preds);
      const key = `${target.id}:${[...nodes].sort().join(',')}`;
      if (seen.has(key)) continue;
      seen.add(key);
      loops.push({
        functionCfg,
        fn,
        header: target,
        backEdgeFrom: [source.id],
        blockIds: nodes,
        edges: functionCfg.edges,
      });
    }
  }
  return loops;
}

export function analyzeLoops(program: IRProgram): LoopReport {
  const cfg = buildCfg(program);
  const loops = rawLoops(cfg, program.functions);
  const candidates = loops.map((loop) => describeLoop(loop));
  const reasons: string[] = [];
  if (cfg.status === 'error') reasons.push('CFG verification failed; loop analysis is not trustworthy.');
  if (loops.length === 0) reasons.push('No back edge was found in any function.');
  return { loops: candidates, reasons };
}

function describeLoop(loop: RawLoop): LoopCandidate {
  const blocks = loop.functionCfg.blocks.filter((block) => loop.blockIds.has(block.id));
  const starts = blocks.map((block) => block.start);
  const ends = blocks.map((block) => block.end);
  const start = Math.min(...starts);
  const end = Math.max(...ends);
  const insideIndices = new Set<number>();
  for (const block of blocks) {
    for (let index = block.start; index <= block.end; index += 1) insideIndices.add(index);
  }
  const contiguous = insideIndices.size === end - start + 1;
  const externalPreds = loop.edges.filter(
    (edge) => edge.to === loop.header.id && edge.kind !== 'exception' && !loop.blockIds.has(edge.from),
  );
  const predecessor = externalPreds.length === 1
    ? loop.functionCfg.blocks.find((block) => block.id === externalPreds[0]?.from)
    : undefined;
  const preheaderEligible =
    contiguous &&
    loop.header.start > 0 &&
    externalPreds.length === 1 &&
    externalPreds[0]?.kind === 'fallthrough' &&
    Boolean(predecessor) &&
    predecessor?.end === loop.header.start - 1;
  const preheaderReason = preheaderEligible
    ? 'One fallthrough predecessor; hoisted code can be inserted before the header label.'
    : externalPreds.length > 1
      ? 'The header has multiple external predecessors, so a single preheader does not dominate every entry.'
      : externalPreds.length === 0
        ? 'The header is the function entry and has no separate preheader.'
        : 'The only external predecessor branches to the header instead of falling through, so code before the header would be skipped.';

  const bodyInstructions = loop.fn.instructions.slice(start, end + 1);
  const hasHandlerOrCall = bodyInstructions.some(
    (instruction) =>
      instruction.op === 'CALL' ||
      instruction.op === 'THROW' ||
      instruction.op === 'PUSH_HANDLER' ||
      instruction.op === 'POP_HANDLER' ||
      instruction.op === 'GET_EXCEPTION',
  );
  const unrollReasons: string[] = [];
  if (!contiguous) unrollReasons.push('Loop blocks are not contiguous in the instruction stream.');
  if (loop.backEdgeFrom.length !== 1) unrollReasons.push('Loop has more than one back edge.');
  if (!loop.header.label) unrollReasons.push('Header has no label to branch back to.');
  if (hasHandlerOrCall) unrollReasons.push('Region contains a call, throw or handler boundary.');
  const last = loop.fn.instructions[end];
  if (!last || last.op !== 'JMP' || last.target !== loop.header.label) {
    unrollReasons.push('Region does not end with an unconditional jump back to the header label.');
  }

  const defBlock = new Map<string, string>();
  for (const block of loop.functionCfg.blocks) {
    for (let index = block.start; index <= block.end; index += 1) {
      const instruction = loop.fn.instructions[index];
      if (!instruction) continue;
      for (const definition of instructionDefs(instruction)) defBlock.set(definition, block.id);
    }
  }
  const dom = dominators(loop.functionCfg);
  const invariantCandidates = invariantTemps(loop, dom).size;

  return {
    functionId: loop.functionCfg.functionId,
    functionName: loop.functionCfg.functionName,
    headerId: loop.header.id,
    headerLabel: loop.header.label,
    headerStart: loop.header.start,
    start,
    end,
    blockIds: [...loop.blockIds].sort(),
    backEdgeFrom: loop.backEdgeFrom,
    contiguous,
    preheaderEligible,
    preheaderReason,
    invariantCandidates,
    unrollEligible: unrollReasons.length === 0,
    unrollReasons,
    hasHandlerOrCall,
    bodyInstructionIds: bodyInstructions.map((instruction) => instruction.id),
  };
}

function invariantTemps(loop: RawLoop, dom: Map<string, Set<string>>): Set<string> {
  const defBlock = new Map<string, string>();
  for (const block of loop.functionCfg.blocks) {
    for (let index = block.start; index <= block.end; index += 1) {
      const instruction = loop.fn.instructions[index];
      if (!instruction) continue;
      for (const definition of instructionDefs(instruction)) defBlock.set(definition, block.id);
    }
  }
  const invariant = new Set<string>();
  const writtenSlots = new Set<string>();
  let hasCall = false;
  for (const block of loop.functionCfg.blocks) {
    if (!loop.blockIds.has(block.id)) continue;
    for (let index = block.start; index <= block.end; index += 1) {
      const instruction = loop.fn.instructions[index];
      if (!instruction) continue;
      if (instruction.op === 'STORE_SLOT') writtenSlots.add(instruction.slot.id);
      if (instruction.op === 'CALL') hasCall = true;
    }
  }
  for (const block of loop.functionCfg.blocks) {
    if (!loop.blockIds.has(block.id)) continue;
    for (let index = block.start; index <= block.end; index += 1) {
      const instruction = loop.fn.instructions[index];
      if (!instruction) continue;
      if (instruction.op === 'CONST') {
        invariant.add(instruction.dst.id);
        continue;
      }
      if (
        instruction.op === 'LOAD_SLOT' &&
        !writtenSlots.has(instruction.slot.id) &&
        !hasCall
      ) {
        invariant.add(instruction.dst.id);
        continue;
      }
      if (instruction.op !== 'BIN' && instruction.op !== 'UN') continue;
      const operands =
        instruction.op === 'BIN' ? [instruction.left, instruction.right] : [instruction.operand];
      const eligible = operands.every((operand) => {
        if (operand.kind === 'imm') return true;
        if (operand.kind === 'slot') return false;
        if (invariant.has(operand.id)) return true;
        const owner = defBlock.get(operand.id);
        if (!owner || loop.blockIds.has(owner)) return false;
        return dom.get(loop.header.id)?.has(owner) ?? false;
      });
      if (eligible) invariant.add(instruction.dst.id);
    }
  }
  return invariant;
}

export function loopInvariantMotion(program: IRProgram, maxPasses = 4): LoopPassOutcome {
  const next = cloneProgram(program);
  const allChanges: ChangeRecord[] = [];
  for (let pass = 0; pass < maxPasses; pass += 1) {
    const cfg = buildCfg(next);
    const loops = rawLoops(cfg, next.functions);
    let applied = false;
    for (const loop of loops) {
      const candidate = describeLoop(loop);
      if (!candidate.preheaderEligible) continue;
      const dom = dominators(loop.functionCfg);
      const invariant = invariantTemps(loop, dom);
      const selected: TacInstruction[] = [];
      for (let index = candidate.start; index <= candidate.end; index += 1) {
        const instruction = loop.fn.instructions[index];
        if (!instruction) continue;
        if (
          instruction.op !== 'BIN' &&
          instruction.op !== 'UN' &&
          instruction.op !== 'LOAD_SLOT' &&
          instruction.op !== 'CONST'
        ) {
          continue;
        }
        if (!invariant.has(instruction.dst.id)) continue;
        if (instruction.op === 'LOAD_SLOT' || instruction.op === 'CONST') {
          selected.push(instruction);
          continue;
        }
        const operands =
          instruction.op === 'BIN' ? [instruction.left, instruction.right] : [instruction.operand];
        const allHoisted = operands.every(
          (operand) =>
            operand.kind === 'imm' ||
            (operand.kind === 'temp' && invariant.has(operand.id)),
        );
        if (allHoisted) selected.push(instruction);
      }
      if (selected.length === 0) continue;
      const header = loop.header;
      const headerInstruction = loop.fn.instructions[header.start];
      if (!headerInstruction) continue;
      const selectedIds = new Set(selected.map((instruction) => instruction.id));
      const remaining = loop.fn.instructions.filter((instruction) => !selectedIds.has(instruction.id));
      const headerIndex = remaining.findIndex((instruction) => instruction.id === headerInstruction.id);
      if (headerIndex < 0) continue;
      remaining.splice(headerIndex, 0, ...selected);
      loop.fn.instructions = remaining;
      allChanges.push({
        id: `hoist:${loop.fn.id}:${selected.map((instruction) => instruction.id).join('+')}`,
        pass: 'loop-invariant',
        beforeIds: selected.map((instruction) => instruction.id),
        afterIds: selected.map((instruction) => instruction.id),
        reason: `Hoisted invariant ${selected.map((instruction) => instruction.id).join(', ')} before ${candidate.headerLabel ?? header.id}.`,
        preconditions: [
          'single fallthrough preheader',
          'operands are literals or definitions dominating the header',
          'pure operation with no visible effect',
        ],
        sourceSpans: selected.flatMap((instruction) => instruction.span),
      });
      applied = true;
      break;
    }
    if (!applied) break;
  }
  return {
    program: next,
    changes: allChanges,
    reason:
      allChanges.length === 0
        ? 'No loop had a hoistable pure operation with a safe preheader.'
        : `Hoisted ${allChanges.length} group(s) of loop-invariant operations.`,
  };
}

function remapInstruction(
  instruction: TacInstruction,
  suffix: string,
  labels: Map<string, string>,
  temps: Map<string, string>,
): TacInstruction {
  const remapOperand = (operand: Operand): Operand => {
    if (operand.kind === 'temp') {
      return { ...operand, id: temps.get(operand.id) ?? operand.id };
    }
    return operand;
  };
  const clone = structuredClone(instruction);
  clone.id = `${instruction.id}__u${suffix}`;
  if ('dst' in clone && clone.dst) {
    clone.dst = { ...clone.dst, id: temps.get(clone.dst.id) ?? clone.dst.id };
  }
  switch (clone.op) {
    case 'MOVE':
    case 'STORE_SLOT':
      clone.src = remapOperand(clone.src);
      break;
    case 'BIN':
      clone.left = remapOperand(clone.left);
      clone.right = remapOperand(clone.right);
      break;
    case 'UN':
      clone.operand = remapOperand(clone.operand);
      break;
    case 'BR_TRUE':
    case 'BR_FALSE':
      clone.cond = remapOperand(clone.cond);
      clone.target = labels.get(clone.target) ?? clone.target;
      break;
    case 'JMP':
      clone.target = labels.get(clone.target) ?? clone.target;
      break;
    case 'CALL':
    case 'HOST':
      clone.args = clone.args.map(remapOperand);
      break;
    case 'RET':
      if (clone.value) clone.value = remapOperand(clone.value);
      break;
    case 'THROW':
      clone.value = remapOperand(clone.value);
      break;
    case 'LABEL':
      clone.label = labels.get(clone.label) ?? clone.label;
      break;
    default:
      break;
  }
  return clone;
}

/** Duplicate the whole canonical loop region K times; each copy re-tests the condition. */
export function unrollLoop(program: IRProgram, factor = 2): LoopPassOutcome {
  const next = cloneProgram(program);
  const cfg = buildCfg(next);
  const loops = rawLoops(cfg, next.functions);
  const candidate = loops
    .map((loop) => ({ loop, info: describeLoop(loop) }))
    .find((entry) => entry.info.unrollEligible);
  if (!candidate) {
    return {
      program: next,
      changes: [],
      reason: 'No loop passed the unrolling preconditions.',
    };
  }
  const { loop, info } = candidate;
  const region = loop.fn.instructions.slice(info.start, info.end + 1);
  const labels = new Map<string, string>();
  const temps = new Map<string, string>();
  for (const instruction of region) {
    if (instruction.op === 'LABEL') labels.set(instruction.label, instruction.label);
    for (const definition of instructionDefs(instruction)) temps.set(definition, definition);
  }
  const clones: TacInstruction[] = [];
  const cloneHeaders: string[] = [];
  for (let copy = 1; copy < factor; copy += 1) {
    const suffix = String(copy);
    const labelMap = new Map<string, string>();
    const tempMap = new Map<string, string>();
    for (const label of labels.keys()) labelMap.set(label, `${label}__u${suffix}`);
    for (const temp of temps.keys()) tempMap.set(temp, `${temp}__u${suffix}`);
    cloneHeaders.push(labelMap.get(info.headerLabel ?? '') ?? `${info.headerLabel ?? 'L'}__u${suffix}`);
    for (const instruction of region) {
      clones.push(remapInstruction(instruction, suffix, labelMap, tempMap));
    }
  }

  // The original region's backedges go to the first clone; each clone advances
  // to the next clone, and the last clone returns to the original header.
  const retarget = (instructions: TacInstruction[], fromHeader: string, toHeader: string) => {
    for (const instruction of instructions) {
      if ((instruction.op === 'JMP' || instruction.op === 'BR_TRUE' || instruction.op === 'BR_FALSE') && instruction.target === fromHeader) {
        instruction.target = toHeader;
      }
    }
  };
  const originalRegion = loop.fn.instructions.slice(info.start, info.end + 1);
  retarget(originalRegion, info.headerLabel ?? '', cloneHeaders[0] ?? (info.headerLabel ?? ''));
  for (let copy = 0; copy < cloneHeaders.length; copy += 1) {
    const cloneRegion = clones.slice(copy * region.length, (copy + 1) * region.length);
    const from = cloneHeaders[copy] as string;
    const to = cloneHeaders[copy + 1] ?? (info.headerLabel ?? from);
    retarget(cloneRegion, from, to);
  }

  const insertion = info.end + 1;
  loop.fn.instructions.splice(insertion, 0, ...clones);
  const ids = [...region, ...clones].map((instruction) => instruction.id);
  return {
    program: next,
    reason: `Unrolled ${info.headerLabel ?? info.headerId} by factor ${factor}.`,
    changes: [
      {
        id: `unroll:${loop.fn.id}:${info.headerId}`,
        pass: 'loop-unroll',
        beforeIds: region.map((instruction) => instruction.id),
        afterIds: ids,
        reason: `Unrolled ${info.headerLabel ?? info.headerId} by factor ${factor}: ${factor} condition-tested copies per original back edge.`,
        preconditions: [
          'canonical contiguous loop with one back edge',
          'no call, throw or handler in the region',
          'region ends with an unconditional jump to the header',
          'all internal exits are cloned with the region',
        ],
        sourceSpans: region.flatMap((instruction) => instruction.span),
      },
    ],
  };
}

export interface JammingAnalysis {
  status: 'eligible' | 'rejected';
  reason: string;
  pairs: Array<{ first: string; second: string; reason: string }>;
}

/** Report adjacent loop pairs; jamming is not applied without a full independence proof. */
export function analyzeJamming(program: IRProgram): JammingAnalysis {
  const report = analyzeLoops(program);
  const pairs: Array<{ first: string; second: string; reason: string }> = [];
  const byFunction = new Map<string, LoopCandidate[]>();
  for (const loop of report.loops) {
    const list = byFunction.get(loop.functionId) ?? [];
    list.push(loop);
    byFunction.set(loop.functionId, list);
  }
  for (const loops of byFunction.values()) {
    loops.sort((a, b) => a.start - b.start);
    for (let index = 0; index + 1 < loops.length; index += 1) {
      const first = loops[index] as LoopCandidate;
      const second = loops[index + 1] as LoopCandidate;
      if (first.end + 1 !== second.start) continue;
      pairs.push({
        first: `${first.functionName}:${first.headerLabel ?? first.headerId}`,
        second: `${second.functionName}:${second.headerLabel ?? second.headerId}`,
        reason:
          first.unrollEligible && second.unrollEligible
            ? 'Loops are adjacent and structurally simple, but jamming still requires identical induction/test/update and proof that neither body writes the other\'s state.'
            : 'Loops are adjacent but one body contains calls, handlers or extra exits, so fusing would change ordered effects.',
      });
    }
  }
  return {
    status: 'rejected',
    reason:
      pairs.length === 0
        ? 'No pair of adjacent loops was found in the current program.'
        : 'Jamming was not applied: no pair satisfied identical induction/test/update plus a complete independence proof.',
    pairs,
  };
}

export interface IdiomCandidate {
  id: string;
  functionName: string;
  pattern: string;
  targetResponsibility: string;
  status: 'ready' | 'rejected';
  reason: string;
}

/**
 * TAC patterns that a target instruction selector can turn into idioms at G9.
 * This is a real classification of the current IR, not an executed rewrite.
 */
export function classifyMachineIdioms(program: IRProgram): IdiomCandidate[] {
  const result: IdiomCandidate[] = [];
  for (const fn of program.functions) {
    const constTemps = new Map<string, number | string | boolean>();
    for (const instruction of fn.instructions) {
      if (instruction.op === 'CONST') {
        constTemps.set(instruction.dst.id, instruction.src.value);
      }
      if (instruction.op === 'CONST' && typeof instruction.src.value === 'number') {
        result.push({
          id: instruction.id,
          functionName: fn.name,
          pattern: `${instruction.dst.id} = const ${instruction.src.value}`,
          targetResponsibility: 'load-immediate instruction selection',
          status: 'ready',
          reason: 'Integer/float immediate is finite and safe for the declared type.',
        });
      }
      if (instruction.op === 'MOVE' && instruction.src.kind === 'temp' && instruction.src.id === instruction.dst.id) {
        result.push({
          id: instruction.id,
          functionName: fn.name,
          pattern: `${instruction.dst.id} = ${instruction.src.id}`,
          targetResponsibility: 'register move elimination',
          status: 'rejected',
          reason: 'A self-move is already removed by the IR peephole pass.',
        });
      }
      const rightConstant =
        instruction.op === 'BIN'
          ? instruction.right.kind === 'imm'
            ? instruction.right.value
            : instruction.right.kind === 'temp'
              ? constTemps.get(instruction.right.id)
              : undefined
          : undefined;
      if (instruction.op === 'BIN' && instruction.operator === '*' && rightConstant === 2) {
        result.push({
          id: instruction.id,
          functionName: fn.name,
          pattern: `${instruction.dst.id} = ${instruction.left.kind === 'temp' ? instruction.left.id : '?'} * 2`,
          targetResponsibility: 'strength reduction to shift in the target selector',
          status: 'rejected',
          reason: 'No shift instruction exists in TAC; a target-side rewrite needs the PCASM integer bounds proof at G9.',
        });
      }
    }
  }
  return result;
}

function sameSet(a: Set<string>, b: Set<string>): boolean {
  if (a.size !== b.size) return false;
  for (const value of a) if (!b.has(value)) return false;
  return true;
}
