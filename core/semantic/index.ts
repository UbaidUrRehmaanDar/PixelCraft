export { analyze } from './analyzer.ts';
export { evaluateBinarySdd } from './binarySdd.ts';
export type { BinarySddResult, BinarySddStep } from './binarySdd.ts';
export { evaluateConstant, isKnownZeroDivisor, constantValueText } from './constantCheck.ts';
export { buildActivation } from './activation.ts';
export type { ActivationFrame, ActivationResult, FrameSlot } from './model.ts';
export type {
  Binding,
  FlowFacts,
  FunctionCompletion,
  NodeAnnotation,
  SemanticOptions,
  SemanticResult,
  SemanticStats,
  SddAttributeRecord,
  TypedAstNode,
} from './model.ts';
export { flowText } from './model.ts';
export { SymbolTable } from './symbols.ts';
export type { ScopeInfo, SymbolInfo, SymbolKind, SymbolTableSnapshot } from './symbols.ts';
export {
  BUILTINS,
  BUILTIN_VARS,
  builtinSignature,
  binaryResult,
  formatConstant,
  isAssignable,
  isBuiltinProc,
  isBuiltinVar,
  isColorLiteral,
  isNumeric,
  normalizeColorLiteral,
  typeText,
  unaryResult,
} from './types.ts';
export type { BuiltinEffect, BuiltinSignature, SemanticType } from './types.ts';
