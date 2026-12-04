import type { Diagnostic } from './diagnostic.ts';
import type { Limits } from './limits.ts';
import type { Span } from './span.ts';

export type StepEvent =
  | 'dfa.transition'
  | 'lex.emit'
  | 'rd.enter'
  | 'rd.consume'
  | 'rd.return'
  | 'rd.error'
  | 'rd.recover'
  | 'grammar.first'
  | 'grammar.follow'
  | 'lr.closure'
  | 'lr.goto'
  | 'lr.state'
  | 'lr.action'
  | 'lr.conflict'
  | 'sem.declare'
  | 'sem.lookup'
  | 'sem.type'
  | 'sem.return'
  | 'tac.emit'
  | 'tac.patch'
  | 'tac.makelist'
  | 'tac.merge'
  | 'opt.change'
  | 'live.iter'
  | 'live.use'
  | 'live.def'
  | 'alloc.pick'
  | 'alloc.spill'
  | 'asm.parse'
  | 'asm.resolve'
  | 'asm.verify'
  | 'vm.step'
  | 'vm.call'
  | 'vm.throw'
  | 'vm.catch'
  | 'vm.halt';

/**
 * A replayable algorithm step. Steps store deltas/checkpoints, not quadratic
 * copies of growing state.
 */
export interface Step {
  id: string;
  title: string;
  detail: string;
  highlightIds: string[];
  sourceSpans?: Span[];
  event: StepEvent | string;
  data: unknown;
}

export type PhaseStatus = 'ok' | 'error' | 'partial' | 'skipped' | 'cancelled';

export interface PhaseResult<T> {
  status: PhaseStatus;
  output?: T;
  diagnostics: Diagnostic[];
  steps: Step[];
  traceTruncated?: boolean;
  elapsedMs: number;
}

export interface CompileOptions {
  optimize: boolean;
  passes: string[];
  trace: 'summary' | 'full';
  limits: Limits;
}

export interface Compilation {
  version: 1;
  runId: string;
  sourceVersion: number;
  source: string;
  options: CompileOptions;
  phases: Partial<Record<string, PhaseResult<unknown>>>;
  artifacts: ArtifactRef[];
}

export interface ArtifactRef {
  id: string;
  kind:
    | 'tokens'
    | 'cst'
    | 'ast'
    | 'symbols'
    | 'tac'
    | 'cfg'
    | 'assembly'
    | 'js'
    | 'html'
    | 'map';
  schemaVersion: number;
  hash?: string;
  label: string;
}

export function okResult<T>(
  output: T,
  steps: Step[] = [],
  elapsedMs = 0,
): PhaseResult<T> {
  return { status: 'ok', output, diagnostics: [], steps, elapsedMs };
}

export function errorResult<T>(
  diagnostics: Diagnostic[],
  steps: Step[] = [],
  elapsedMs = 0,
): PhaseResult<T> {
  return {
    status: 'error',
    diagnostics,
    steps,
    elapsedMs,
  };
}

export function skippedResult<T>(reason?: string): PhaseResult<T> {
  return {
    status: 'skipped',
    diagnostics: reason
      ? [
          {
            id: 'skipped',
            code: 'IOF002',
            phase: 'io',
            severity: 'info',
            message: reason,
          },
        ]
      : [],
    steps: [],
    elapsedMs: 0,
  };
}
