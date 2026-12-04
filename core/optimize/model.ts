import type { Diagnostic } from '../common/diagnostic.ts';
import type { Span } from '../common/span.ts';
import type { IRProgram } from '../icg/tac.ts';

export const SAFE_PASSES = ['constant-folding', 'cse', 'dead-code', 'peephole'] as const;
export type SafePassId = (typeof SAFE_PASSES)[number];
export type LabPassId = 'loop-invariant' | 'loop-unroll' | 'loop-jamming' | 'machine-idioms';
export type PassId = SafePassId | LabPassId;

export const PASS_LABELS: Record<PassId, string> = {
  'constant-folding': 'Constant folding',
  cse: 'Common subexpression elimination',
  'dead-code': 'Dead code elimination',
  peephole: 'Peephole',
  'loop-invariant': 'Loop invariant motion',
  'loop-unroll': 'Loop unrolling',
  'loop-jamming': 'Loop jamming',
  'machine-idioms': 'Machine idioms',
};

export interface OptimizeOptions {
  enabled?: Partial<Record<PassId, boolean>>;
  maxFoldRounds?: number;
  unrollFactor?: number;
  loopLab?: 'invariant' | 'unroll' | 'jamming';
}

export interface ChangeRecord {
  id: string;
  pass: PassId;
  beforeIds: string[];
  afterIds: string[];
  reason: string;
  preconditions: string[];
  sourceSpans: Span[];
}

export interface PassRun {
  id: PassId;
  label: string;
  status: 'applied' | 'skipped' | 'rejected' | 'no-change';
  reason: string;
  changes: ChangeRecord[];
  beforeInstructions: number;
  afterInstructions: number;
  beforeBlocks: number;
  afterBlocks: number;
  diagnostics: Diagnostic[];
}

export interface OptimizeStats {
  inputInstructions: number;
  outputInstructions: number;
  inputTemps: number;
  outputTemps: number;
  inputBlocks: number;
  outputBlocks: number;
  folded: number;
  cse: number;
  removed: number;
  peephole: number;
  hoisted: number;
  unrolled: number;
  changes: number;
  executionStepsBefore: number | null;
  executionStepsAfter: number | null;
}

export interface EquivalenceResult {
  status: 'pass' | 'fail' | 'not-run';
  reason: string;
  before: {
    status: string;
    output: string[];
    drawCount: number;
    steps: number;
    error?: string;
  } | null;
  after: {
    status: string;
    output: string[];
    drawCount: number;
    steps: number;
    error?: string;
  } | null;
}

export interface OptimizeResult {
  status: 'ok' | 'warning' | 'error';
  original: IRProgram;
  optimized: IRProgram;
  passes: PassRun[];
  changes: ChangeRecord[];
  diagnostics: Diagnostic[];
  stats: OptimizeStats;
  equivalence: EquivalenceResult;
  noOptimization: boolean;
}

export function resolveEnabled(options: OptimizeOptions | undefined): Record<PassId, boolean> {
  const base: Record<PassId, boolean> = {
    'constant-folding': true,
    cse: true,
    'dead-code': true,
    peephole: true,
    'loop-invariant': false,
    'loop-unroll': false,
    'loop-jamming': false,
    'machine-idioms': false,
  };
  return { ...base, ...(options?.enabled ?? {}) };
}
