import { DEFAULT_LIMITS } from '../common/limits.ts';
import type { HostEvent, RuntimeValue, TacDrawCommand } from '../icg/interpreter.ts';
import type { AsmFunction, AsmInstruction, AsmOperand, AssembledProgram } from './asmModel.ts';
import type { SemanticType } from '../semantic/types.ts';

export interface VmOptions {
  maxSteps?: number;
  callDepth?: number;
  traceLimit?: number;
  renderTicks?: number;
  maxOutputLines?: number;
  maxDraws?: number;
}

export interface VmTraceStep {
  seq: number;
  functionName: string;
  pc: number;
  opcode: string;
  line: number;
  registers: Array<RuntimeValue | undefined>;
  slots: Array<RuntimeValue | undefined>;
  globals: Array<RuntimeValue | undefined>;
  frame: number;
  time: number;
  handlerDepth: number;
  pendingException: RuntimeValue | undefined;
}

export interface VmFailure {
  code: 'RUN001' | 'RUN002' | 'RUN003' | 'RUN004' | 'RUN005' | 'RUN007';
  message: string;
  functionName?: string;
  pc?: number;
  callStack: string[];
}

export interface VmRunResult {
  status: 'ok' | 'error';
  output: string[];
  draws: TacDrawCommand[];
  hostLog: HostEvent[];
  steps: VmTraceStep[];
  error?: VmFailure;
  instructions: number;
  framesPeak: number;
  finalFrame: number;
  finalTime: number;
  globals: Record<string, RuntimeValue>;
  traceTruncated: boolean;
}

interface VmFrame {
  fn: AsmFunction;
  pc: number;
  regs: Array<RuntimeValue | undefined>;
  slots: Array<RuntimeValue | undefined>;
  handlers: number[];
  pendingException: RuntimeValue | undefined;
  returnRegister: number | null;
  caller: VmFrame | null;
}

class VmFault extends Error {
  readonly code: VmFailure['code'];
  constructor(code: VmFailure['code'], message: string) {
    super(message);
    this.code = code;
  }
}

