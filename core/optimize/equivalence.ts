import { runTac } from '../icg/interpreter.ts';
import type { IRProgram } from '../icg/tac.ts';
import type { EquivalenceResult } from './model.ts';

function describe(result: ReturnType<typeof runTac>) {
  return {
    status: result.status,
    output: result.output,
    drawCount: result.draws.length,
    steps: result.instructions,
    error: result.error?.code,
  };
}

function sameJson(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * Differential check on the independent TAC interpreter. It compares observable
 * behaviour (status, output, draws) and deliberately ignores instruction counts:
 * an optimization is allowed to execute fewer instructions.
 */
export function verifyEquivalence(original: IRProgram, optimized: IRProgram): EquivalenceResult {
  let before: ReturnType<typeof runTac>;
  let after: ReturnType<typeof runTac>;
  try {
    before = runTac(original, {
      maxSteps: 50_000,
      callDepth: 128,
      renderTicks: 3,
      maxOutputLines: 500,
      maxDraws: 2_000,
    });
    after = runTac(optimized, {
      maxSteps: 50_000,
      callDepth: 128,
      renderTicks: 3,
      maxOutputLines: 500,
      maxDraws: 2_000,
    });
  } catch (error) {
    return {
      status: 'not-run',
      reason: `The TAC oracle could not run both versions: ${(error as Error).message}`,
      before: null,
      after: null,
    };
  }

  const beforeView = describe(before);
  const afterView = describe(after);
  if (before.status !== after.status) {
    return {
      status: 'fail',
      reason: `Status differs: before=${before.status}, after=${after.status}.`,
      before: beforeView,
      after: afterView,
    };
  }
  if (!sameJson(before.output, after.output)) {
    return {
      status: 'fail',
      reason: 'Console output differs between unoptimized and optimized IR.',
      before: beforeView,
      after: afterView,
    };
  }
  if (!sameJson(before.draws, after.draws)) {
    return {
      status: 'fail',
      reason: 'Draw commands differ between unoptimized and optimized IR.',
      before: beforeView,
      after: afterView,
    };
  }
  if (before.error?.code !== after.error?.code) {
    return {
      status: 'fail',
      reason: `Runtime error code differs: ${before.error?.code ?? 'none'} vs ${after.error?.code ?? 'none'}.`,
      before: beforeView,
      after: afterView,
    };
  }
  return {
    status: 'pass',
    reason:
      before.status === 'error'
        ? `Both versions stop with ${before.error?.code}; observable output and draws match.`
        : 'Observable output, draws and status match on the independent TAC interpreter.',
    before: beforeView,
    after: afterView,
  };
}
