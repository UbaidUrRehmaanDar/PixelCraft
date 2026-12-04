import type { JsArtifact } from '../target/jsgen.ts';
import { createDeterministicHost } from './host.ts';
import type { RuntimeDrawCommand } from './host.ts';
import type { RuntimeError, RuntimeTraceBatch } from './protocol.ts';

export interface GeneratedRunResult {
  status: 'ok' | 'error';
  output: string[];
  draws: RuntimeDrawCommand[];
  droppedLines: number;
  error: RuntimeError | null;
  frame: number;
  time: number;
  instructions: number;
  framesPeak: number;
  globals: Array<number | string | boolean | null>;
  trace: RuntimeTraceBatch;
}

/**
 * Deterministic Node-side execution of the generated module for `--run-ticks`
 * and differential tests. Only a validated generated artifact is evaluated;
 * source text is never passed to Function.
 */
export function runGeneratedJavascript(
  artifact: JsArtifact,
  options: { ticks?: number; trace?: boolean } = {},
): GeneratedRunResult {
  if (artifact.status !== 'ok') throw new Error('Cannot execute an unsuccessful JavaScript artifact.');
  const factory = new Function(`${artifact.source}; return globalThis.PixelCraftCreateProgram;`) as () => (
    host: unknown,
  ) => {
    init: () => Record<string, unknown>;
    tick: () => Record<string, unknown>;
    setTrace: (enabled: boolean) => void;
    takeTrace: () => RuntimeTraceBatch;
    state: () => Record<string, unknown>;
  };
  const host = createDeterministicHost();
  const api = factory()(host);
  api.setTrace(options.trace !== false);
  let runtime: Record<string, unknown> = api.init();
  const ticks = Math.max(0, Math.min(10_000, Math.trunc(options.ticks ?? 0)));
  for (let tick = 0; tick < ticks; tick += 1) {
    runtime = api.tick();
    if (runtime.error) break;
  }
  const batch = host.drain();
  const state = (runtime.error
    ? runtime
    : {
        ...runtime,
        error: null,
      }) as {
    status?: string;
    frame?: number;
    time?: number;
    instructions?: number;
    framesPeak?: number;
    globals?: Array<number | string | boolean | null>;
    error?: RuntimeError | null;
  };
  return {
    status: state.error ? 'error' : 'ok',
    output: batch.output,
    draws: batch.draws,
    droppedLines: batch.droppedLines,
    error: state.error ?? null,
    frame: state.frame ?? 0,
    time: state.time ?? 0,
    instructions: state.instructions ?? 0,
    framesPeak: state.framesPeak ?? 0,
    globals: state.globals ?? [],
    trace: api.takeTrace(),
  };
}
