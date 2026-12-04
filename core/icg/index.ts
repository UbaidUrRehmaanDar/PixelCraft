export { generateTac } from './generate.ts';
export { buildCfg } from './cfg.ts';
export { runTac } from './interpreter.ts';
export { toQuadruples, toTriples, toIndirectTriples } from './representations.ts';
export { Backpatcher, BackpatchError } from './backpatch.ts';
export type { BackpatchList, PatchReference } from './backpatch.ts';
export type {
  CfgBlock,
  CfgEdge,
  CfgEdgeKind,
  CfgError,
  CfgResult,
  FunctionCfg,
} from './cfg.ts';
export type {
  HostEvent,
  RuntimeValue,
  TacDrawCommand,
  TacInterpreterOptions,
  TacRunResult,
  TacRuntimeFailure,
  TacTraceStep,
} from './interpreter.ts';
export type { IndirectTriples, Quadruple, Triple } from './representations.ts';
export type {
  BackpatchEvent,
  CanvasMetadata,
  ConstantEntry,
  IREffect,
  IRFunction,
  IRProgram,
  IRStorage,
  ImmOperand,
  Operand,
  SlotOperand,
  SlotRef,
  TacGenerationResult,
  TacInstruction,
  TempOperand,
} from './tac.ts';
export {
  formatTac,
  immOperand,
  instructionDefs,
  instructionText,
  instructionUses,
  isTerminator,
  operandText,
  operandType,
  slotOperand,
  tempOperand,
} from './tac.ts';
