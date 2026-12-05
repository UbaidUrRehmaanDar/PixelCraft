import type { IRProgram } from '../icg/tac.ts';
import type {
  FunctionAllocation,
  FunctionFrame,
  FunctionInterference,
  FrameSlot,
} from './model.ts';

export interface FrameBuildResult {
  frames: FunctionFrame[];
  errors: string[];
}

/**
 * Frame slots are zero-based slot indices, never native byte addresses.
 * Parameters come first, then user locals in declaration order, then spill
 * slots created by the allocator.
 */
export function buildFrames(
  program: IRProgram,
  allocations: FunctionAllocation[],
  interference: FunctionInterference[],
): FrameBuildResult {
  const frames: FunctionFrame[] = [];
  const errors: string[] = [];
  for (const allocation of allocations) {
    const fn = program.functions.find((candidate) => candidate.id === allocation.functionId);
    if (!fn) continue;
    const slots: FrameSlot[] = [];
    for (const [index, param] of fn.params.entries()) {
      if (param.type === 'void') errors.push(`Parameter ${param.name} in ${fn.name} has void type.`);
      slots.push({
        index,
        kind: 'param',
        name: param.name,
        type: param.type,
        slotId: param.id,
      });
    }
    for (const [offset, local] of fn.locals.entries()) {
      if (local.type === 'void') errors.push(`Local ${local.name} in ${fn.name} has void type.`);
      slots.push({
        index: fn.params.length + offset,
        kind: 'local',
        name: local.name,
        type: local.type,
        slotId: local.id,
      });
    }
    const tempTypes = new Map(
      (interference.find((graph) => graph.functionId === fn.id)?.nodes ?? []).map((node) => [
        node.tempId,
        node.type,
      ]),
    );
    for (const tempId of allocation.spilledTempIds) {
      const location = allocation.assignments[tempId];
      if (!location || location.kind !== 'spill') continue;
      slots.push({
        index: location.slotIndex,
        kind: 'spill',
        name: tempId,
        type: tempTypes.get(tempId) ?? 'int',
        slotId: `spill:${tempId}`,
        tempId,
      });
    }
    slots.sort((a, b) => a.index - b.index);
    const expectedIndices = slots.map((_slot, index) => index);
    const actualIndices = slots.map((slot) => slot.index);
    const uniqueIds = new Set(slots.map((slot) => slot.slotId));
    const verified =
      actualIndices.every((value, index) => value === expectedIndices[index]) &&
      uniqueIds.size === slots.length;
    if (!verified) {
      errors.push(`Slot indices in ${fn.name} are not contiguous or a slot ID is duplicated.`);
    }
    frames.push({
      functionId: fn.id,
      functionName: fn.name,
      returnType: fn.returnType,
      params: fn.params.length,
      locals: fn.locals.length,
      spills: allocation.spilledTempIds.length,
      totalSlots: slots.length,
      slots,
      header: {
        callerFrame: 'logical caller link, managed by the VM frame stack',
        returnPc: 'logical return PC, not a native address',
        resultDestination: 'caller register or discard target',
        savedHandlerDepth: 'handler stack depth restored on return',
        registerBank: 'R0–R7 fresh per activation; R1–R3 allocated, R0 return, R4–R6 scratch, R7 frame pointer',
      },
      verified,
    });
  }
  return { frames, errors };
}
