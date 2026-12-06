// PixelCraft generated program — assembly-derived JavaScript.
// Source of truth: the verified PCASM text whose hash is checked in tests.
// Each dispatcher case below corresponds to one assembled instruction.
// Deliberately readable: no minification and no bundling.
(function (root) {
'use strict';
var ASSEMBLY_HASH = "e1a59349e47752d4b62da54a4d76ce1b7cd336b63316956dae0af1fb521f135d";
var CONSTANTS = [3,20,240,1,30,"#ef4444",0,5,60,100,40,"#3b82f6",2,"level one","#22c55e","level two","#eab308","level other","#ffffff",10,640,"divide by zero"];
var GLOBAL_TYPES = ["int","int","int","int"];
var CANVAS = {"width":640,"height":480};
var FUNCTIONS = [];
FUNCTIONS.push({
  name: "__init",
  params: [],
  slots: [],
  ret: "void",
  opcodes: [
    "LDI",
    "STG",
    "LDI",
    "STG",
    "LDI",
    "STG",
    "LDI",
    "STG",
    "RETV"
  ]
});
FUNCTIONS.push({
  name: "__render",
  params: [],
  slots: ["int","int","string","string","string","string","string"],
  ret: "void",
  opcodes: [
    "HOSTV",
    "LDG",
    "LDG",
    "LDI",
    "LDI",
    "STS",
    "HOSTV",
    "LDI",
    "STS",
    "LDS",
    "LDI",
    "LT.b",
    "JNZ",
    "JZ",
    "LDI",
    "LDS",
    "LDI",
    "MUL.i",
    "ADD.i",
    "LDI",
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
    "LDG",
    "EQ.b",
    "JNZ",
    "EQ.b",
    "JNZ",
    "JMP",
    "LDI",
    "LDI",
    "LDI",
    "LDI",
    "STS",
    "HOSTV",
    "JMP",
    "LDI",
    "LDI",
    "LDI",
    "LDI",
    "STS",
    "HOSTV",
    "JMP",
    "LDI",
    "LDI",
    "LDI",
    "LDI",
    "STS",
    "HOSTV",
    "LDI",
    "LDI",
    "CALL",
    "HOSTV",
    "LDG",
    "LDG",
    "ADD.i",
    "LDI",
    "CALL",
    "STG",
    "READ_FRAME",
    "LDI",
    "GE.b",
    "JNZ",
    "JZ",
    "LDI",
    "STG",
    "LDI",
    "CALL",
    "STG",
    "JMP",
    "RETV"
  ]
});
FUNCTIONS.push({
  name: "speed_for",
  params: ["int"],
  slots: ["int"],
  ret: "int",
  opcodes: [
    "LDS",
    "EQ.b",
    "JNZ",
    "EQ.b",
    "JNZ",
    "JMP",
    "LDI",
    "MOV",
    "RET",
    "LDI",
    "MOV",
    "RET",
    "LDI",
    "MOV",
    "RET"
  ]
});
FUNCTIONS.push({
  name: "wrap",
  params: ["int","int"],
  slots: ["int","int"],
  ret: "int",
  opcodes: [
    "LDS",
    "LDS",
    "GE.b",
    "JNZ",
    "JZ",
    "LDS",
    "LDS",
    "SUB.i",
    "MOV",
    "RET",
    "LDS",
    "MOV",
    "RET"
  ]
});
FUNCTIONS.push({
  name: "safe_ratio",
  params: ["int","int"],
  slots: ["int","int","string"],
  ret: "int",
  opcodes: [
    "PUSH_H",
    "LDS",
    "LDI",
    "EQ.b",
    "JNZ",
    "JZ",
    "LDI",
    "THROW",
    "LDS",
    "LDS",
    "MOD.i",
    "POP_H",
    "MOV",
    "RET",
    "GET_ERR",
    "STS",
    "LDS",
    "HOSTV",
    "LDI",
    "MOV",
    "RET"
  ]
});
var ENTRY = 0;
var RENDER = 1;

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
            globals[0] = readReg(f,1); f.pc = 2; break;
          case '0:2':
            f.r[1] = CONSTANTS[1]; f.pc = 3; break;
          case '0:3':
            globals[1] = readReg(f,1); f.pc = 4; break;
          case '0:4':
            f.r[1] = CONSTANTS[2]; f.pc = 5; break;
          case '0:5':
            globals[2] = readReg(f,1); f.pc = 6; break;
          case '0:6':
            f.r[1] = CONSTANTS[3]; f.pc = 7; break;
          case '0:7':
            globals[3] = readReg(f,1); f.pc = 8; break;
          case '0:8':
            returnValue(undefined); break;
          // __render
          case '1:0':
            invoke("clear",[]); f.pc = 1; break;
          case '1:1':
            f.r[1] = readGlobal(1); f.pc = 2; break;
          case '1:2':
            f.r[2] = readGlobal(2); f.pc = 3; break;
          case '1:3':
            f.r[3] = CONSTANTS[4]; f.pc = 4; break;
          case '1:4':
            f.r[6] = CONSTANTS[5]; f.pc = 5; break;
          case '1:5':
            f.s[6] = readReg(f,6); f.pc = 6; break;
          case '1:6':
            invoke("draw_circle",[readReg(f,1),readReg(f,2),readReg(f,3),readSlot(f,6)]); f.pc = 7; break;
          case '1:7':
            f.r[1] = CONSTANTS[6]; f.pc = 8; break;
          case '1:8':
            f.s[0] = readReg(f,1); f.pc = 9; break;
          case '1:9':
            f.r[1] = readSlot(f,0); f.pc = 10; break;
          case '1:10':
            f.r[2] = CONSTANTS[7]; f.pc = 11; break;
          case '1:11':
            f.r[1] = Number(readReg(f,1)) < Number(readReg(f,2)); f.pc = 12; break;
          case '1:12':
            if (readReg(f,1)) { f.pc = 14; } else { f.pc = 13; } break;
          case '1:13':
            if (!readReg(f,1)) { f.pc = 31; } else { f.pc = 14; } break;
          case '1:14':
            f.r[1] = CONSTANTS[8]; f.pc = 15; break;
          case '1:15':
            f.r[2] = readSlot(f,0); f.pc = 16; break;
          case '1:16':
            f.r[3] = CONSTANTS[9]; f.pc = 17; break;
          case '1:17':
            f.r[2] = Number(readReg(f,2)) * Number(readReg(f,3)); f.pc = 18; break;
          case '1:18':
            f.r[1] = Number(readReg(f,1)) + Number(readReg(f,2)); f.pc = 19; break;
          case '1:19':
            f.r[2] = CONSTANTS[8]; f.pc = 20; break;
          case '1:20':
            f.r[3] = CONSTANTS[10]; f.pc = 21; break;
          case '1:21':
            f.r[6] = CONSTANTS[10]; f.pc = 22; break;
          case '1:22':
            f.s[1] = readReg(f,6); f.pc = 23; break;
          case '1:23':
            f.r[6] = CONSTANTS[11]; f.pc = 24; break;
          case '1:24':
            f.s[2] = readReg(f,6); f.pc = 25; break;
          case '1:25':
            invoke("draw_rect",[readReg(f,1),readReg(f,2),readReg(f,3),readSlot(f,1),readSlot(f,2)]); f.pc = 26; break;
          case '1:26':
            f.r[1] = readSlot(f,0); f.pc = 27; break;
          case '1:27':
            f.r[2] = CONSTANTS[3]; f.pc = 28; break;
          case '1:28':
            f.r[1] = Number(readReg(f,1)) + Number(readReg(f,2)); f.pc = 29; break;
          case '1:29':
            f.s[0] = readReg(f,1); f.pc = 30; break;
          case '1:30':
            f.pc = 9; break;
          case '1:31':
            f.r[1] = readGlobal(3); f.pc = 32; break;
          case '1:32':
            f.r[2] = readReg(f,1) === CONSTANTS[3]; f.pc = 33; break;
          case '1:33':
            if (readReg(f,2)) { f.pc = 37; } else { f.pc = 34; } break;
          case '1:34':
            f.r[1] = readReg(f,1) === CONSTANTS[12]; f.pc = 35; break;
          case '1:35':
            if (readReg(f,1)) { f.pc = 44; } else { f.pc = 36; } break;
          case '1:36':
            f.pc = 51; break;
          case '1:37':
            f.r[1] = CONSTANTS[13]; f.pc = 38; break;
          case '1:38':
            f.r[2] = CONSTANTS[1]; f.pc = 39; break;
          case '1:39':
            f.r[3] = CONSTANTS[4]; f.pc = 40; break;
          case '1:40':
            f.r[6] = CONSTANTS[14]; f.pc = 41; break;
          case '1:41':
            f.s[3] = readReg(f,6); f.pc = 42; break;
          case '1:42':
            invoke("draw_text",[readReg(f,1),readReg(f,2),readReg(f,3),readSlot(f,3)]); f.pc = 43; break;
          case '1:43':
            f.pc = 57; break;
          case '1:44':
            f.r[1] = CONSTANTS[15]; f.pc = 45; break;
          case '1:45':
            f.r[2] = CONSTANTS[1]; f.pc = 46; break;
          case '1:46':
            f.r[3] = CONSTANTS[4]; f.pc = 47; break;
          case '1:47':
            f.r[6] = CONSTANTS[16]; f.pc = 48; break;
          case '1:48':
            f.s[4] = readReg(f,6); f.pc = 49; break;
          case '1:49':
            invoke("draw_text",[readReg(f,1),readReg(f,2),readReg(f,3),readSlot(f,4)]); f.pc = 50; break;
          case '1:50':
            f.pc = 57; break;
          case '1:51':
            f.r[1] = CONSTANTS[17]; f.pc = 52; break;
          case '1:52':
            f.r[2] = CONSTANTS[1]; f.pc = 53; break;
          case '1:53':
            f.r[3] = CONSTANTS[4]; f.pc = 54; break;
          case '1:54':
            f.r[6] = CONSTANTS[18]; f.pc = 55; break;
          case '1:55':
            f.s[5] = readReg(f,6); f.pc = 56; break;
          case '1:56':
            invoke("draw_text",[readReg(f,1),readReg(f,2),readReg(f,3),readSlot(f,5)]); f.pc = 57; break;
          case '1:57':
            f.r[1] = CONSTANTS[19]; f.pc = 58; break;
          case '1:58':
            f.r[2] = CONSTANTS[6]; f.pc = 59; break;
          case '1:59':
            pushFrame(f,4,[readReg(f,1),readReg(f,2)],1); break;
          case '1:60':
            invoke("print",[readReg(f,1)]); f.pc = 61; break;
          case '1:61':
            f.r[1] = readGlobal(1); f.pc = 62; break;
          case '1:62':
            f.r[2] = readGlobal(0); f.pc = 63; break;
          case '1:63':
            f.r[1] = Number(readReg(f,1)) + Number(readReg(f,2)); f.pc = 64; break;
          case '1:64':
            f.r[2] = CONSTANTS[20]; f.pc = 65; break;
          case '1:65':
            pushFrame(f,3,[readReg(f,1),readReg(f,2)],1); break;
          case '1:66':
            globals[1] = readReg(f,1); f.pc = 67; break;
          case '1:67':
            f.r[1] = frameNo; f.pc = 68; break;
          case '1:68':
            f.r[2] = CONSTANTS[1]; f.pc = 69; break;
          case '1:69':
            f.r[1] = Number(readReg(f,1)) >= Number(readReg(f,2)); f.pc = 70; break;
          case '1:70':
            if (readReg(f,1)) { f.pc = 72; } else { f.pc = 71; } break;
          case '1:71':
            if (!readReg(f,1)) { f.pc = 78; } else { f.pc = 72; } break;
          case '1:72':
            f.r[1] = CONSTANTS[12]; f.pc = 73; break;
          case '1:73':
            globals[3] = readReg(f,1); f.pc = 74; break;
          case '1:74':
            f.r[1] = CONSTANTS[12]; f.pc = 75; break;
          case '1:75':
            pushFrame(f,2,[readReg(f,1)],1); break;
          case '1:76':
            globals[0] = readReg(f,1); f.pc = 77; break;
          case '1:77':
            f.pc = 78; break;
          case '1:78':
            returnValue(undefined); break;
          // speed_for
          case '2:0':
            f.r[1] = readSlot(f,0); f.pc = 1; break;
          case '2:1':
            f.r[2] = readReg(f,1) === CONSTANTS[3]; f.pc = 2; break;
          case '2:2':
            if (readReg(f,2)) { f.pc = 6; } else { f.pc = 3; } break;
          case '2:3':
            f.r[1] = readReg(f,1) === CONSTANTS[12]; f.pc = 4; break;
          case '2:4':
            if (readReg(f,1)) { f.pc = 9; } else { f.pc = 5; } break;
          case '2:5':
            f.pc = 12; break;
          case '2:6':
            f.r[1] = CONSTANTS[0]; f.pc = 7; break;
          case '2:7':
            f.r[0] = readReg(f,1); f.pc = 8; break;
          case '2:8':
            returnValue(readReg(f,0)); break;
          case '2:9':
            f.r[1] = CONSTANTS[7]; f.pc = 10; break;
          case '2:10':
            f.r[0] = readReg(f,1); f.pc = 11; break;
          case '2:11':
            returnValue(readReg(f,0)); break;
          case '2:12':
            f.r[1] = CONSTANTS[12]; f.pc = 13; break;
          case '2:13':
            f.r[0] = readReg(f,1); f.pc = 14; break;
          case '2:14':
            returnValue(readReg(f,0)); break;
          // wrap
          case '3:0':
            f.r[1] = readSlot(f,0); f.pc = 1; break;
          case '3:1':
            f.r[2] = readSlot(f,1); f.pc = 2; break;
          case '3:2':
            f.r[1] = Number(readReg(f,1)) >= Number(readReg(f,2)); f.pc = 3; break;
          case '3:3':
            if (readReg(f,1)) { f.pc = 5; } else { f.pc = 4; } break;
          case '3:4':
            if (!readReg(f,1)) { f.pc = 10; } else { f.pc = 5; } break;
          case '3:5':
            f.r[1] = readSlot(f,0); f.pc = 6; break;
          case '3:6':
            f.r[2] = readSlot(f,1); f.pc = 7; break;
          case '3:7':
            f.r[1] = Number(readReg(f,1)) - Number(readReg(f,2)); f.pc = 8; break;
          case '3:8':
            f.r[0] = readReg(f,1); f.pc = 9; break;
          case '3:9':
            returnValue(readReg(f,0)); break;
          case '3:10':
            f.r[1] = readSlot(f,0); f.pc = 11; break;
          case '3:11':
            f.r[0] = readReg(f,1); f.pc = 12; break;
          case '3:12':
            returnValue(readReg(f,0)); break;
          // safe_ratio
          case '4:0':
            f.h.push(14); f.pc = 1; break;
          case '4:1':
            f.r[1] = readSlot(f,1); f.pc = 2; break;
          case '4:2':
            f.r[2] = CONSTANTS[6]; f.pc = 3; break;
          case '4:3':
            f.r[1] = readReg(f,1) === readReg(f,2); f.pc = 4; break;
          case '4:4':
            if (readReg(f,1)) { f.pc = 6; } else { f.pc = 5; } break;
          case '4:5':
            if (!readReg(f,1)) { f.pc = 8; } else { f.pc = 6; } break;
          case '4:6':
            f.r[1] = CONSTANTS[21]; f.pc = 7; break;
          case '4:7':
            throwValue(readReg(f,1)); break;
          case '4:8':
            f.r[1] = readSlot(f,0); f.pc = 9; break;
          case '4:9':
            f.r[2] = readSlot(f,1); f.pc = 10; break;
          case '4:10':
            f.r[1] = Number(readReg(f,1)) % Number(readReg(f,2)); f.pc = 11; break;
          case '4:11':
            if (!f.h.length) fault('RUN005','POP_H underflow'); f.h.pop(); f.pc = 12; break;
          case '4:12':
            f.r[0] = readReg(f,1); f.pc = 13; break;
          case '4:13':
            returnValue(readReg(f,0)); break;
          case '4:14':
            f.r[1] = consumeException(f); f.pc = 15; break;
          case '4:15':
            f.s[2] = readReg(f,1); f.pc = 16; break;
          case '4:16':
            f.r[1] = readSlot(f,2); f.pc = 17; break;
          case '4:17':
            invoke("print",[readReg(f,1)]); f.pc = 18; break;
          case '4:18':
            f.r[1] = CONSTANTS[6]; f.pc = 19; break;
          case '4:19':
            f.r[0] = readReg(f,1); f.pc = 20; break;
          case '4:20':
            returnValue(readReg(f,0)); break;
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
