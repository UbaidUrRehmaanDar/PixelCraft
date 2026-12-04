import { DEFAULT_LIMITS } from '../common/limits.ts';
import type { Span } from '../common/span.ts';
import {
  instructionText,
  type IRFunction,
  type IRProgram,
  type Operand,
  type TacInstruction,
} from './tac.ts';

export type RuntimeValue = number | string | boolean;

export type TacDrawCommand =
  | { op: 'clear' }
  | { op: 'fillRect'; x: number; y: number; w: number; h: number; color: string }
  | { op: 'arc'; x: number; y: number; r: number; color: string }
  | { op: 'line'; x1: number; y1: number; x2: number; y2: number; color: string }
  | { op: 'pixel'; x: number; y: number; color: string }
  | { op: 'text'; text: string; x: number; y: number; color: string };

export interface HostEvent {
  seq: number;
  builtin: string;
  args: RuntimeValue[];
  result?: RuntimeValue;
  frame: number;
  time: number;
  draw?: TacDrawCommand;
}

export interface TacTraceStep {
  seq: number;
  functionId: string;
  functionName: string;
  pc: number;
  instructionId: string;
  op: string;
  text: string;
  span: Span;
  frame: number;
  time: number;
}

export interface TacInterpreterOptions {
  maxSteps?: number;
  callDepth?: number;
  traceLimit?: number;
  renderTicks?: number;
  maxOutputLines?: number;
  maxDraws?: number;
}

export interface TacRuntimeFailure {
  code: 'RUN001' | 'RUN002' | 'RUN003' | 'RUN004' | 'RUN005' | 'RUN007';
  message: string;
  span?: Span;
  functionId?: string;
  callStack: string[];
}

export interface TacRunResult {
  status: 'ok' | 'error';
  output: string[];
  draws: TacDrawCommand[];
  hostLog: HostEvent[];
  steps: TacTraceStep[];
  error?: TacRuntimeFailure;
  instructions: number;
  framesPeak: number;
  finalFrame: number;
  finalTime: number;
  globals: Record<string, RuntimeValue>;
  traceTruncated: boolean;
}

interface Frame {
  function: IRFunction;
  slots: Map<string, RuntimeValue>;
  temps: Map<string, RuntimeValue>;
  handlers: string[];
  pendingException: RuntimeValue | undefined;
}

class ThrownValue extends Error {
  readonly value: RuntimeValue;
  readonly span?: Span;
  readonly stackTrace: string[];
  constructor(value: RuntimeValue, span: Span | undefined, stackTrace: string[]) {
    super(`Uncaught user throw ${JSON.stringify(value)}`);
    this.value = value;
    this.span = span;
    this.stackTrace = stackTrace;
  }
}

class RuntimeFault extends Error {
  readonly code: TacRuntimeFailure['code'];
  readonly span?: Span;
  readonly functionId?: string;
  readonly stackTrace: string[];
  constructor(
    code: TacRuntimeFailure['code'],
    message: string,
    span: Span | undefined,
    functionId: string | undefined,
    stackTrace: string[],
  ) {
    super(message);
    this.code = code;
    this.span = span;
    this.functionId = functionId;
    this.stackTrace = stackTrace;
  }
}

export function runTac(program: IRProgram, options: TacInterpreterOptions = {}): TacRunResult {
  return new Interpreter(program, options).run();
}

class Interpreter {
  readonly #program: IRProgram;
  readonly #maxSteps: number;
  readonly #maxDepth: number;
  readonly #traceLimit: number;
  readonly #renderTicks: number;
  readonly #maxOutputLines: number;
  readonly #maxDraws: number;
  readonly #functions = new Map<string, IRFunction>();
  readonly #labels = new Map<string, Map<string, number>>();
  readonly #frames: Frame[] = [];
  readonly #globals = new Map<string, RuntimeValue>();
  readonly #output: string[] = [];
  readonly #draws: TacDrawCommand[] = [];
  readonly #hostLog: HostEvent[] = [];
  readonly #steps: TacTraceStep[] = [];
  #budget = 0;
  #framesPeak = 0;
  #traceTruncated = false;
  #currentFrame = 0;
  #time = 0;

