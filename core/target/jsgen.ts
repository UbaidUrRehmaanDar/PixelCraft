import type { Diagnostic } from '../common/diagnostic.ts';
import type { AssembledProgram, AsmInstruction, AsmOperand } from './asmModel.ts';
import { sha256 } from './hash.ts';

export interface JsDebugEntry {
  functionName: string;
  pc: number;
  opcode: string;
  assemblyLine: number;
  jsStartLine: number;
  jsEndLine: number;
  tacId: string | null;
  sourceLine: number | null;
  sourceColumn: number | null;
}

export interface JsArtifact {
  status: 'ok' | 'error';
  source: string;
  lines: string[];
  debugMap: JsDebugEntry[];
  diagnostics: Diagnostic[];
  metadata: {
    version: 1;
    backend: 'PCASM → JS';
    assemblyTextHash: string;
    sourceHash: string;
    entry: string;
    render: string | null;
    canvas: { width: number; height: number };
    instructionCount: number;
    functionCount: number;
  };
}

export interface JsOptions {
  maxSteps?: number;
  callDepth?: number;
}

function rethrow(error: Diagnostic): never {
  throw new Error(`${error.code}: ${error.message}`);
}

function jsString(value: string): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function jsValue(value: number | string | boolean): string {
  if (typeof value === 'string') return jsString(value);
  if (typeof value === 'boolean') return String(value);
  if (Object.is(value, -0)) return '-0';
  return String(value);
}

function diagnostic(code: string, message: string): Diagnostic {
  return {
    id: `jsgen:${code}:${message}`,
    code,
    phase: 'jsgen',
    severity: 'error',
    message,
  };
}

function operand(program: AssembledProgram, value: AsmOperand): string {
  if (value.kind === 'register') return `readReg(f,${Number(value.register.slice(1))})`;
  if (value.kind === 'global') return `readGlobal(${value.index})`;
  if (value.kind === 'slot') return `readSlot(f,${value.index})`;
  const index = program.constants.findIndex((constant) => constant.id === value.id);
  if (index < 0) rethrow(diagnostic('JSG002', `Unmapped constant ${value.id}.`));
  return `CONSTANTS[${index}]`;
}

function registerIndex(value: AsmOperand | null): number | null {
  if (!value || value.kind !== 'register') return null;
  return Number(value.register.slice(1));
}

function argsArray(program: AssembledProgram, args: AsmOperand[]): string {
  return `[${args.map((arg) => operand(program, arg)).join(',')}]`;
}

