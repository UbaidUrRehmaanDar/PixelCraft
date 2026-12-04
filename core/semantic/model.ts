import type { Program, ValueType } from '../ast/nodes.ts';
import type { Diagnostic } from '../common/diagnostic.ts';
import type { Span } from '../common/span.ts';
import type { Step } from '../common/trace.ts';
import type { ScopeInfo, SymbolInfo, SymbolKind, SymbolTableSnapshot } from './symbols.ts';
import type { SemanticType } from './types.ts';

export interface SddAttributeRecord {
  nodeId: string;
  rule: string;
  action: string;
  inherited: Readonly<Record<string, string>>;
  synthesized: Readonly<Record<string, string>>;
  dependencies: readonly string[];
  order: number;
}

export interface NodeAnnotation {
  nodeId: string;
  nodeKind: string;
  rule: string;
  type: SemanticType;
  expectedType?: SemanticType;
  symbolId?: string;
  constantValue?: number | string | boolean;
  normalizedColor?: string;
  /** True when type is the implicit error type (no cascade diagnostics). */
  errorType: boolean;
  dependencies: string[];
  order: number;
  sdd: SddAttributeRecord;
}

export type BindingKind = 'declaration' | 'use' | 'assignment';

export interface Binding {
  nodeId: string;
  symbolId: string;
  name: string;
  kind: BindingKind;
  span: Span;
  symbolKind: SymbolKind;
}

export interface FlowFacts {
  normal: boolean;
  returns: boolean;
  throws: boolean;
  breaks: number[];
  continues: number[];
}

export interface FunctionCompletion {
  functionId: string;
  name: string;
  returnType: SemanticType;
  facts: FlowFacts;
  missingReturn: boolean;
}

export interface FrameSlot {
  symbolId: string;
  name: string;
  type: SemanticType;
  kind: 'parameter' | 'local';
  mutable: boolean;
}

export interface ActivationFrame {
  id: string;
  functionId: string;
  name: string;
  kind: 'function' | 'render';
  params: FrameSlot[];
  locals: FrameSlot[];
  returnType: SemanticType;
  dynamicLink: string;
  returnLocation: string;
  globals: FrameSlot[];
  freshPerCall: boolean;
  note: string;
}

export interface ActivationResult {
  frames: ActivationFrame[];
  globals: FrameSlot[];
  note: string;
}

export interface TypedAstNode {
  id: string;
  kind: string;
  rule: string;
  type: SemanticType;
  span: Span;
  symbolId?: string;
  constantValue?: number | string | boolean;
  normalizedColor?: string;
  children: TypedAstNode[];
}

export interface SemanticStats {
  nodeCount: number;
  annotationCount: number;
  symbolCount: number;
  scopeCount: number;
  maxScopeDepth: number;
  errorCount: number;
  warningCount: number;
  functionCount: number;
  frameCount: number;
}

export interface SemanticResult {
  status: 'ok' | 'error';
  ast: Program;
  annotations: Map<string, NodeAnnotation>;
  bindings: Binding[];
  symbols: SymbolInfo[];
  scopes: ScopeInfo[];
  symbolTable: SymbolTableSnapshot;
  frames: ActivationFrame[];
  activation: ActivationResult;
  sdd: SddAttributeRecord[];
  completion: FunctionCompletion[];
  typedAst: TypedAstNode;
  diagnostics: Diagnostic[];
  steps: Step[];
  traceTruncated: boolean;
  stats: SemanticStats;
}

export interface SemanticOptions {
  maxErrors?: number;
  maxSteps?: number;
}

export interface CompletionSummary {
  program: FlowFacts;
  functions: FunctionCompletion[];
}

export type DeclaredType = ValueType;

export function flow(normal = true): FlowFacts {
  return { normal, returns: false, throws: false, breaks: [], continues: [] };
}

export function mergeAlternatives(facts: readonly FlowFacts[]): FlowFacts {
  return {
    normal: facts.some((fact) => fact.normal),
    returns: facts.some((fact) => fact.returns),
    throws: facts.some((fact) => fact.throws),
    breaks: [...new Set(facts.flatMap((fact) => fact.breaks))],
    continues: [...new Set(facts.flatMap((fact) => fact.continues))],
  };
}

export function sequenceFlow(left: FlowFacts, right: FlowFacts): FlowFacts {
  if (!left.normal) return left;
  return {
    normal: right.normal,
    returns: left.returns || right.returns,
    throws: left.throws || right.throws,
    breaks: [...new Set([...left.breaks, ...right.breaks])],
    continues: [...new Set([...left.continues, ...right.continues])],
  };
}

export function flowText(facts: FlowFacts): string {
  const parts = [facts.normal ? 'normal' : null, facts.returns ? 'return' : null, facts.throws ? 'throw' : null];
  if (facts.breaks.length > 0) parts.push(`break(${facts.breaks.join(',')})`);
  if (facts.continues.length > 0) parts.push(`continue(${facts.continues.join(',')})`);
  return parts.filter(Boolean).join(' · ') || 'abrupt';
}