class VmThrow extends Error {
  readonly value: RuntimeValue;
  constructor(value: RuntimeValue) {
    super(`Uncaught user throw ${JSON.stringify(value)}`);
    this.value = value;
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

function truthy(value: RuntimeValue): boolean {
  return typeof value === 'boolean' ? value : Boolean(value);
}

class PixelVm {
  readonly #program: AssembledProgram;
  readonly #maxSteps: number;
  readonly #maxDepth: number;
  readonly #traceLimit: number;
  readonly #renderTicks: number;
  readonly #maxOutputLines: number;
  readonly #maxDraws: number;
  readonly #functions = new Map<string, AsmFunction>();
  readonly #constants = new Map<string, RuntimeValue>();
  readonly #globals: Array<RuntimeValue | undefined> = [];
  readonly #output: string[] = [];
  readonly #draws: TacDrawCommand[] = [];
  readonly #hostLog: HostEvent[] = [];
  readonly #steps: VmTraceStep[] = [];
  #frames: VmFrame[] = [];
  #budget = 0;
  #framesPeak = 0;
  #traceTruncated = false;
  #currentFrame = 0;
  #time = 0;

  constructor(program: AssembledProgram, options: VmOptions) {
    this.#program = program;
    this.#maxSteps = options.maxSteps ?? DEFAULT_LIMITS.instructionBudget;
    this.#maxDepth = options.callDepth ?? DEFAULT_LIMITS.callDepth;
    this.#traceLimit = options.traceLimit ?? 2000;
    this.#renderTicks = options.renderTicks ?? 0;
    this.#maxOutputLines = options.maxOutputLines ?? DEFAULT_LIMITS.consoleLines;
    this.#maxDraws = options.maxDraws ?? DEFAULT_LIMITS.drawPerTick * 10;
    for (const fn of program.functions) this.#functions.set(fn.name, fn);
    for (const constant of program.constants) this.#constants.set(constant.id, constant.value);
    this.#globals = program.globals.map(() => undefined);
  }

  run(): VmRunResult {
    let error: VmFailure | undefined;
    try {
      const entry = this.#functions.get(this.#program.entry);
      if (!entry) throw new VmFault('RUN005', `Entry ${this.#program.entry} is missing.`);
      this.#execute(entry, []);
      if (this.#renderTicks > 0 && this.#program.render) {
        const render = this.#functions.get(this.#program.render);
        if (render) {
          for (let tick = 0; tick < this.#renderTicks; tick += 1) {
            this.#execute(render, []);
            this.#currentFrame += 1;
            this.#time = this.#currentFrame / 60;
          }
        }
      }
    } catch (caught) {
      if (caught instanceof VmFault) {
        error = { code: caught.code, message: caught.message, callStack: this.#callStack() };
      } else if (caught instanceof VmThrow) {
        error = {
          code: 'RUN001',
          message: `Uncaught user throw: ${formatValue(caught.value)}`,
          callStack: this.#callStack(),
        };
      } else {
        error = {
          code: 'RUN005',
          message: `Invalid VM state: ${(caught as Error).message}`,
          callStack: this.#callStack(),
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
      globals: Object.fromEntries(this.#program.globals.map((global, index) => [global.index, this.#globals[index]])) as Record<string, RuntimeValue>,
      traceTruncated: this.#traceTruncated,
    };
  }

  #callStack(): string[] {
    return this.#frames.map((frame) => frame.fn.name);
  }

  #execute(fn: AsmFunction, args: RuntimeValue[]): RuntimeValue | undefined {
    if (this.#frames.length >= this.#maxDepth) {
      throw new VmFault('RUN003', `Call depth ${this.#maxDepth} exceeded in ${fn.name}.`);
    }
    const frame: VmFrame = {
      fn,
      pc: 0,
      regs: new Array(8).fill(undefined),
      slots: fn.slots.map(() => undefined),
      handlers: [],
      pendingException: undefined,
      returnRegister: null,
      caller: this.#frames[this.#frames.length - 1] ?? null,
    };
    fn.params.forEach((_type, index) => {
      frame.slots[index] = args[index];
    });
    this.#frames.push(frame);
    this.#framesPeak = Math.max(this.#framesPeak, this.#frames.length);
    let result: RuntimeValue | undefined;
    while (frame.pc < fn.instructions.length) {
      const instruction = fn.instructions[frame.pc];
      if (!instruction) throw new VmFault('RUN005', `PC ${frame.pc} is outside ${fn.name}.`);
      if (this.#budget >= this.#maxSteps) {
        throw new VmFault('RUN002', `Instruction budget ${this.#maxSteps} reached in ${fn.name}.`);
      }
      this.#budget += 1;
      const pcBefore = frame.pc;
      frame.pc += 1;
      if (this.#steps.length < this.#traceLimit) {
        this.#steps.push({
          seq: this.#budget,
          functionName: fn.name,
          pc: pcBefore,
          opcode: instruction.opcode,
          line: instruction.line,
          registers: [...frame.regs],
          slots: [...frame.slots],
          globals: [...this.#globals],
          frame: this.#currentFrame,
          time: this.#time,
          handlerDepth: frame.handlers.length,
          pendingException: frame.pendingException,
        });
      } else {
        this.#traceTruncated = true;
      }
      const done = this.#step(frame, instruction);
      if (done) {
        result = done.value;
        break;
      }
      if (this.#frames[this.#frames.length - 1] !== frame) {
        // A throw unwound this frame into an enclosing catch.
        break;
      }
    }
    return result;
  }

  #read(frame: VmFrame, operand: AsmOperand): RuntimeValue {
    if (operand.kind === 'register') {
      const value = frame.regs[Number(operand.register.slice(1))];
      if (value === undefined) throw new VmFault('RUN005', `Register ${operand.register} is undefined.`);
      return value;
    }
    if (operand.kind === 'global') {
      const value = this.#globals[operand.index];
      if (value === undefined) throw new VmFault('RUN005', `Global G${operand.index} is undefined.`);
      return value;
    }
    if (operand.kind === 'slot') {
      const value = frame.slots[operand.index];
      if (value === undefined) throw new VmFault('RUN005', `Slot S${operand.index} is undefined.`);
      return value;
    }
    const value = this.#constants.get(operand.id);
    if (value === undefined) throw new VmFault('RUN005', `Constant ${operand.id} is undefined.`);
    return value;
  }

  #write(frame: VmFrame, operand: AsmOperand, value: RuntimeValue): void {
    if (operand.kind === 'register') {
      frame.regs[Number(operand.register.slice(1))] = value;
      return;
    }
    throw new VmFault('RUN005', 'Only a register may be a destination.');
  }

  #number(frame: VmFrame, operand: AsmOperand): number {
    const value = this.#read(frame, operand);
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      throw new VmFault('RUN004', `Expected a finite number, got ${formatValue(value)}.`);
    }
    return value;
  }

  #step(frame: VmFrame, instruction: AsmInstruction): { value: RuntimeValue | undefined } | null {
    const op = instruction.opcode;
    const operands = instruction.operands;
    if (op === 'LDI') {
      this.#write(frame, operands[0] as AsmOperand, this.#read(frame, operands[1] as AsmOperand));
    } else if (op === 'MOV') {
      this.#write(frame, operands[0] as AsmOperand, this.#read(frame, operands[1] as AsmOperand));
    } else if (op === 'LDG' || op === 'LDS') {
      this.#write(frame, operands[0] as AsmOperand, this.#read(frame, operands[1] as AsmOperand));
    } else if (op === 'STG' || op === 'STS') {
      const value = this.#read(frame, operands[1] as AsmOperand);
      const target = operands[0] as AsmOperand;
      if (target.kind === 'global') this.#globals[target.index] = value;
      else if (target.kind === 'slot') frame.slots[target.index] = value;
      else throw new VmFault('RUN005', 'Store target is not a slot or global.');
    } else if (op === 'WIDEN') {
      this.#write(frame, operands[0] as AsmOperand, this.#number(frame, operands[1] as AsmOperand));
    } else if (op === 'ADD.i' || op === 'ADD.f' || op === 'SUB.i' || op === 'SUB.f' || op === 'MUL.i' || op === 'MUL.f' || op === 'DIV.f' || op === 'MOD.i') {
      const left = this.#number(frame, operands[1] as AsmOperand);
      const right = this.#number(frame, operands[2] as AsmOperand);
      let result: number;
      if (op === 'ADD.i' || op === 'ADD.f') result = left + right;
      else if (op === 'SUB.i' || op === 'SUB.f') result = left - right;
      else if (op === 'MUL.i' || op === 'MUL.f') result = left * right;
      else if (op === 'DIV.f') result = left / right;
      else result = left % right;
      this.#write(frame, operands[0] as AsmOperand, result);
    } else if (op === 'CONCAT.s') {
      const left = this.#read(frame, operands[1] as AsmOperand);
      const right = this.#read(frame, operands[2] as AsmOperand);
      this.#write(frame, operands[0] as AsmOperand, String(left) + String(right));
    } else if (op === 'NEG.i' || op === 'NEG.f') {
      this.#write(frame, operands[0] as AsmOperand, -this.#number(frame, operands[1] as AsmOperand));
    } else if (op === 'NOT.b') {
      this.#write(frame, operands[0] as AsmOperand, !truthy(this.#read(frame, operands[1] as AsmOperand)));
    } else if (op === 'EQ.b' || op === 'NE.b' || op === 'LT.b' || op === 'LE.b' || op === 'GT.b' || op === 'GE.b') {
      const left = this.#read(frame, operands[1] as AsmOperand);
      const right = this.#read(frame, operands[2] as AsmOperand);
      const result =
        op === 'EQ.b' ? left === right
          : op === 'NE.b' ? left !== right
            : op === 'LT.b' ? Number(left) < Number(right)
              : op === 'LE.b' ? Number(left) <= Number(right)
                : op === 'GT.b' ? Number(left) > Number(right)
                  : Number(left) >= Number(right);
      this.#write(frame, operands[0] as AsmOperand, result);
    } else if (op === 'JMP') {
      frame.pc = instruction.targetPc ?? frame.pc;
    } else if (op === 'JZ' || op === 'JNZ') {
      const condition = truthy(this.#read(frame, operands[0] as AsmOperand));
      if ((op === 'JZ' && !condition) || (op === 'JNZ' && condition)) {
        frame.pc = instruction.targetPc ?? frame.pc;
      }
    } else if (op === 'CALL' || op === 'CALLV') {
      const callee = this.#functions.get(instruction.name ?? '');
      if (!callee) throw new VmFault('RUN005', `CALL target ${instruction.name} is missing.`);
      const args = instruction.args.map((arg) => this.#read(frame, arg));
      const result = this.#execute(callee, args);
      if (op === 'CALL' && instruction.dest) {
        this.#write(frame, instruction.dest, result ?? 0);
      }
    } else if (op === 'RET') {
      const value = this.#read(frame, operands[0] as AsmOperand);
      return this.#return(frame, value);
    } else if (op === 'RETV') {
      return this.#return(frame, undefined);
    } else if (op === 'HOST' || op === 'HOSTV') {
      const args = instruction.args.map((arg) => this.#read(frame, arg));
      const result = this.#host(instruction.name ?? '', args, frame);
      if (op === 'HOST' && instruction.dest) {
        this.#write(frame, instruction.dest, result ?? 0);
      }
    } else if (op === 'READ_FRAME') {
      this.#write(frame, operands[0] as AsmOperand, this.#currentFrame);
    } else if (op === 'READ_TIME') {
      this.#write(frame, operands[0] as AsmOperand, this.#time);
    } else if (op === 'PUSH_H') {
      if (instruction.targetPc === null) throw new VmFault('RUN005', 'PUSH_H has no target.');
      frame.handlers.push(instruction.targetPc);
    } else if (op === 'POP_H') {
      if (frame.handlers.length === 0) throw new VmFault('RUN005', 'POP_H underflow.');
      frame.handlers.pop();
    } else if (op === 'GET_ERR') {
      if (frame.pendingException === undefined) throw new VmFault('RUN005', 'GET_ERR without a pending exception.');
      const value = frame.pendingException;
      frame.pendingException = undefined;
      this.#write(frame, operands[0] as AsmOperand, value);
    } else if (op === 'THROW') {
      this.#throw(frame, this.#read(frame, operands[0] as AsmOperand));
    } else {
      throw new VmFault('RUN005', `Unknown opcode ${op}.`);
    }
    return null;
  }

  #return(frame: VmFrame, value: RuntimeValue | undefined): { value: RuntimeValue | undefined } {
    this.#frames.pop();
    const caller = frame.caller;
    if (!caller) return { value };
    if (frame.returnRegister !== null && value !== undefined) {
      caller.regs[frame.returnRegister] = value;
    }
    return { value };
  }

  #throw(frame: VmFrame, value: RuntimeValue): void {
    let current: VmFrame | null = frame;
    while (current) {
      if (current.handlers.length > 0) {
        const catchPc = current.handlers.pop() as number;
        current.pendingException = value;
        current.regs = new Array(8).fill(undefined);
        current.pc = catchPc;
        this.#frames = this.#frames.slice(0, this.#frames.indexOf(current) + 1);
        return;
      }
      const caller: VmFrame | null = current.caller;
      this.#frames.pop();
      current = caller;
    }
    throw new VmThrow(value);
  }

  #host(name: string, args: RuntimeValue[], frame: VmFrame): RuntimeValue | undefined {
    const number = (index: number): number => {
      const value = args[index];
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        throw new VmFault('RUN004', `${name} argument ${index + 1} is not a finite number.`);
      }
      return value;
    };
    const color = (index: number): string => {
      const value = args[index];
      if (typeof value !== 'string') throw new VmFault('RUN004', `${name} color is not a color value.`);
      return value;
    };
    let result: RuntimeValue | undefined;
    let drawing: TacDrawCommand | undefined;
    if (name === 'print') {
      if (this.#output.length >= this.#maxOutputLines) {
        throw new VmFault('RUN007', `Console line limit ${this.#maxOutputLines} reached.`);
      }
      this.#output.push(formatValue(args[0]));
    } else if (name === 'rgb') {
      result = `#${hexByte(Number(args[0]))}${hexByte(Number(args[1]))}${hexByte(Number(args[2]))}`;
    } else if (name === 'rgba') {
      const alpha = Number.isFinite(Number(args[3])) ? Math.max(0, Math.min(1, Number(args[3]))) : 0;
      result = `#${hexByte(Number(args[0]))}${hexByte(Number(args[1]))}${hexByte(Number(args[2]))}${hexByte(Math.round(alpha * 255))}`;
    } else if (name === 'clear') {
      drawing = { op: 'clear' };
    } else if (name === 'draw_rect') {
      drawing = { op: 'fillRect', x: number(0), y: number(1), w: number(2), h: number(3), color: color(4) };
    } else if (name === 'draw_circle') {
      const radius = number(2);
      if (radius < 0) throw new VmFault('RUN004', 'draw_circle radius must not be negative.');
      drawing = { op: 'arc', x: number(0), y: number(1), r: radius, color: color(3) };
    } else if (name === 'draw_line') {
      drawing = { op: 'line', x1: number(0), y1: number(1), x2: number(2), y2: number(3), color: color(4) };
    } else if (name === 'draw_pixel') {
      drawing = { op: 'pixel', x: number(0), y: number(1), color: color(2) };
    } else if (name === 'draw_text') {
      drawing = { op: 'text', text: String(args[0]), x: number(1), y: number(2), color: color(3) };
    } else {
      throw new VmFault('RUN005', `Unknown host ${name}.`);
    }
    if (drawing) {
      if (this.#draws.length >= this.#maxDraws) {
        throw new VmFault('RUN004', `Draw command limit ${this.#maxDraws} reached.`);
      }
      this.#draws.push(drawing);
    }
    this.#hostLog.push({
      seq: this.#hostLog.length + 1,
      builtin: name,
      args,
      ...(result !== undefined ? { result } : {}),
      frame: this.#currentFrame,
      time: this.#time,
      ...(drawing ? { draw: drawing } : {}),
    });
    void frame;
    return result;
  }
}

export function runAssembly(program: AssembledProgram, options: VmOptions = {}): VmRunResult {
  return new PixelVm(program, options).run();
}

export function typeOfConstant(value: RuntimeValue): SemanticType {
  if (typeof value === 'string') return value.startsWith('#') ? 'color' : 'string';
  if (typeof value === 'boolean') return 'bool';
  return Number.isInteger(value) ? 'int' : 'float';
}