  constructor(program: IRProgram, options: TacInterpreterOptions) {
    this.#program = program;
    this.#maxSteps = options.maxSteps ?? DEFAULT_LIMITS.instructionBudget;
    this.#maxDepth = options.callDepth ?? DEFAULT_LIMITS.callDepth;
    this.#traceLimit = options.traceLimit ?? 2000;
    this.#renderTicks = options.renderTicks ?? 0;
    this.#maxOutputLines = options.maxOutputLines ?? DEFAULT_LIMITS.consoleLines;
    this.#maxDraws = options.maxDraws ?? DEFAULT_LIMITS.drawPerTick * 10;
    for (const fn of program.functions) {
      this.#functions.set(fn.id, fn);
      const labels = new Map<string, number>();
      fn.instructions.forEach((instruction, index) => {
        if (instruction.op === 'LABEL') labels.set(instruction.label, index);
      });
      this.#labels.set(fn.id, labels);
    }
  }

  run(): TacRunResult {
    let error: TacRuntimeFailure | undefined;
    try {
      const init = this.#functions.get(this.#program.initId);
      if (!init) throw new RuntimeFault('RUN005', 'Missing __init function', undefined, this.#program.initId, []);
      this.#executeFunction(init, []);
      if (this.#renderTicks > 0 && this.#program.renderId) {
        const render = this.#functions.get(this.#program.renderId);
        if (render) {
          for (let tick = 0; tick < this.#renderTicks; tick += 1) {
            this.#executeFunction(render, []);
            this.#currentFrame += 1;
            this.#time = this.#currentFrame / 60;
          }
        }
      }
    } catch (caught) {
      if (caught instanceof RuntimeFault) {
        error = {
          code: caught.code,
          message: caught.message,
          ...(caught.span ? { span: caught.span } : {}),
          ...(caught.functionId ? { functionId: caught.functionId } : {}),
          callStack: caught.stackTrace,
        };
      } else if (caught instanceof ThrownValue) {
        error = {
          code: 'RUN001',
          message: `Uncaught user throw: ${formatValue(caught.value)}`,
          ...(caught.span ? { span: caught.span } : {}),
          callStack: caught.stackTrace,
        };
      } else {
        error = {
          code: 'RUN005',
          message: `Invalid runtime state: ${(caught as Error).message}`,
          callStack: this.#frames.map((frame) => frame.function.id),
        };
      }
    }
    return {
      status: error ? 'error' : 'ok',
      output: this.#output,
      draws: this.#draws,
      hostLog: this.#hostLog,
      steps: this.#steps,
      ...(error ? { error } : {}),
      instructions: this.#budget,
      framesPeak: this.#framesPeak,
      finalFrame: this.#currentFrame,
      finalTime: this.#time,
      globals: Object.fromEntries(this.#globals),
      traceTruncated: this.#traceTruncated,
    };
  }

  #callStack(): string[] {
    return this.#frames.map((frame) => frame.function.name);
  }

  #executeFunction(fn: IRFunction, args: RuntimeValue[]): RuntimeValue | undefined {
    if (this.#frames.length >= this.#maxDepth) {
      throw new RuntimeFault(
        'RUN003',
        `Call depth ${this.#maxDepth} exceeded in ${fn.name}`,
        undefined,
        fn.id,
        this.#callStack(),
      );
    }
    const frame: Frame = {
      function: fn,
      slots: new Map(),
      temps: new Map(),
      handlers: [],
      pendingException: undefined,
    };
    fn.params.forEach((param, index) => frame.slots.set(param.id, args[index] ?? 0));
    this.#frames.push(frame);
    this.#framesPeak = Math.max(this.#framesPeak, this.#frames.length);
    let pc = 0;

    try {
      while (pc < fn.instructions.length) {
        this.#budget += 1;
        if (this.#budget > this.#maxSteps) {
          throw new RuntimeFault(
            'RUN002',
            `Instruction budget ${this.#maxSteps} exhausted`,
            fn.instructions[pc]?.span,
            fn.id,
            this.#callStack(),
          );
        }
        const instruction = fn.instructions[pc];
        this.#trace(fn, pc, instruction);
        switch (instruction.op) {
          case 'CONST':
            frame.temps.set(instruction.dst.id, instruction.src.value);
            pc += 1;
            break;
          case 'MOVE':
            frame.temps.set(instruction.dst.id, this.#read(instruction.src, frame));
            pc += 1;
            break;
          case 'LOAD_SLOT': {
            const value = this.#readSlot(instruction.slot.id, instruction.slot.storage, frame, instruction.span);
            frame.temps.set(instruction.dst.id, value);
            pc += 1;
            break;
          }
          case 'STORE_SLOT':
            this.#writeSlot(
              instruction.slot.id,
              instruction.slot.storage,
              frame,
              this.#read(instruction.src, frame),
              instruction.span,
            );
            pc += 1;
            break;
          case 'BIN': {
            const left = this.#read(instruction.left, frame);
            const right = this.#read(instruction.right, frame);
            frame.temps.set(instruction.dst.id, applyBinary(instruction.operator, left, right));
            pc += 1;
            break;
          }
          case 'UN': {
            const value = this.#read(instruction.operand, frame);
            frame.temps.set(instruction.dst.id, applyUnary(instruction.operator, value));
            pc += 1;
            break;
          }
          case 'READ_TICK':
            frame.temps.set(
              instruction.dst.id,
              instruction.which === 'frame' ? this.#currentFrame : this.#time,
            );
            pc += 1;
            break;
          case 'LABEL':
            pc += 1;
            break;
          case 'JMP':
            pc = this.#labelPc(fn, instruction.target, instruction.span);
            break;
          case 'BR_TRUE':
            pc = truthy(this.#read(instruction.cond, frame))
              ? this.#labelPc(fn, instruction.target, instruction.span)
              : pc + 1;
            break;
          case 'BR_FALSE':
            pc = !truthy(this.#read(instruction.cond, frame))
              ? this.#labelPc(fn, instruction.target, instruction.span)
              : pc + 1;
            break;
          case 'CALL': {
            const target = this.#functions.get(instruction.functionId);
            if (!target) {
              throw new RuntimeFault(
                'RUN005',
                `Missing function ${instruction.functionId}`,
                instruction.span,
                fn.id,
                this.#callStack(),
              );
            }
            const values = instruction.args.map((arg) => this.#read(arg, frame));
            try {
              const result = this.#executeFunction(target, values);
              if (instruction.dst) frame.temps.set(instruction.dst.id, result ?? 0);
              pc += 1;
            } catch (caught) {
              if (caught instanceof ThrownValue && frame.handlers.length > 0) {
                const handler = frame.handlers.pop() as string;
                frame.pendingException = caught.value;
                pc = this.#labelPc(fn, handler, instruction.span);
              } else {
                throw caught;
              }
            }
            break;
          }
          case 'HOST': {
            const values = instruction.args.map((arg) => this.#read(arg, frame));
            const result = this.#host(instruction, values, frame, instruction.span);
            if (instruction.dst) frame.temps.set(instruction.dst.id, result ?? 0);
            pc += 1;
            break;
          }
          case 'RET':
            return instruction.value ? this.#read(instruction.value, frame) : undefined;
          case 'PUSH_HANDLER':
            frame.handlers.push(instruction.target);
            pc += 1;
            break;
          case 'POP_HANDLER':
            if (frame.handlers.length === 0) {
              throw new RuntimeFault(
                'RUN005',
                'Handler stack underflow',
                instruction.span,
                fn.id,
                this.#callStack(),
              );
            }
            frame.handlers.pop();
            pc += 1;
            break;
          case 'GET_EXCEPTION':
            if (frame.pendingException === undefined) {
              throw new RuntimeFault(
                'RUN005',
                'No pending exception in catch',
                instruction.span,
                fn.id,
                this.#callStack(),
              );
            }
            frame.temps.set(instruction.dst.id, frame.pendingException);
            frame.pendingException = undefined;
            pc += 1;
            break;
          case 'THROW': {
            const value = this.#read(instruction.value, frame);
            if (frame.handlers.length > 0) {
              const handler = frame.handlers.pop() as string;
              frame.pendingException = value;
              pc = this.#labelPc(fn, handler, instruction.span);
            } else {
              throw new ThrownValue(value, instruction.span, this.#callStack());
            }
            break;
          }
          default:
            throw new RuntimeFault(
              'RUN005',
              'Unknown TAC opcode',
              undefined,
              fn.id,
              this.#callStack(),
            );
        }
      }
    } finally {
      this.#frames.pop();
    }
    return undefined;
  }

  #trace(fn: IRFunction, pc: number, instruction: TacInstruction): void {
    if (this.#steps.length >= this.#traceLimit) {
      this.#traceTruncated = true;
      return;
    }
    this.#steps.push({
      seq: this.#budget,
      functionId: fn.id,
      functionName: fn.name,
      pc,
      instructionId: instruction.id,
      op: instruction.op,
      text: instructionText(instruction),
      span: instruction.span,
      frame: this.#currentFrame,
      time: this.#time,
    });
  }

  #labelPc(fn: IRFunction, label: string, span: Span): number {
    const pc = this.#labels.get(fn.id)?.get(label);
    if (pc === undefined) {
      throw new RuntimeFault('RUN005', `Missing label ${label} in ${fn.name}`, span, fn.id, this.#callStack());
    }
    return pc;
  }

  #read(operand: Operand, frame: Frame): RuntimeValue {
    if (operand.kind === 'imm') return operand.value;
    if (operand.kind === 'slot') {
      return this.#readSlot(operand.slot.id, operand.slot.storage, frame, undefined);
    }
    const value = frame.temps.get(operand.id);
    if (value === undefined) {
      throw new RuntimeFault(
        'RUN005',
        `Temp ${operand.id} has no value`,
        undefined,
        frame.function.id,
        this.#callStack(),
      );
    }
    return value;
  }

  #readSlot(
    id: string,
    storage: 'global' | 'local' | 'parameter',
    frame: Frame,
    span: Span | undefined,
  ): RuntimeValue {
    const value = storage === 'global' ? this.#globals.get(id) : frame.slots.get(id);
    if (value === undefined) {
      throw new RuntimeFault(
        'RUN005',
        `Slot ${id} has no value`,
        span,
        frame.function.id,
        this.#callStack(),
      );
    }
    return value;
  }

