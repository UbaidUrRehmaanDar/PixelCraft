import { useCallback, useEffect, useRef, useState } from 'react';
import type { JsArtifact } from '../../core/target/jsgen.ts';
import { buildExecutionWorkerSource } from '../../core/runtime/workerSource.ts';
import { isRuntimeBatch, isRuntimeWorkerResponse } from '../../core/runtime/protocol.ts';
import type { RuntimeBatch, RuntimeError, RuntimeState, RuntimeTraceEvent } from '../../core/runtime/protocol.ts';
import type { RuntimeDrawCommand, RuntimeThrowEvent } from '../../core/runtime/host.ts';

export type ExecutionStatus = 'idle' | 'starting' | 'running' | 'paused' | 'stopped' | 'error';

export interface ExecutionState {
  status: ExecutionStatus;
  engine: 'PCASM → JS worker' | null;
  runId: string | null;
  frame: number;
  time: number;
  instructions: number;
  framesPeak: number;
  globals: RuntimeState['globals'];
  draws: RuntimeDrawCommand[];
  output: string[];
  droppedLines: number;
  trace: RuntimeTraceEvent[];
  traceTruncated: boolean;
  throwEvents: RuntimeThrowEvent[];
  error: RuntimeError | null;
  message: string;
}

const EMPTY_STATE: ExecutionState = {
  status: 'idle',
  engine: null,
  runId: null,
  frame: 0,
  time: 0,
  instructions: 0,
  framesPeak: 0,
  globals: [],
  draws: [],
  output: [],
  droppedLines: 0,
  trace: [],
  traceTruncated: false,
  throwEvents: [],
  error: null,
  message: '',
};

const MAX_LOG_LINES = 2_000;
const MAX_DRAWS = 100_000;
const MAX_TRACE = 1_500;

function appendBatch(state: ExecutionState, batch: RuntimeBatch): ExecutionState {
  let output = [...state.output, ...batch.output];
  let droppedLines = state.droppedLines + batch.droppedLines;
  if (output.length > MAX_LOG_LINES) {
    droppedLines += output.length - MAX_LOG_LINES;
    output = output.slice(-MAX_LOG_LINES);
  }
  let draws = [...state.draws];
  for (const draw of batch.draws) {
    if (draw.op === 'clear') draws = [];
    else draws.push(draw);
  }
  if (draws.length > MAX_DRAWS) draws = draws.slice(-MAX_DRAWS);
  const throwEvents = [...state.throwEvents, ...batch.events].slice(-200);
  return { ...state, output, droppedLines, draws, throwEvents };
}

function executionMessage(error: RuntimeError): string {
  return `${error.code}: ${error.message}${error.pc ? ` at ${error.pc.functionName}:${error.pc.pc}` : ''}`;
}

