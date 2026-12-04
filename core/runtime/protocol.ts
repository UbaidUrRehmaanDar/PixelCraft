import type { RuntimeDrawCommand, RuntimeHostEvent, RuntimeThrowEvent, RuntimeValue } from './host.ts';

export const RUNTIME_PROTOCOL_VERSION = 1 as const;

export interface RuntimeTraceEvent {
  frame: number;
  time: number;
  functionName: string;
  pc: number;
  opcode: string;
  registers: Array<RuntimeValue | null>;
  slots: Array<RuntimeValue | null>;
  handlers: number[];
}

export interface RuntimeError {
  code: string;
  message: string;
  value?: string;
  pc?: { functionName: string; pc: number };
  callStack?: Array<{ functionName: string; pc: number }>;
}

export interface RuntimeState {
  status: 'ok' | 'error' | 'halted';
  initialized: boolean;
  halted: boolean;
  instructions: number;
  framesPeak: number;
  frame: number;
  time: number;
  globals: Array<RuntimeValue | null>;
  canvas: { width: number; height: number };
  hasRender: boolean;
  traceTruncated: boolean;
  error: RuntimeError | null;
}

export interface RuntimeBatch {
  output: string[];
  draws: RuntimeDrawCommand[];
  events: RuntimeThrowEvent[];
  hostLog: RuntimeHostEvent[];
  droppedLines: number;
}

export interface RuntimeTraceBatch {
  events: RuntimeTraceEvent[];
  dropped: number;
  truncated: boolean;
}

export type RuntimeWorkerRequest =
  | { version: 1; type: 'start'; runId: string }
  | { version: 1; type: 'tick'; runId: string; ticks: number }
  | { version: 1; type: 'stop'; runId: string };

export type RuntimeWorkerResponse =
  | { version: 1; type: 'ready'; state: RuntimeState; batch: RuntimeBatch; trace: RuntimeTraceBatch }
  | { version: 1; type: 'tick'; state: RuntimeState; batch: RuntimeBatch; trace: RuntimeTraceBatch }
  | { version: 1; type: 'error'; message: string; state?: RuntimeState }
  | { version: 1; type: 'stopped' };

export function isRuntimeWorkerResponse(value: unknown): value is RuntimeWorkerResponse {
  if (!value || typeof value !== 'object') return false;
  const message = value as { version?: unknown; type?: unknown };
  if (message.version !== 1) return false;
  return message.type === 'ready' || message.type === 'tick' || message.type === 'error' || message.type === 'stopped';
}

export function isRuntimeBatch(value: unknown): value is RuntimeBatch {
  if (!value || typeof value !== 'object') return false;
  const batch = value as Partial<RuntimeBatch>;
  return (
    Array.isArray(batch.output) &&
    batch.output.every((line) => typeof line === 'string') &&
    Array.isArray(batch.draws) &&
    Array.isArray(batch.events) &&
    Array.isArray(batch.hostLog) &&
    typeof batch.droppedLines === 'number'
  );
}
