import type { Diagnostic } from '../common/diagnostic.ts';
import type { SemanticType } from '../semantic/types.ts';
import type { RegisterName } from './model.ts';

export type AsmOperand =
  | { kind: 'register'; register: RegisterName }
  | { kind: 'global'; index: number }
  | { kind: 'slot'; index: number }
  | { kind: 'constant'; id: string };

export interface AsmInstruction {
  pc: number;
  opcode: string;
  operands: AsmOperand[];
  dest: AsmOperand | null;
  name: string | null;
  args: AsmOperand[];
  label: string | null;
  target: string | null;
  targetPc: number | null;
  line: number;
  column: number;
  text: string;
  tacId: string | null;
  sourceLine: number | null;
  sourceColumn: number | null;
}

export interface AsmFunction {
  name: string;
  params: SemanticType[];
  slots: SemanticType[];
  returnType: SemanticType;
  entry: number;
  instructions: AsmInstruction[];
  labels: Record<string, number>;
  paramTypes: SemanticType[];
}

export interface AsmConstant {
  id: string;
  type: SemanticType;
  value: number | string | boolean;
}

export interface DebugMapEntry {
  functionName: string;
  pc: number;
  assemblyLine: number;
  tacId: string | null;
  sourceLine: number | null;
  sourceColumn: number | null;
}

export interface AssembledProgram {
  version: 1;
  canvas: { width: number; height: number };
  globals: Array<{ index: number; type: SemanticType }>;
  constants: AsmConstant[];
  functions: AsmFunction[];
  entry: string;
  render: string | null;
  debugMap: DebugMapEntry[];
  text: string;
  textHash: string;
}

export interface AssemblerResult {
  status: 'ok' | 'error';
  program: AssembledProgram | null;
  text: string;
  diagnostics: Diagnostic[];
  stats: {
    functions: number;
    instructions: number;
    constants: number;
    labels: number;
    globals: number;
  };
  verifier: {
    status: 'ok' | 'error';
    checks: Array<{ rule: number; title: string; status: 'pass' | 'fail' | 'blocked'; detail: string }>;
  };
}
