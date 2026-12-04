import type { Diagnostic } from '../common/diagnostic.ts';
import { buildCfg } from '../icg/cfg.ts';
import type { IRProgram } from '../icg/tac.ts';
import { verifyEquivalence } from './equivalence.ts';
import {
  PASS_LABELS,
  SAFE_PASSES,
  resolveEnabled,
  type ChangeRecord,
  type OptimizeOptions,
  type OptimizeResult,
  type OptimizeStats,
  type PassRun,
} from './model.ts';
import {
  blockCount,
  cloneProgram,
  commonSubexpressionElimination,
  constantFolding,
  deadCodeElimination,
  instructionCount,
  peephole,
  tempCount,
} from './passes.ts';

const RUNNERS: Record<
  (typeof SAFE_PASSES)[number],
  (program: IRProgram) => { program: IRProgram; changes: ChangeRecord[]; reason: string }
> = {
  'constant-folding': (program) => constantFolding(program),
  cse: (program) => commonSubexpressionElimination(program),
  'dead-code': (program) => deadCodeElimination(program),
  peephole: (program) => peephole(program),
};

function cfgErrors(program: IRProgram): string[] {
  const cfg = buildCfg(program);
  return cfg.errors.map((error) => `${error.code}: ${error.message}`);
}

export function optimize(program: IRProgram, options?: OptimizeOptions): OptimizeResult {
  const enabled = resolveEnabled(options);
  const original = cloneProgram(program);
  let optimized = cloneProgram(program);
  const passes: PassRun[] = [];
  const diagnostics: Diagnostic[] = [];
  const noOptimization = SAFE_PASSES.every((pass) => !enabled[pass]);

  if (!noOptimization) {
    for (const pass of SAFE_PASSES) {
      if (!enabled[pass]) continue;
      const before = optimized;
      const beforeInstructions = instructionCount(before);
      const beforeBlocks = blockCount(before);
      const outcome = RUNNERS[pass](before);
      const errors = cfgErrors(outcome.program);
      if (errors.length > 0) {
        diagnostics.push({
          id: `opt:${diagnostics.length + 1}`,
          phase: 'optimization',
          code: 'OPT001',
          severity: 'error',
          message: `${PASS_LABELS[pass]} produced invalid IR; the change was rolled back. ${errors[0]}`,
        });
        passes.push({
          id: pass,
          label: PASS_LABELS[pass],
          status: 'rejected',
          reason: 'CFG verification failed after the pass; the previous valid IR is kept.',
          changes: [],
          beforeInstructions,
          afterInstructions: beforeInstructions,
          beforeBlocks,
          afterBlocks: beforeBlocks,
          diagnostics: diagnostics.slice(-1),
        });
        optimized = before;
        break;
      }
      optimized = outcome.program;
      passes.push({
        id: pass,
        label: PASS_LABELS[pass],
        status: outcome.changes.length > 0 ? 'applied' : 'no-change',
        reason: outcome.reason,
        changes: outcome.changes,
        beforeInstructions,
        afterInstructions: instructionCount(optimized),
        beforeBlocks,
        afterBlocks: blockCount(optimized),
        diagnostics: [],
      });
    }
  }

  const changes = passes.flatMap((pass) => pass.changes);
  const equivalence = verifyEquivalence(original, optimized);
  if (equivalence.status === 'fail') {
    diagnostics.push({
      id: `opt:${diagnostics.length + 1}`,
      phase: 'optimization',
      code: 'OPT003',
      severity: 'error',
      message: `Equivalence check failed; optimized IR must not run. ${equivalence.reason}`,
    });
  }

  const stats: OptimizeStats = {
    inputInstructions: instructionCount(original),
    outputInstructions: instructionCount(optimized),
    inputTemps: tempCount(original),
    outputTemps: tempCount(optimized),
    inputBlocks: blockCount(original),
    outputBlocks: blockCount(optimized),
    folded: changes.filter((change) => change.pass === 'constant-folding').length,
    cse: changes.filter((change) => change.pass === 'cse').length,
    removed: changes.filter((change) => change.pass === 'dead-code').length,
    peephole: changes.filter((change) => change.pass === 'peephole').length,
    hoisted: changes.filter((change) => change.pass === 'loop-invariant').length,
    unrolled: changes.filter((change) => change.pass === 'loop-unroll').length,
    changes: changes.length,
    executionStepsBefore: equivalence.before?.steps ?? null,
    executionStepsAfter: equivalence.after?.steps ?? null,
  };

  return {
    status:
      diagnostics.some((diagnostic) => diagnostic.severity === 'error')
        ? 'error'
        : diagnostics.length > 0
          ? 'warning'
          : 'ok',
    original,
    optimized,
    passes,
    changes,
    diagnostics,
    stats,
    equivalence,
    noOptimization,
  };
}