function caseCode(
  program: AssembledProgram,
  instruction: AsmInstruction,
  functionIndex: number,
  functionIndexByName: Map<string, number>,
): string {
  const next = instruction.pc + 1;
  const operands = instruction.operands;
  const op = instruction.opcode;
  const set = (index: number | null, expression: string) => {
    if (index === null) rethrow(diagnostic('JSG002', `Missing register destination in ${op}.`));
    return `f.r[${index}] = ${expression};`;
  };
  const finish = `f.pc = ${next}; break;`;
  switch (op) {
    case 'LDI':
      return `${set(registerIndex(operands[0] ?? null), operand(program, operands[1] as AsmOperand))} ${finish}`;
    case 'MOV':
    case 'LDG':
    case 'LDS':
      return `${set(registerIndex(operands[0] ?? null), operand(program, operands[1] as AsmOperand))} ${finish}`;
    case 'STG': {
      const target = operands[0] as AsmOperand;
      if (target.kind !== 'global') rethrow(diagnostic('JSG002', 'STG target is not a global.'));
      return `globals[${target.index}] = ${operand(program, operands[1] as AsmOperand)}; ${finish}`;
    }
    case 'STS': {
      const target = operands[0] as AsmOperand;
      if (target.kind !== 'slot') rethrow(diagnostic('JSG002', 'STS target is not a slot.'));
      return `f.s[${target.index}] = ${operand(program, operands[1] as AsmOperand)}; ${finish}`;
    }
    case 'WIDEN':
      return `${set(registerIndex(operands[0] ?? null), `Number(${operand(program, operands[1] as AsmOperand)})`)} ${finish}`;
    case 'ADD.i':
    case 'ADD.f':
      return `${set(registerIndex(operands[0] ?? null), `Number(${operand(program, operands[1] as AsmOperand)}) + Number(${operand(program, operands[2] as AsmOperand)})`)} ${finish}`;
    case 'SUB.i':
    case 'SUB.f':
      return `${set(registerIndex(operands[0] ?? null), `Number(${operand(program, operands[1] as AsmOperand)}) - Number(${operand(program, operands[2] as AsmOperand)})`)} ${finish}`;
    case 'MUL.i':
    case 'MUL.f':
      return `${set(registerIndex(operands[0] ?? null), `Number(${operand(program, operands[1] as AsmOperand)}) * Number(${operand(program, operands[2] as AsmOperand)})`)} ${finish}`;
    case 'DIV.f':
      return `${set(registerIndex(operands[0] ?? null), `Number(${operand(program, operands[1] as AsmOperand)}) / Number(${operand(program, operands[2] as AsmOperand)})`)} ${finish}`;
    case 'MOD.i':
      return `${set(registerIndex(operands[0] ?? null), `Number(${operand(program, operands[1] as AsmOperand)}) % Number(${operand(program, operands[2] as AsmOperand)})`)} ${finish}`;
    case 'CONCAT.s':
      return `${set(registerIndex(operands[0] ?? null), `String(${operand(program, operands[1] as AsmOperand)}) + String(${operand(program, operands[2] as AsmOperand)})`)} ${finish}`;
    case 'NEG.i':
    case 'NEG.f':
      return `${set(registerIndex(operands[0] ?? null), `-Number(${operand(program, operands[1] as AsmOperand)})`)} ${finish}`;
    case 'NOT.b':
      return `${set(registerIndex(operands[0] ?? null), `!${operand(program, operands[1] as AsmOperand)}`)} ${finish}`;
    case 'EQ.b':
      return `${set(registerIndex(operands[0] ?? null), `${operand(program, operands[1] as AsmOperand)} === ${operand(program, operands[2] as AsmOperand)}`)} ${finish}`;
    case 'NE.b':
      return `${set(registerIndex(operands[0] ?? null), `${operand(program, operands[1] as AsmOperand)} !== ${operand(program, operands[2] as AsmOperand)}`)} ${finish}`;
    case 'LT.b':
    case 'LE.b':
    case 'GT.b':
    case 'GE.b': {
      const operator = op === 'LT.b' ? '<' : op === 'LE.b' ? '<=' : op === 'GT.b' ? '>' : '>=';
      return `${set(registerIndex(operands[0] ?? null), `Number(${operand(program, operands[1] as AsmOperand)}) ${operator} Number(${operand(program, operands[2] as AsmOperand)})`)} ${finish}`;
    }
    case 'JMP':
      return `f.pc = ${instruction.targetPc ?? next}; break;`;
    case 'JZ':
      return `if (!${operand(program, operands[0] as AsmOperand)}) { f.pc = ${instruction.targetPc ?? next}; } else { f.pc = ${next}; } break;`;
    case 'JNZ':
      return `if (${operand(program, operands[0] as AsmOperand)}) { f.pc = ${instruction.targetPc ?? next}; } else { f.pc = ${next}; } break;`;
    case 'CALL':
    case 'CALLV': {
      const callee = functionIndexByName.get(instruction.name ?? '');
      if (callee === undefined) rethrow(diagnostic('JSG002', `Unmapped callee ${instruction.name}.`));
      const dest = op === 'CALL' ? registerIndex(instruction.dest) : null;
      const callArgs = argsArray(program, instruction.args);
      return `pushFrame(f,${callee},${callArgs},${dest === null ? 'null' : dest}); break;`;
    }
    case 'RET':
      return `returnValue(${operand(program, operands[0] as AsmOperand)}); break;`;
    case 'RETV':
      return `returnValue(undefined); break;`;
    case 'HOST':
    case 'HOSTV': {
      const dest = op === 'HOST' ? registerIndex(instruction.dest) : null;
      const invoke = `invoke(${jsString(instruction.name ?? '')},${argsArray(program, instruction.args)})`;
      return dest === null ? `${invoke}; ${finish}` : `f.r[${dest}] = ${invoke}; ${finish}`;
    }
    case 'READ_FRAME':
      return `${set(registerIndex(operands[0] ?? null), 'frameNo')} ${finish}`;
    case 'READ_TIME':
      return `${set(registerIndex(operands[0] ?? null), 'time')} ${finish}`;
    case 'PUSH_H':
      return `f.h.push(${instruction.targetPc ?? next}); ${finish}`;
    case 'POP_H':
      return `if (!f.h.length) fault('RUN005','POP_H underflow'); f.h.pop(); ${finish}`;
    case 'GET_ERR':
      return `${set(registerIndex(operands[0] ?? null), `consumeException(f)`)} ${finish}`;
    case 'THROW':
      return `throwValue(${operand(program, operands[0] as AsmOperand)}); break;`;
    default:
      rethrow(diagnostic('JSG002', `Unmapped opcode ${op} in ${functionIndex}:${instruction.pc}.`));
  }
  void functionIndex;
}

