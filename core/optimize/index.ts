export { optimize } from './optimize.ts';
export { buildDag } from './dag.ts';
export { verifyEquivalence } from './equivalence.ts';
export {
  analyzeJamming,
  analyzeLoops,
  classifyMachineIdioms,
  loopInvariantMotion,
  unrollLoop,
} from './loops.ts';
export {
  blockCount,
  cloneProgram,
  commonSubexpressionElimination,
  constantFolding,
  deadCodeElimination,
  instructionCount,
  peephole,
  tempCount,
} from './passes.ts';
export {
  PASS_LABELS,
  SAFE_PASSES,
  resolveEnabled,
} from './model.ts';
export type {
  ChangeRecord,
  EquivalenceResult,
  LabPassId,
  OptimizeOptions,
  OptimizeResult,
  OptimizeStats,
  PassId,
  PassRun,
  SafePassId,
} from './model.ts';
export type { DagBlock, DagNode } from './dag.ts';
export type { IdiomCandidate, JammingAnalysis, LoopCandidate, LoopPassOutcome, LoopReport } from './loops.ts';
