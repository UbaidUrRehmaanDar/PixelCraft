import type { CfgResult } from '../icg/cfg.ts';
import { instructionDefs, instructionUses, type IRProgram } from '../icg/tac.ts';
import type { FunctionLiveness, LiveBlock, LiveInstruction, LivenessIteration } from './model.ts';

const MAX_LIVENESS_ITERATIONS = 200;
const MAX_TRACE_ROWS = 600;

function sameSet(a: Set<string>, b: Set<string>): boolean {
  if (a.size !== b.size) return false;
  for (const value of a) if (!b.has(value)) return false;
  return true;
}

/**
 * Backward may-liveness over every CFG edge, including exception edges.
 * Values are TAC temporaries; canonical slots/globals are handled by the frame
 * layout and never register-allocated.
 */
export function computeLiveness(program: IRProgram, cfg: CfgResult): FunctionLiveness[] {
  const results: FunctionLiveness[] = [];
  for (const functionCfg of cfg.functions) {
    const fn = program.functions.find((candidate) => candidate.id === functionCfg.functionId);
    if (!fn) continue;
    const blocks: LiveBlock[] = functionCfg.blocks.map((block) => {
      const use = new Set<string>();
      const def = new Set<string>();
      for (let index = block.start; index <= block.end; index += 1) {
        const instruction = fn.instructions[index];
        if (!instruction) continue;
        for (const value of instructionUses(instruction)) if (!def.has(value)) use.add(value);
        for (const value of instructionDefs(instruction)) def.add(value);
      }
      return {
        blockId: block.id,
        label: block.label,
        start: block.start,
        end: block.end,
        successors: [...block.successors],
        predecessors: [...block.predecessors],
        use: [...use].sort(),
        def: [...def].sort(),
        liveIn: [],
        liveOut: [],
        reachable: !block.unreachable,
      };
    });
    const inSets = new Map<string, Set<string>>();
    const outSets = new Map<string, Set<string>>();
    for (const block of blocks) {
      inSets.set(block.blockId, new Set());
      outSets.set(block.blockId, new Set());
    }

    const iterations: LivenessIteration[] = [];
    let iteration = 0;
    let changed = true;
    let traceTruncated = false;
    while (changed && iteration < MAX_LIVENESS_ITERATIONS) {
      changed = false;
      iteration += 1;
      for (const block of blocks) {
        const out = new Set<string>();
        for (const successorId of block.successors) {
          const successorIn = inSets.get(successorId);
          if (!successorIn) continue;
          for (const value of successorIn) out.add(value);
        }
        const nextIn = new Set<string>(block.use);
        for (const value of out) if (!block.def.includes(value)) nextIn.add(value);
        const previousIn = inSets.get(block.blockId) as Set<string>;
        const previousOut = outSets.get(block.blockId) as Set<string>;
        if (!sameSet(previousIn, nextIn) || !sameSet(previousOut, out)) {
          inSets.set(block.blockId, nextIn);
          outSets.set(block.blockId, out);
          changed = true;
          if (iterations.length < MAX_TRACE_ROWS) {
            iterations.push({
              iteration,
              blockId: block.blockId,
              previousIn: [...previousIn].sort(),
              previousOut: [...previousOut].sort(),
              nextIn: [...nextIn].sort(),
              nextOut: [...out].sort(),
            });
          } else {
            traceTruncated = true;
          }
        }
      }
    }

    for (const block of blocks) {
      block.liveIn = [...(inSets.get(block.blockId) ?? new Set<string>())].sort();
      block.liveOut = [...(outSets.get(block.blockId) ?? new Set<string>())].sort();
    }

    const instructions: LiveInstruction[] = [];
    const reasons: string[] = [];
    for (const block of blocks) {
      const live = new Set(outSets.get(block.blockId) ?? new Set<string>());
      for (let index = block.end; index >= block.start; index -= 1) {
        const instruction = fn.instructions[index];
        if (!instruction) continue;
        const defs = instructionDefs(instruction);
        const uses = instructionUses(instruction);
        const liveAfter = [...live].sort();
        for (const definition of defs) live.delete(definition);
        for (const use of uses) live.add(use);
        instructions.push({
          instructionId: instruction.id,
          index,
          op: instruction.op,
          defs,
          uses,
          liveBefore: [...live].sort(),
          liveAfter,
          spanLine: instruction.span.line,
          spanCol: instruction.span.col,
        });
      }
    }
    instructions.sort((a, b) => a.index - b.index);

    let verified = true;
    for (const block of blocks) {
      const expected = new Set(block.use);
      for (const value of block.liveOut) if (!block.def.includes(value)) expected.add(value);
      if (!sameSet(expected, new Set(block.liveIn))) {
        verified = false;
        reasons.push(`Fixed-point mismatch at ${block.blockId}: IN != USE ∪ (OUT − DEF).`);
      }
      for (let index = block.start; index <= block.end; index += 1) {
        const row = instructions.find((candidate) => candidate.index === index);
        if (!row) continue;
        const expectedBefore = new Set(row.liveAfter);
        for (const definition of row.defs) expectedBefore.delete(definition);
        for (const use of row.uses) expectedBefore.add(use);
        if (!sameSet(expectedBefore, new Set(row.liveBefore))) {
          verified = false;
          reasons.push(`Instruction ${row.instructionId} has inconsistent live-before/live-after sets.`);
        }
      }
    }
    if (changed) {
      verified = false;
      reasons.push(`Liveness did not reach a fixed point in ${MAX_LIVENESS_ITERATIONS} iterations.`);
    }
    if (traceTruncated) reasons.push('Iteration trace was capped; the final sets are complete.');

    results.push({
      functionId: functionCfg.functionId,
      functionName: functionCfg.functionName,
      blocks,
      instructions,
      iterations,
      iterationCount: iteration,
      traceTruncated,
      fixedPoint: !changed,
      verified,
      reasons,
    });
  }
  return results;
}