const RUNTIME_PRELUDE = `
function fault(code, message) {
  var error = new Error(message);
  error.pcasmCode = code;
  throw error;
}
function readReg(f, index) {
  var value = f.r[index];
  if (value === undefined) fault('RUN005', 'Register R' + index + ' is undefined');
  return value;
}
function readGlobal(index) {
  var value = globals[index];
  if (value === undefined) fault('RUN005', 'Global G' + index + ' is undefined');
  return value;
}
function readSlot(f, index) {
  var value = f.s[index];
  if (value === undefined) fault('RUN005', 'Slot S' + index + ' is undefined');
  return value;
}
function makeFrame(functionIndex, args, returnDest) {
  var fn = FUNCTIONS[functionIndex];
  var frame = {
    fn: functionIndex,
    pc: 0,
    r: new Array(8).fill(undefined),
    s: new Array(fn.slots.length).fill(undefined),
    h: [],
    pending: undefined,
    returnDest: returnDest
  };
  for (var i = 0; i < fn.params.length; i += 1) frame.s[i] = args[i];
  return frame;
}
function pushFrame(caller, functionIndex, args, returnDest) {
  if (frames.length >= maxDepth) fault('RUN003', 'Call depth ' + maxDepth + ' exceeded');
  caller.pc = caller.pc + 1;
  frames.push(makeFrame(functionIndex, args, returnDest));
  framesPeak = Math.max(framesPeak, frames.length);
}
function returnValue(value) {
  var done = frames.pop();
  if (frames.length === 0) {
    result = value;
    finished = true;
    return;
  }
  var caller = frames[frames.length - 1];
  if (done.returnDest !== null && value !== undefined) caller.r[done.returnDest] = value;
}
function consumeException(f) {
  if (f.pending === undefined) fault('RUN005', 'GET_ERR without a pending exception');
  var value = f.pending;
  f.pending = undefined;
  return value;
}
function throwValue(value) {
  var current = frames[frames.length - 1];
  while (current) {
    if (current.h.length > 0) {
      var catchPc = current.h.pop();
      current.pending = value;
      current.r = new Array(8).fill(undefined);
      current.pc = catchPc;
      return;
    }
    frames.pop();
    current = frames[frames.length - 1];
  }
  var thrown = new Error('Uncaught user throw');
  thrown.pcasmThrow = value;
  throw thrown;
}
function invoke(name, args) {
  if (!host || typeof host.invoke !== 'function') fault('RUN005', 'Host bridge is missing');
  try {
    return host.invoke(name, args, { frame: frameNo, time: time });
  } catch (error) {
    if (error && error.pcasmCode) throw error;
    fault('RUN004', 'Host ' + name + ' failed: ' + String(error && error.message ? error.message : error));
  }
}
function execute(functionIndex, args) {
  frames.push(makeFrame(functionIndex, args, null));
  framesPeak = Math.max(framesPeak, frames.length);
  finished = false;
  result = undefined;
  while (frames.length > 0) {
    var f = frames[frames.length - 1];
    if (budget >= maxSteps) fault('RUN002', 'Instruction budget ' + maxSteps + ' reached');
    budget += 1;
    switch (f.fn + ':' + f.pc) {
`;

function functionSummary(program: AssembledProgram): string {
  return program.functions
    .map(
      (fn) =>
        `FUNCTIONS.push({name:${jsString(fn.name)},params:${JSON.stringify(fn.params)},slots:${JSON.stringify(fn.slots)},ret:${jsString(fn.returnType)}});`,
    )
    .join('\n');
}