  #writeSlot(
    id: string,
    storage: 'global' | 'local' | 'parameter',
    frame: Frame,
    value: RuntimeValue,
    span?: Span,
  ): void {
    if (storage === 'global') {
      this.#globals.set(id, value);
    } else {
      if (!frame.slots.has(id) && storage === 'parameter') {
        throw new RuntimeFault('RUN005', `Unknown parameter slot ${id}`, span, frame.function.id, this.#callStack());
      }
      frame.slots.set(id, value);
    }
  }

  #host(
    instruction: Extract<TacInstruction, { op: 'HOST' }>,
    args: RuntimeValue[],
    frame: Frame,
    span: Span,
  ): RuntimeValue | undefined {
    const seq = this.#hostLog.length + 1;
    const draw = this.#hostDraw(instruction.builtin, args, frame, span);
    if (draw) {
      this.#draws.push(draw.drawing);
    }
    let result: RuntimeValue | undefined;
    if (instruction.builtin === 'print') {
      if (this.#output.length >= this.#maxOutputLines) {
        throw new RuntimeFault('RUN007', `Console line limit ${this.#maxOutputLines} reached`, span, frame.function.id, this.#callStack());
      }
      this.#output.push(formatValue(args[0]));
    } else if (instruction.builtin === 'rgb') {
      result = rgb(args);
    } else if (instruction.builtin === 'rgba') {
      result = rgba(args);
    }
    this.#hostLog.push({
      seq,
      builtin: instruction.builtin,
      args,
      ...(result !== undefined ? { result } : {}),
      frame: this.#currentFrame,
      time: this.#time,
      ...(draw ? { draw: draw.drawing } : {}),
    });
    return result;
  }

  #hostDraw(
    builtin: string,
    args: RuntimeValue[],
    frame: Frame,
    span: Span,
  ): { drawing: TacDrawCommand } | null {
    if (this.#draws.length >= this.#maxDraws) {
      throw new RuntimeFault('RUN004', `Draw command limit ${this.#maxDraws} reached`, span, frame.function.id, this.#callStack());
    }
    const number = (index: number): number => {
      const value = args[index];
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        throw new RuntimeFault('RUN004', `${builtin} argument ${index + 1} is not a finite number`, span, frame.function.id, this.#callStack());
      }
      return value;
    };
    const color = (index: number): string => {
      const value = args[index];
      if (typeof value !== 'string') {
        throw new RuntimeFault('RUN004', `${builtin} color is not a color value`, span, frame.function.id, this.#callStack());
      }
      return value;
    };
    switch (builtin) {
      case 'clear':
        return { drawing: { op: 'clear' } };
      case 'draw_rect':
        return { drawing: { op: 'fillRect', x: number(0), y: number(1), w: number(2), h: number(3), color: color(4) } };
      case 'draw_circle': {
        const radius = number(2);
        if (radius < 0) {
          throw new RuntimeFault('RUN004', 'draw_circle radius must not be negative', span, frame.function.id, this.#callStack());
        }
        return { drawing: { op: 'arc', x: number(0), y: number(1), r: radius, color: color(3) } };
      }
      case 'draw_line':
        return { drawing: { op: 'line', x1: number(0), y1: number(1), x2: number(2), y2: number(3), color: color(4) } };
      case 'draw_pixel':
        return { drawing: { op: 'pixel', x: number(0), y: number(1), color: color(2) } };
      case 'draw_text':
        return { drawing: { op: 'text', text: String(args[0]), x: number(1), y: number(2), color: color(3) } };
      default:
        return null;
    }
  }
}

function truthy(value: RuntimeValue): boolean {
  return typeof value === 'boolean' ? value : Boolean(value);
}

function applyUnary(operator: string, value: RuntimeValue): RuntimeValue {
  if (operator === '!') return !truthy(value);
  return -Number(value);
}

function applyBinary(operator: string, left: RuntimeValue, right: RuntimeValue): RuntimeValue {
  switch (operator) {
    case '+':
      if (typeof left === 'string' && typeof right === 'string') return left + right;
      return Number(left) + Number(right);
    case '-':
      return Number(left) - Number(right);
    case '*':
      return Number(left) * Number(right);
    case '/':
      return Number(left) / Number(right);
    case '%':
      return Number(left) % Number(right);
    case '==':
      return left === right;
    case '!=':
      return left !== right;
    case '<':
      return Number(left) < Number(right);
    case '<=':
      return Number(left) <= Number(right);
    case '>':
      return Number(left) > Number(right);
    case '>=':
      return Number(left) >= Number(right);
    case '&&':
      return truthy(left) && truthy(right);
    case '||':
      return truthy(left) || truthy(right);
    default:
      return 0;
  }
}

function formatValue(value: RuntimeValue | undefined): string {
  if (value === undefined) return 'void';
  if (typeof value === 'string') return value;
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (Object.is(value, -0)) return '-0';
  return String(value);
}

function clampByte(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(255, Math.trunc(value)));
}

function hexByte(value: number): string {
  return clampByte(value).toString(16).padStart(2, '0');
}

function rgb(args: RuntimeValue[]): string {
  return `#${hexByte(Number(args[0]))}${hexByte(Number(args[1]))}${hexByte(Number(args[2]))}`;
}

function rgba(args: RuntimeValue[]): string {
  const alpha = Number.isFinite(Number(args[3])) ? Math.max(0, Math.min(1, Number(args[3]))) : 0;
  return `${rgb(args)}${hexByte(Math.round(alpha * 255))}`;
}