export function useExecution() {
  const [state, setState] = useState<ExecutionState>(EMPTY_STATE);
  const [speed, setSpeedState] = useState(1);
  const speedRef = useRef(1);
  const stateRef = useRef<ExecutionState>(EMPTY_STATE);
  const workerRef = useRef<Worker | null>(null);
  const urlRef = useRef<string | null>(null);
  const rafRef = useRef<number | null>(null);
  const artifactRef = useRef<JsArtifact | null>(null);
  const runDisplayRef = useRef<string | null>(null);
  const tokenRef = useRef(0);
  const inFlightRef = useRef(false);
  const lastTimestampRef = useRef(0);
  const debtRef = useRef(0);

  const update = useCallback((next: ExecutionState | ((current: ExecutionState) => ExecutionState)) => {
    const value = typeof next === 'function' ? next(stateRef.current) : next;
    stateRef.current = value;
    setState(value);
  }, []);

  const cancelFrame = useCallback(() => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
  }, []);

  const terminate = useCallback(() => {
    cancelFrame();
    inFlightRef.current = false;
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
    }
  }, [cancelFrame]);

  const schedule = useCallback(() => {
    if (stateRef.current.status !== 'running') return;
    cancelFrame();
    const loop = (timestamp: number) => {
      if (stateRef.current.status !== 'running' || !workerRef.current) return;
      if (!lastTimestampRef.current) lastTimestampRef.current = timestamp;
      const elapsed = Math.min(0.25, (timestamp - lastTimestampRef.current) / 1000);
      lastTimestampRef.current = timestamp;
      debtRef.current += elapsed * 60 * speedRef.current;
      if (!inFlightRef.current) {
        // One tick per message: a pause can therefore take effect after at most
        // one more frame, and the displayed counter never disagrees with the
        // worker's counter (which would break exact single-step).
        const ticks = debtRef.current >= 1 ? 1 : 0;
        if (ticks > 0) {
          debtRef.current -= ticks;
          inFlightRef.current = true;
          workerRef.current.postMessage({
            version: 1,
            type: 'tick',
            runId: String(tokenRef.current),
            ticks,
          });
        }
      } else if (debtRef.current > 10) {
        debtRef.current = 5;
      }
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
  }, [cancelFrame]);

  const applyState = useCallback(
    (runtime: RuntimeState) => {
      update((current) => ({
        ...current,
        frame: runtime.frame,
        time: runtime.time,
        instructions: runtime.instructions,
        framesPeak: runtime.framesPeak,
        globals: runtime.globals,
        traceTruncated: current.traceTruncated || runtime.traceTruncated,
        error: runtime.error,
        status: runtime.error ? 'error' : current.status,
        message: runtime.error ? executionMessage(runtime.error) : current.message,
      }));
    },
    [update],
  );

  const start = useCallback(
    (artifact: JsArtifact, runId: string) => {
      terminate();
      artifactRef.current = artifact;
      runDisplayRef.current = runId;
      tokenRef.current += 1;
      const token = tokenRef.current;
      lastTimestampRef.current = 0;
      debtRef.current = 0;
      inFlightRef.current = false;
      update({
        ...EMPTY_STATE,
        status: 'starting',
        engine: 'PCASM → JS worker',
        runId,
        output: [],
      });
      if (typeof Worker === 'undefined' || typeof URL === 'undefined') {
        update((current) => ({
          ...current,
          status: 'error',
          message: 'RUN006: This environment has no Worker or Blob URL support; execution is blocked.',
          error: { code: 'RUN006', message: 'Worker unavailable in this environment.' },
        }));
        return;
      }
      if (artifact.status !== 'ok') {
        update((current) => ({
          ...current,
          status: 'error',
          message: 'RUN006: JavaScript generation did not succeed; no worker was started.',
          error: { code: 'RUN006', message: 'No verified JavaScript artifact.' },
        }));
        return;
      }
      try {
        const url = URL.createObjectURL(
          new Blob([buildExecutionWorkerSource(artifact)], { type: 'text/javascript' }),
        );
        const worker = new Worker(url);
        workerRef.current = worker;
        urlRef.current = url;
        worker.onerror = (event) => {
          update((current) => ({
            ...current,
            status: 'error',
            message: `RUN006: Worker failed: ${event.message || 'unknown error'}`,
            error: { code: 'RUN006', message: event.message || 'unknown worker error' },
          }));
          terminate();
        };
        worker.onmessage = (event: MessageEvent<unknown>) => {
          const message = event.data;
          if (!isRuntimeWorkerResponse(message)) return;
          if (message.type === 'error') {
            update((current) => ({
              ...current,
              status: 'error',
              message: `RUN006: ${message.message}`,
              error: { code: 'RUN006', message: message.message },
            }));
            terminate();
            return;
          }
          if (message.type === 'stopped') return;
          inFlightRef.current = false;
          if (!isRuntimeBatch(message.batch) || !message.state) {
            update((current) => ({
              ...current,
              status: 'error',
              message: 'RUN006: Worker returned an invalid batch.',
              error: { code: 'RUN006', message: 'Invalid runtime batch schema.' },
            }));
            terminate();
            return;
          }
          update((current) => {
            const withBatch = appendBatch(current, message.batch as RuntimeBatch);
            const combinedTrace = [...withBatch.trace, ...message.trace.events];
            const droppedByUi = combinedTrace.length > MAX_TRACE;
            return {
              ...withBatch,
              trace: combinedTrace.slice(-MAX_TRACE),
              traceTruncated:
                withBatch.traceTruncated || Boolean(message.trace.truncated) || droppedByUi,
            };
          });
          applyState(message.state);
          if (message.state.error) {
            terminate();
            update((current) => ({ ...current, status: 'error' }));
            return;
          }
          if (message.type === 'ready') {
            update((current) => ({ ...current, status: 'running', message: '' }));
            lastTimestampRef.current = 0;
            schedule();
          }
        };
        worker.postMessage({ version: 1, type: 'start', runId: String(token) });
      } catch (error) {
        update((current) => ({
          ...current,
          status: 'error',
          message: `RUN006: Could not start execution worker: ${(error as Error).message}`,
          error: { code: 'RUN006', message: (error as Error).message },
        }));
        terminate();
      }
    },
    [applyState, schedule, terminate, update],
  );

  const pause = useCallback(() => {
    cancelFrame();
    if (stateRef.current.status === 'running') {
      update((current) => ({ ...current, status: 'paused' }));
    }
  }, [cancelFrame, update]);

  const resume = useCallback(() => {
    if (stateRef.current.status !== 'paused') return;
    update((current) => ({ ...current, status: 'running', message: '' }));
    lastTimestampRef.current = 0;
    debtRef.current = 0;
    schedule();
  }, [schedule, update]);

  const step = useCallback(() => {
    cancelFrame();
    if (!workerRef.current) return;
    if (stateRef.current.status === 'running' || stateRef.current.status === 'starting') {
      update((current) => ({ ...current, status: 'paused' }));
    }
    if (stateRef.current.status === 'error') return;
    inFlightRef.current = true;
    workerRef.current.postMessage({
      version: 1,
      type: 'tick',
      runId: String(tokenRef.current),
      ticks: 1,
    });
  }, [cancelFrame, update]);

  const stop = useCallback(() => {
    terminate();
    update((current) =>
      current.status === 'idle'
        ? current
        : { ...current, status: 'stopped', message: 'Execution stopped; the last completed frame is preserved.' },
    );
  }, [terminate, update]);

  const restart = useCallback(() => {
    if (artifactRef.current && runDisplayRef.current) start(artifactRef.current, runDisplayRef.current);
  }, [start]);

  const clear = useCallback(() => {
    terminate();
    update(EMPTY_STATE);
  }, [terminate, update]);

  const clearLog = useCallback(() => {
    update((current) => ({ ...current, output: [], droppedLines: 0 }));
  }, [update]);

  const setSpeed = useCallback((value: number) => {
    const next = value === 2 || value === 4 ? value : 1;
    speedRef.current = next;
    setSpeedState(next);
  }, []);

  useEffect(() => () => terminate(), [terminate]);

  return { state, start, pause, resume, step, stop, restart, clear, clearLog, setSpeed, speed };
}
