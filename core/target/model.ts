import type { Diagnostic } from '../common/diagnostic.ts';
import type { IRProgram, SlotRef } from '../icg/tac.ts';
import type { SemanticType } from '../semantic/types.ts';

/**
 * Approved register convention (doc/isa.md §1, ADR-006):
 *   R0       return value, caller-clobbered  — never a temp location
 *   R1–R3    allocatable to temps, callee-saved
 *   R4–R6    scratch, caller-clobbered
 *   R7       reserved frame pointer, never a data register
 */
export const ALLOCATABLE_REGISTERS = ['R1', 'R2', 'R3'] as const;
export const SCRATCH_REGISTERS = ['R4', 'R5', 'R6'] as const;
export const RETURN_REGISTER: RegisterName = 'R0';
export const RESERVED_REGISTER: RegisterName = 'R7';

export type RegisterName =
  | 'R0' | 'R1' | 'R2' | 'R3' | 'R4' | 'R5' | 'R6' | 'R7';

export interface LiveBlock {
  blockId: string;
  label: string | null;
  start: number;
  end: number;
  successors: string[];
  predecessors: string[];
  use: string[];
  def: string[];
  liveIn: string[];
  liveOut: string[];
  reachable: boolean;
}

export interface LiveInstruction {
  instructionId: string;
  index: number;
  op: string;
  defs: string[];
  uses: string[];
  liveBefore: string[];
  liveAfter: string[];
  spanLine: number;
  spanCol: number;
}

export interface LivenessIteration {
  iteration: number;
  blockId: string;
  previousIn: string[];
  previousOut: string[];
  nextIn: string[];
  nextOut: string[];
}

export interface FunctionLiveness {
  functionId: string;
  functionName: string;
  blocks: LiveBlock[];
  instructions: LiveInstruction[];
  iterations: LivenessIteration[];
  iterationCount: number;
  traceTruncated: boolean;
  fixedPoint: boolean;
  verified: boolean;
  reasons: string[];
}

export interface InterferenceNode {
  tempId: string;
  type: SemanticType;
  degree: number;
}

export interface InterferenceEdge {
  a: string;
  b: string;
  reason: 'simultaneously-live' | 'read-together';
}

export interface FunctionInterference {
  functionId: string;
  functionName: string;
  nodes: InterferenceNode[];
  edges: InterferenceEdge[];
  verified: boolean;
}

export type TempLocation =
  | { kind: 'register'; register: RegisterName }
  | { kind: 'spill'; slotIndex: number };

export interface AllocationStep {
  tempId: string;
  degree: number;
  neighbours: string[];
  blockedRegisters: RegisterName[];
  candidateRegisters: RegisterName[];
  chosen: TempLocation;
  reason: string;
}

export interface RegisterDescriptor {
  register: RegisterName;
  tempIds: string[];
  role: 'allocatable' | 'scratch' | 'reserved';
}

export interface FunctionAllocation {
  functionId: string;
  functionName: string;
  allocatableRegisters: RegisterName[];
  assignments: Record<string, TempLocation>;
  order: AllocationStep[];
  registers: RegisterDescriptor[];
  spilledTempIds: string[];
  conflicts: string[];
  verified: boolean;
}

export interface FrameSlot {
  index: number;
  kind: 'param' | 'local' | 'spill';
  name: string;
  type: SemanticType;
  slotId: string;
  tempId?: string;
}

export interface FunctionFrame {
  functionId: string;
  functionName: string;
  returnType: SemanticType;
  params: number;
  locals: number;
  spills: number;
  totalSlots: number;
  slots: FrameSlot[];
  header: {
    callerFrame: string;
    returnPc: string;
    resultDestination: string;
    savedHandlerDepth: string;
    registerBank: string;
  };
  verified: boolean;
}

export interface TargetOptions {
  allocatableRegisters?: 1 | 2 | 3;
}

export interface TargetAnalysisStats {
  functions: number;
  temps: number;
  interferenceEdges: number;
  allocatedToRegisters: number;
  spilled: number;
  totalSlots: number;
  livenessIterations: number;
}

export interface TargetAnalysisResult {
  status: 'ok' | 'error';
  program: IRProgram;
  liveness: FunctionLiveness[];
  interference: FunctionInterference[];
  allocations: FunctionAllocation[];
  frames: FunctionFrame[];
  diagnostics: Diagnostic[];
  stats: TargetAnalysisStats;
  allocatableRegisters: RegisterName[];
}

export interface TargetFunctionView {
  liveness: FunctionLiveness;
  interference: FunctionInterference;
  allocation: FunctionAllocation;
  frame: FunctionFrame;
}

export interface FrameSlotSource {
  params: SlotRef[];
  locals: SlotRef[];
}
