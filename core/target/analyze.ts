import type { Diagnostic } from '../common/diagnostic.ts';
import { buildCfg } from '../icg/cfg.ts';
import type { IRProgram } from '../icg/tac.ts';
import { allocateRegisters } from './allocation.ts';
import { buildFrames } from './frame.ts';
import { buildInterference } from './interference.ts';
import { computeLiveness } from './liveness.ts';
import {
  ALLOCATABLE_REGISTERS,
  type RegisterName,
  type TargetAnalysisResult,
  type TargetAnalysisStats,
  type TargetOptions,
} from './model.ts';

export function analyzeTarget(program: IRProgram, options?: TargetOptions): TargetAnalysisResult {
  const count = Math.min(
    ALLOCATABLE_REGISTERS.length,
    Math.max(1, options?.allocatableRegisters ?? ALLOCATABLE_REGISTERS.length),
  );
  const allocatableRegisters = ALLOCATABLE_REGISTERS.slice(0, count) as RegisterName[];
  const diagnostics: Diagnostic[] = [];
  const add = (code: string, message: string) => {
    diagnostics.push({
      id: `target:${diagnostics.length + 1}`,
      code,
      phase: 'target',
      severity: 'error',
      message,
    });
  };

  const cfg = buildCfg(program);
  for (const error of cfg.errors) add('TGT004', `${error.code}: ${error.message}`);
  const liveness = computeLiveness(program, cfg);
  for (const fn of liveness) {
    if (!fn.verified) {
      add(
        'TGT004',
        `Liveness verification failed in ${fn.functionName}: ${fn.reasons.join(' ') || 'unknown mismatch'}`,
      );
    }
  }
  const interference = buildInterference(program.functions, liveness);
  for (const graph of interference) {
    if (!graph.verified) add('TGT004', `Interference graph for ${graph.functionName} is malformed.`);
  }
  const allocations = allocateRegisters(program, interference, liveness, count);
  for (const allocation of allocations) {
    for (const conflict of allocation.conflicts) {
      add('TGT001', `Register allocation conflict in ${allocation.functionName}: ${conflict}`);
    }
    if (!allocation.verified && allocation.conflicts.length === 0) {
      add('TGT001', `Allocation in ${allocation.functionName} could not be verified.`);
    }
  }
  const frames = buildFrames(program, allocations, interference);
  for (const error of frames.errors) add('TGT002', error);
  for (const frame of frames.frames) {
    if (!frame.verified) add('TGT002', `Frame layout for ${frame.functionName} failed verification.`);
  }

  const stats: TargetAnalysisStats = {
    functions: liveness.length,
    temps: interference.reduce((sum, graph) => sum + graph.nodes.length, 0),
    interferenceEdges: interference.reduce((sum, graph) => sum + graph.edges.length, 0),
    allocatedToRegisters: allocations.reduce(
      (sum, allocation) =>
        sum + Object.values(allocation.assignments).filter((location) => location.kind === 'register').length,
      0,
    ),
    spilled: allocations.reduce((sum, allocation) => sum + allocation.spilledTempIds.length, 0),
    totalSlots: frames.frames.reduce((sum, frame) => sum + frame.totalSlots, 0),
    livenessIterations: liveness.reduce((sum, fn) => sum + fn.iterationCount, 0),
  };

  return {
    status: diagnostics.some((diagnostic) => diagnostic.severity === 'error') ? 'error' : 'ok',
    program,
    liveness,
    interference,
    allocations,
    frames: frames.frames,
    diagnostics,
    stats,
    allocatableRegisters,
  };
}
