export { analyzeTarget } from './analyze.ts';
export { emitAssembly } from './asm.ts';
export { assemble } from './assembler.ts';
export { verifyAssembled } from './verifier.ts';
export { runAssembly } from './vm.ts';
export { emitJavaScript } from './jsgen.ts';
export { sha256 } from './hash.ts';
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
  AsmConstant,
  AsmFunction,
  AsmInstruction,
  AsmOperand,
  AssembledProgram,
  AssemblerResult,
  DebugMapEntry,
} from './asmModel.ts';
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
export type { AsmEmitResult } from './asm.ts';
export type { VmFailure, VmOptions, VmRunResult, VmTraceStep } from './vm.ts';
export type { JsArtifact, JsDebugEntry, JsOptions } from './jsgen.ts';
