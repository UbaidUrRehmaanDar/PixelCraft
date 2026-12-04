import { DEFAULT_LIMITS } from '../common/limits.ts';

export type RuntimeValue = number | string | boolean;

export type RuntimeDrawCommand =
  | { op: 'clear' }
  | { op: 'fillRect'; x: number; y: number; w: number; h: number; color: string }
  | { op: 'arc'; x: number; y: number; r: number; color: string }
  | { op: 'line'; x1: number; y1: number; x2: number; y2: number; color: string }
  | { op: 'pixel'; x: number; y: number; color: string }
  | { op: 'text'; text: string; x: number; y: number; color: string };

export interface RuntimeThrowEvent {
  type: 'throw';
  value: string;
  caught: boolean;
  frame: number;
}

export interface RuntimeHostEvent {
  seq: number;
  builtin: string;
  args: RuntimeValue[];
  result?: RuntimeValue;
  frame: number;
  time: number;
  draw?: RuntimeDrawCommand;
}

export interface RuntimeHostDrain {
  output: string[];
  draws: RuntimeDrawCommand[];
  events: RuntimeThrowEvent[];
  hostLog: RuntimeHostEvent[];
  droppedLines: number;
}

export interface RuntimeHost {
  invoke(name: string, args: RuntimeValue[], context?: { frame?: number; time?: number }): RuntimeValue | undefined;
  event(event: RuntimeThrowEvent): void;
  drain(): RuntimeHostDrain;
  readonly commands: number;
  readonly lines: number;
}

export interface DeterministicHostOptions {
  maxDraws?: number;
  maxLines?: number;
  maxOutputBytes?: number;
  maxStringLength?: number;
}

/**
 * The shared host contract, implemented independently of the compiler. The
 * worker runtime has a matching fixed implementation; differential tests use
 * this one with generated JavaScript.
 */
export function createDeterministicHost(options: DeterministicHostOptions = {}): RuntimeHost {
  const maxDraws = options.maxDraws ?? DEFAULT_LIMITS.drawPerTick * 10;
  const maxLines = options.maxLines ?? DEFAULT_LIMITS.consoleLines;
  const maxOutputBytes = options.maxOutputBytes ?? Math.min(DEFAULT_LIMITS.outputBytes, 1024 * 1024);
  const maxStringLength = options.maxStringLength ?? 1024 * 1024;
  let output: string[] = [];
  let draws: RuntimeDrawCommand[] = [];
  let events: RuntimeThrowEvent[] = [];
  let hostLog: RuntimeHostEvent[] = [];
  let droppedLines = 0;
  let outputBytes = 0;
  let frame = 0;
  let time = 0;

  const fail = (code: string, message: string): never => {
    const error = new Error(message) as Error & { pcasmCode: string };
    error.pcasmCode = code;
    throw error;
  };
  const number = (name: string, args: RuntimeValue[], index: number): number => {
    const value = args[index];
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      fail('RUN004', `${name} argument ${index + 1} is not a finite number.`);
    }
    return value as number;
  };
  const color = (name: string, args: RuntimeValue[], index: number): string => {
    const value = args[index];
    if (typeof value !== 'string' || !/^#[0-9a-fA-F]{3,8}$/.test(value)) {
      fail('RUN004', `${name} color is not a valid color value.`);
    }
    return value as string;
  };
  const retain = (line: string) => {
    if (line.length > maxStringLength) fail('RUN007', `Console line exceeds ${maxStringLength} characters.`);
    const bytes = new TextEncoder().encode(line).length;
    if (bytes > maxOutputBytes) fail('RUN007', `Console output exceeds ${maxOutputBytes} bytes.`);
    output.push(line);
    outputBytes += bytes;
    while (output.length > maxLines || outputBytes > maxOutputBytes) {
      const removed = output.shift();
      if (removed === undefined) break;
      outputBytes -= new TextEncoder().encode(removed).length;
      droppedLines += 1;
    }
  };
  const pushDraw = (draw: RuntimeDrawCommand) => {
    if (draws.length >= maxDraws) fail('RUN004', `Draw command limit ${maxDraws} reached.`);
    draws.push(draw);
  };

  return {
    get commands() {
      return draws.length;
    },
    get lines() {
      return output.length;
    },
    invoke(name, args, context) {
      frame = context?.frame ?? frame;
      time = context?.time ?? time;
      let result: RuntimeValue | undefined;
      let draw: RuntimeDrawCommand | undefined;
      if (name === 'print') {
        retain(formatRuntimeValue(args[0]));
      } else if (name === 'rgb') {
        const hex = (value: number) => Math.max(0, Math.min(255, Math.trunc(value))).toString(16).padStart(2, '0');
        result = `#${hex(number(name, args, 0))}${hex(number(name, args, 1))}${hex(number(name, args, 2))}`;
      } else if (name === 'rgba') {
        const hex = (value: number) => Math.max(0, Math.min(255, Math.trunc(value))).toString(16).padStart(2, '0');
        const alpha = number(name, args, 3);
        result = `#${hex(number(name, args, 0))}${hex(number(name, args, 1))}${hex(number(name, args, 2))}${hex(
          Math.round(Math.max(0, Math.min(1, alpha)) * 255),
        )}`;
      } else if (name === 'clear') {
        draw = { op: 'clear' };
      } else if (name === 'draw_rect') {
        draw = {
          op: 'fillRect',
          x: number(name, args, 0),
          y: number(name, args, 1),
          w: number(name, args, 2),
          h: number(name, args, 3),
          color: color(name, args, 4),
        };
      } else if (name === 'draw_circle') {
        const radius = number(name, args, 2);
        if (radius < 0) fail('RUN004', 'draw_circle radius must not be negative.');
        draw = { op: 'arc', x: number(name, args, 0), y: number(name, args, 1), r: radius, color: color(name, args, 3) };
      } else if (name === 'draw_line') {
        draw = {
          op: 'line',
          x1: number(name, args, 0),
          y1: number(name, args, 1),
          x2: number(name, args, 2),
          y2: number(name, args, 3),
          color: color(name, args, 4),
        };
      } else if (name === 'draw_pixel') {
        draw = { op: 'pixel', x: number(name, args, 0), y: number(name, args, 1), color: color(name, args, 2) };
      } else if (name === 'draw_text') {
        const text = String(args[0]);
        if (text.length > maxStringLength) fail('RUN007', `draw_text exceeds ${maxStringLength} characters.`);
        draw = { op: 'text', text, x: number(name, args, 1), y: number(name, args, 2), color: color(name, args, 3) };
      } else {
        fail('RUN005', `Unknown host ${name}.`);
      }
      if (draw) pushDraw(draw);
      hostLog.push({
        seq: hostLog.length + 1,
        builtin: name,
        args,
        ...(result !== undefined ? { result } : {}),
        frame,
        time,
        ...(draw ? { draw } : {}),
      });
      return result;
    },
    event(event) {
      events.push(event);
    },
    drain() {
      const batch = { output, draws, events, hostLog, droppedLines };
      output = [];
      draws = [];
      events = [];
      hostLog = [];
      droppedLines = 0;
      return batch;
    },
  };
}

export function formatRuntimeValue(value: RuntimeValue | undefined): string {
  if (value === undefined) return '';
  if (typeof value === 'number' && Object.is(value, -0)) return '-0';
  return String(value);
}
