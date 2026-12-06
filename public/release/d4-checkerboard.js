// PixelCraft generated program — assembly-derived JavaScript.
// Source of truth: the verified PCASM text whose hash is checked in tests.
// Each dispatcher case below corresponds to one assembled instruction.
// Deliberately readable: no minification and no bundling.
(function (root) {
'use strict';
var ASSEMBLY_HASH = "6103073e0434c96577bf2f2ab5cfc2d948b1189b936d8a704b6955bb64405dc7";
var CONSTANTS = [0,10,2,40,"#3b82f6","#0f172a",1];
var GLOBAL_TYPES = [];
var CANVAS = {"width":400,"height":400};
var FUNCTIONS = [];
FUNCTIONS.push({
  name: "__init",
  params: [],
  slots: ["int","int","int","string","int","string"],
  ret: "void",
  opcodes: [
    "LDI",
    "STS",
    "LDS",
    "LDI",
    "LT.b",
    "JNZ",
    "JZ",
    "LDI",
    "STS",
    "LDS",
    "LDI",
    "LT.b",
    "JNZ",
    "JZ",
    "LDS",
    "LDS",
    "ADD.i",
    "LDI",
    "MOD.i",
    "LDI",
    "EQ.b",
    "JNZ",
    "JZ",
    "LDS",
    "LDI",
    "MUL.i",
    "LDS",
    "LDI",
    "MUL.i",
    "LDI",
    "LDI",
    "STS",
    "LDI",
    "STS",
    "HOSTV",
    "JMP",
    "LDS",
    "LDI",
    "MUL.i",
    "LDS",
    "LDI",
    "MUL.i",
    "LDI",
    "LDI",
    "STS",
    "LDI",
    "STS",
    "HOSTV",
    "LDS",
    "LDI",
    "ADD.i",
    "STS",
    "JMP",
    "LDS",
    "LDI",
    "ADD.i",
    "STS",
    "JMP",
    "RETV"
  ]
});
var ENTRY = 0;
var RENDER = null;

function createProgram(host) {
  var globals = new Array(GLOBAL_TYPES.length).fill(undefined);
  var frames = [];
  var framesPeak = 0;
  var budget = 0;
  var frameNo = 0;
  var time = 0;
  var finished = false;
  var result = undefined;
  var maxSteps = 100000;
  var maxDepth = 256;
  var lastError = null;
  var halted = false;
  var initialized = false;
  var totalInstructions = 0;
  var currentFn = 0;
  var currentPc = 0;
  var traceOn = false;
  var traceEvents = [];
  var traceDropped = 0;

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
      if (host && typeof host.event === 'function') host.event({type:'throw', value:String(value), caught:true, frame:frameNo});
      return;
    }
    frames.pop();
    current = frames[frames.length - 1];
  }
  if (host && typeof host.event === 'function') host.event({type:'throw', value:String(value), caught:false, frame:frameNo});
  var thrown = new Error('Uncaught user throw');
  thrown.pcasmThrow = value;
  thrown.pcasmStack = frames.map(function (frame) { return {functionName: FUNCTIONS[frame.fn].name, pc: frame.pc}; });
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
function normalizeError(caught) {
  var stack = frames.map(function (frame) { return {functionName: FUNCTIONS[frame.fn].name, pc: frame.pc}; });
  if (caught && caught.pcasmStack) stack = caught.pcasmStack;
  var pcInfo = {functionName: FUNCTIONS[currentFn] ? FUNCTIONS[currentFn].name : '?', pc: currentPc};
  if (caught && caught.pcasmCode) {
    return { code: caught.pcasmCode, message: String(caught.message), pc: pcInfo, callStack: stack };
  }
  if (caught && Object.prototype.hasOwnProperty.call(caught, 'pcasmThrow')) {
    return { code: 'RUN001', message: 'Uncaught user throw', value: String(caught.pcasmThrow), pc: pcInfo, callStack: stack };
  }
  return { code: 'RUN005', message: 'Invalid generated-program state: ' + String(caught && caught.message ? caught.message : caught), pc: pcInfo, callStack: stack };
}
function snapshot() {
  return {
    status: lastError ? 'error' : halted ? 'halted' : 'ok',
    initialized: initialized,
    halted: halted,
    instructions: totalInstructions,
    framesPeak: framesPeak,
    frame: frameNo,
    time: time,
    globals: globals.slice(),
    canvas: CANVAS,
    hasRender: RENDER !== null,
    traceTruncated: traceDropped > 0,
    error: lastError
  };
}
function capture(thunk) {
  try {
    thunk();
  } catch (caught) {
    lastError = normalizeError(caught);
    halted = true;
  }
}
function resetRuntime() {
  globals = new Array(GLOBAL_TYPES.length).fill(undefined);
  frames = [];
  framesPeak = 0;
  budget = 0;
  totalInstructions = 0;
  frameNo = 0;
  time = 0;
  finished = false;
  result = undefined;
  lastError = null;
  halted = false;
  initialized = false;
  currentFn = 0;
  currentPc = 0;
  traceEvents = [];
  traceDropped = 0;
}
function initRuntime() {
  if (initialized) return snapshot();
  resetRuntime();
  initialized = true;
  capture(function () { execute(ENTRY, []); });
  return snapshot();
}
function tickRuntime() {
  if (!initialized) initRuntime();
  if (halted) return snapshot();
  capture(function () {
    if (RENDER !== null) execute(RENDER, []);
    frameNo += 1;
    time = frameNo / 60;
  });
  return snapshot();
}
function takeTrace() {
  var events = traceEvents;
  var dropped = traceDropped;
  traceEvents = [];
  traceDropped = 0;
  return {events: events, dropped: dropped, truncated: dropped > 0};
}
function execute(functionIndex, args) {
  frames.push(makeFrame(functionIndex, args, null));
  framesPeak = Math.max(framesPeak, frames.length);
  finished = false;
  result = undefined;
  budget = 0;
  while (frames.length > 0) {
    var f = frames[frames.length - 1];
    if (budget >= maxSteps) fault('RUN002', 'Instruction budget ' + maxSteps + ' reached');
    budget += 1;
    totalInstructions += 1;
    currentFn = f.fn;
    currentPc = f.pc;
    if (traceOn) {
      if (traceEvents.length < 400) {
        var meta = FUNCTIONS[f.fn];
        traceEvents.push({
          frame: frameNo,
          time: time,
          functionName: meta.name,
          pc: f.pc,
          opcode: meta.opcodes[f.pc] || '?',
          registers: f.r.slice(),
          slots: f.s.slice(),
          handlers: f.h.slice()
        });
      } else {
        traceDropped += 1;
      }
    }
    switch (f.fn + ':' + f.pc) {

          // __init
          case '0:0':
            f.r[1] = CONSTANTS[0]; f.pc = 1; break;
          case '0:1':
            f.s[0] = readReg(f,1); f.pc = 2; break;
          case '0:2':
            f.r[1] = readSlot(f,0); f.pc = 3; break;
          case '0:3':
            f.r[2] = CONSTANTS[1]; f.pc = 4; break;
          case '0:4':
            f.r[1] = Number(readReg(f,1)) < Number(readReg(f,2)); f.pc = 5; break;
          case '0:5':
            if (readReg(f,1)) { f.pc = 7; } else { f.pc = 6; } break;
          case '0:6':
            if (!readReg(f,1)) { f.pc = 58; } else { f.pc = 7; } break;
          case '0:7':
            f.r[1] = CONSTANTS[0]; f.pc = 8; break;
          case '0:8':
            f.s[1] = readReg(f,1); f.pc = 9; break;
          case '0:9':
            f.r[1] = readSlot(f,1); f.pc = 10; break;
          case '0:10':
            f.r[2] = CONSTANTS[1]; f.pc = 11; break;
          case '0:11':
            f.r[1] = Number(readReg(f,1)) < Number(readReg(f,2)); f.pc = 12; break;
          case '0:12':
            if (readReg(f,1)) { f.pc = 14; } else { f.pc = 13; } break;
          case '0:13':
            if (!readReg(f,1)) { f.pc = 53; } else { f.pc = 14; } break;
          case '0:14':
            f.r[2] = readSlot(f,0); f.pc = 15; break;
          case '0:15':
            f.r[1] = readSlot(f,1); f.pc = 16; break;
          case '0:16':
            f.r[1] = Number(readReg(f,2)) + Number(readReg(f,1)); f.pc = 17; break;
          case '0:17':
            f.r[2] = CONSTANTS[2]; f.pc = 18; break;
          case '0:18':
            f.r[1] = Number(readReg(f,1)) % Number(readReg(f,2)); f.pc = 19; break;
          case '0:19':
            f.r[2] = CONSTANTS[0]; f.pc = 20; break;
          case '0:20':
            f.r[1] = readReg(f,1) === readReg(f,2); f.pc = 21; break;
          case '0:21':
            if (readReg(f,1)) { f.pc = 23; } else { f.pc = 22; } break;
          case '0:22':
            if (!readReg(f,1)) { f.pc = 36; } else { f.pc = 23; } break;
          case '0:23':
            f.r[1] = readSlot(f,1); f.pc = 24; break;
          case '0:24':
            f.r[2] = CONSTANTS[3]; f.pc = 25; break;
          case '0:25':
            f.r[1] = Number(readReg(f,1)) * Number(readReg(f,2)); f.pc = 26; break;
          case '0:26':
            f.r[2] = readSlot(f,0); f.pc = 27; break;
          case '0:27':
            f.r[3] = CONSTANTS[3]; f.pc = 28; break;
          case '0:28':
            f.r[2] = Number(readReg(f,2)) * Number(readReg(f,3)); f.pc = 29; break;
          case '0:29':
            f.r[3] = CONSTANTS[3]; f.pc = 30; break;
          case '0:30':
            f.r[6] = CONSTANTS[3]; f.pc = 31; break;
          case '0:31':
            f.s[2] = readReg(f,6); f.pc = 32; break;
          case '0:32':
            f.r[6] = CONSTANTS[4]; f.pc = 33; break;
          case '0:33':
            f.s[3] = readReg(f,6); f.pc = 34; break;
          case '0:34':
            invoke("draw_rect",[readReg(f,1),readReg(f,2),readReg(f,3),readSlot(f,2),readSlot(f,3)]); f.pc = 35; break;
          case '0:35':
            f.pc = 48; break;
          case '0:36':
            f.r[1] = readSlot(f,1); f.pc = 37; break;
          case '0:37':
            f.r[2] = CONSTANTS[3]; f.pc = 38; break;
          case '0:38':
            f.r[1] = Number(readReg(f,1)) * Number(readReg(f,2)); f.pc = 39; break;
          case '0:39':
            f.r[2] = readSlot(f,0); f.pc = 40; break;
          case '0:40':
            f.r[3] = CONSTANTS[3]; f.pc = 41; break;
          case '0:41':
            f.r[2] = Number(readReg(f,2)) * Number(readReg(f,3)); f.pc = 42; break;
          case '0:42':
            f.r[3] = CONSTANTS[3]; f.pc = 43; break;
          case '0:43':
            f.r[6] = CONSTANTS[3]; f.pc = 44; break;
          case '0:44':
            f.s[4] = readReg(f,6); f.pc = 45; break;
          case '0:45':
            f.r[6] = CONSTANTS[5]; f.pc = 46; break;
          case '0:46':
            f.s[5] = readReg(f,6); f.pc = 47; break;
          case '0:47':
            invoke("draw_rect",[readReg(f,1),readReg(f,2),readReg(f,3),readSlot(f,4),readSlot(f,5)]); f.pc = 48; break;
          case '0:48':
            f.r[1] = readSlot(f,1); f.pc = 49; break;
          case '0:49':
            f.r[2] = CONSTANTS[6]; f.pc = 50; break;
          case '0:50':
            f.r[1] = Number(readReg(f,1)) + Number(readReg(f,2)); f.pc = 51; break;
          case '0:51':
            f.s[1] = readReg(f,1); f.pc = 52; break;
          case '0:52':
            f.pc = 9; break;
          case '0:53':
            f.r[1] = readSlot(f,0); f.pc = 54; break;
          case '0:54':
            f.r[2] = CONSTANTS[6]; f.pc = 55; break;
          case '0:55':
            f.r[1] = Number(readReg(f,1)) + Number(readReg(f,2)); f.pc = 56; break;
          case '0:56':
            f.s[0] = readReg(f,1); f.pc = 57; break;
          case '0:57':
            f.pc = 2; break;
          case '0:58':
            returnValue(undefined); break;
          default:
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
      init: initRuntime,
      tick: tickRuntime,
      reset: resetRuntime,
      state: snapshot,
      setTrace: function (enabled) { traceOn = !!enabled; },
      takeTrace: takeTrace,
      run: function (runOptions) {
        runOptions = runOptions || {};
        maxSteps = runOptions.maxSteps || maxSteps;
        maxDepth = runOptions.callDepth || maxDepth;
        resetRuntime();
        initRuntime();
        var ticks = runOptions.renderTicks || 0;
        for (var tick = 0; tick < ticks && !halted; tick += 1) tickRuntime();
        var finalState = snapshot();
        return {
          status: finalState.error ? 'error' : 'ok',
          instructions: finalState.instructions,
          framesPeak: finalState.framesPeak,
          finalFrame: finalState.frame,
          finalTime: finalState.time,
          globals: finalState.globals,
          error: finalState.error
        };
      }
    };
  }
  root.PixelCraftCreateProgram = createProgram;
})(typeof globalThis !== 'undefined' ? globalThis : self);
