export { analyzeTarget } from './analyze.ts';
export { computeLiveness } from './liveness.ts';
export { buildInterference } from './interference.ts';
export { allocateRegisters } from './allocation.ts';
export { buildFrames } from './frame.ts';
export {
  ALLOCATABLE_REGISTERS,
  RESERVED_REGISTER,
  SCRATCH_REGISTERS,
} from './model.ts';
export type {
  AllocationStep,
  FrameSlot,
  FunctionAllocation,
  FunctionFrame,
  FunctionInterference,
  FunctionLiveness,
  InterferenceEdge,
  InterferenceNode,
  LiveBlock,
  LiveInstruction,
  LivenessIteration,
  RegisterDescriptor,
  RegisterName,
  TargetAnalysisResult,
  TargetAnalysisStats,
  TargetFunctionView,
  TargetOptions,
  TempLocation,
} from './model.ts';