export function emitJavaScript(program: AssembledProgram, options: JsOptions = {}): JsArtifact {
  const diagnostics: Diagnostic[] = [];
  const lines: string[] = [];
  const debugMap: JsDebugEntry[] = [];
  const push = (line: string) => {
    for (const part of line.split('\n')) lines.push(part);
    return lines.length;
  };
  if (program.version !== 1) {
    diagnostics.push(diagnostic('JSG001', `Unsupported assembled program version ${program.version}.`));
  }
  const constants = program.constants.map((constant) => jsValue(constant.value));
  const functionIndexByName = new Map(program.functions.map((fn, index) => [fn.name, index]));
  const entryIndex = functionIndexByName.get(program.entry);
  const renderIndex = program.render ? functionIndexByName.get(program.render) : undefined;
  if (entryIndex === undefined) diagnostics.push(diagnostic('JSG001', `Entry ${program.entry} is missing.`));
  if (program.render && renderIndex === undefined) diagnostics.push(diagnostic('JSG001', `Render ${program.render} is missing.`));

  push('(function (root) {');
  push("'use strict';");
  push(`var ASSEMBLY_HASH = ${jsString(program.textHash)};`);
  push(`var CONSTANTS = [${constants.join(',')}];`);
  push(`var GLOBAL_TYPES = ${JSON.stringify(program.globals.map((global) => global.type))};`);
  push(`var CANVAS = ${JSON.stringify(program.canvas)};`);
  push('var FUNCTIONS = [];');
  for (const line of functionSummary(program).split('\n')) push(line);
  push(`var ENTRY = ${entryIndex ?? 0};`);
  push(`var RENDER = ${renderIndex === undefined ? 'null' : renderIndex};`);
  push(`
function createProgram(host) {
  var globals = new Array(GLOBAL_TYPES.length).fill(undefined);
  var frames = [];
  var framesPeak = 0;
  var budget = 0;
  var frameNo = 0;
  var time = 0;
  var finished = false;
  var result = undefined;
  var maxSteps = ${options.maxSteps ?? 100_000};
  var maxDepth = ${options.callDepth ?? 256};
${RUNTIME_PRELUDE}`);

  for (let functionIndex = 0; functionIndex < program.functions.length; functionIndex += 1) {
    const fn = program.functions[functionIndex];
    if (!fn) continue;
    push(`          // ${fn.name}`);
    for (const instruction of fn.instructions) {
      const startLine = lines.length + 1;
      let code: string;
      try {
        code = caseCode(program, instruction, functionIndex, functionIndexByName);
      } catch (error) {
        diagnostics.push(diagnostic('JSG002', (error as Error).message));
        continue;
      }
      push(`          case '${functionIndex}:${instruction.pc}':`);
      push(`            ${code}`);
      const endLine = lines.length;
      debugMap.push({
        functionName: fn.name,
        pc: instruction.pc,
        opcode: instruction.opcode,
        assemblyLine: instruction.line,
        jsStartLine: startLine,
        jsEndLine: endLine,
        tacId: instruction.tacId,
        sourceLine: instruction.sourceLine,
        sourceColumn: instruction.sourceColumn,
      });
    }
  }

  push(`          default:
            fault('RUN005', 'Invalid PC ' + f.fn + ':' + f.pc);
        }
      }
      return result;
    }
    return {
      version: 1,
      backend: 'PCASM → JS',
      assemblyHash: ASSEMBLY_HASH,
      canvas: CANVAS,
      run: function (runOptions) {
        runOptions = runOptions || {};
        maxSteps = runOptions.maxSteps || maxSteps;
        maxDepth = runOptions.callDepth || maxDepth;
        globals = new Array(GLOBAL_TYPES.length).fill(undefined);
        frames = [];
        framesPeak = 0;
        budget = 0;
        frameNo = 0;
        time = 0;
        var error = null;
        try {
          execute(ENTRY, []);
          var ticks = runOptions.renderTicks || 0;
          if (ticks > 0 && RENDER !== null) {
            for (var tick = 0; tick < ticks; tick += 1) {
              execute(RENDER, []);
              frameNo += 1;
              time = frameNo / 60;
            }
          }
        } catch (caught) {
          if (caught && caught.pcasmCode) {
            error = { code: caught.pcasmCode, message: String(caught.message) };
          } else if (caught && Object.prototype.hasOwnProperty.call(caught, 'pcasmThrow')) {
            error = { code: 'RUN001', message: 'Uncaught user throw', value: caught.pcasmThrow };
          } else {
            error = { code: 'RUN005', message: 'Invalid generated-program state: ' + String(caught && caught.message ? caught.message : caught) };
          }
        }
        return {
          status: error ? 'error' : 'ok',
          instructions: budget,
          framesPeak: framesPeak,
          finalFrame: frameNo,
          finalTime: time,
          globals: globals.slice(),
          error: error
        };
      }
    };
  }
  root.PixelCraftCreateProgram = createProgram;
})(typeof globalThis !== 'undefined' ? globalThis : self);
`);
  if (diagnostics.length > 0) {
    return {
      status: 'error',
      source: '',
      lines: [],
      debugMap: [],
      diagnostics,
      metadata: {
        version: 1,
        backend: 'PCASM → JS',
        assemblyTextHash: program.textHash,
        sourceHash: '',
        entry: program.entry,
        render: program.render,
        canvas: program.canvas,
        instructionCount: program.functions.reduce((sum, fn) => sum + fn.instructions.length, 0),
        functionCount: program.functions.length,
      },
    };
  }
  const source = lines.join('\n');
  return {
    status: 'ok',
    source,
    lines,
    debugMap,
    diagnostics,
    metadata: {
      version: 1,
      backend: 'PCASM → JS',
      assemblyTextHash: program.textHash,
      sourceHash: sha256(source),
      entry: program.entry,
      render: program.render,
      canvas: program.canvas,
      instructionCount: program.functions.reduce((sum, fn) => sum + fn.instructions.length, 0),
      functionCount: program.functions.length,
    },
  };
}
