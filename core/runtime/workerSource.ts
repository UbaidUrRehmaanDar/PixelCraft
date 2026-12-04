import { RUNTIME_PROTOCOL_VERSION } from './protocol.ts';
import type { JsArtifact } from '../target/jsgen.ts';

const WORKER_PRELUDE = `/* PixelCraft execution worker: fixed host runtime + generated PCASM-to-JS dispatcher. */
'use strict';
var PROTOCOL = ${RUNTIME_PROTOCOL_VERSION};
var MAX_DRAW = 10000;
var MAX_LINES = 2000;
var MAX_BYTES = 1048576;
var MAX_STRING = 1048576;
var output = [];
var draws = [];
var throwEvents = [];
var hostLog = [];
var dropped = 0;
var bytes = 0;
var frame = 0;
var time = 0;
function fail(code, message) {
  var error = new Error(message);
  error.pcasmCode = code;
  throw error;
}
function numberArg(name, args, index) {
  var value = args[index];
  if (typeof value !== 'number' || !isFinite(value)) fail('RUN004', name + ' argument ' + (index + 1) + ' is not a finite number.');
  return value;
}
function colorArg(name, args, index) {
  var value = args[index];
  if (typeof value !== 'string' || !/^#[0-9a-fA-F]{3,8}$/.test(value)) fail('RUN004', name + ' color is not a valid color value.');
  return value;
}
function hex(value) {
  return Math.max(0, Math.min(255, Math.trunc(value))).toString(16).padStart(2, '0');
}
function formatValue(value) {
  if (typeof value === 'number' && Object.is(value, -0)) return '-0';
  return String(value);
}
function retain(line) {
  if (line.length > MAX_STRING) fail('RUN007', 'Console line exceeds ' + MAX_STRING + ' characters.');
  var size = new TextEncoder().encode(line).length;
  if (size > MAX_BYTES) fail('RUN007', 'Console output exceeds ' + MAX_BYTES + ' bytes.');
  output.push(line);
  bytes += size;
  while (output.length > MAX_LINES || bytes > MAX_BYTES) {
    var removed = output.shift();
    if (removed === undefined) break;
    bytes -= new TextEncoder().encode(removed).length;
    dropped += 1;
  }
}
function pushDraw(draw) {
  if (draws.length >= MAX_DRAW) fail('RUN004', 'Draw command limit ' + MAX_DRAW + ' reached.');
  draws.push(draw);
}
var host = {
  invoke: function (name, args, context) {
    frame = context && typeof context.frame === 'number' ? context.frame : frame;
    time = context && typeof context.time === 'number' ? context.time : time;
    var result;
    var draw;
    if (name === 'print') {
      retain(formatValue(args[0]));
    } else if (name === 'rgb') {
      result = '#' + hex(numberArg(name, args, 0)) + hex(numberArg(name, args, 1)) + hex(numberArg(name, args, 2));
    } else if (name === 'rgba') {
      var alpha = numberArg(name, args, 3);
      result = '#' + hex(numberArg(name, args, 0)) + hex(numberArg(name, args, 1)) + hex(numberArg(name, args, 2)) + hex(Math.round(Math.max(0, Math.min(1, alpha)) * 255));
    } else if (name === 'clear') {
      draw = { op: 'clear' };
    } else if (name === 'draw_rect') {
      draw = { op: 'fillRect', x: numberArg(name, args, 0), y: numberArg(name, args, 1), w: numberArg(name, args, 2), h: numberArg(name, args, 3), color: colorArg(name, args, 4) };
    } else if (name === 'draw_circle') {
      var radius = numberArg(name, args, 2);
      if (radius < 0) fail('RUN004', 'draw_circle radius must not be negative.');
      draw = { op: 'arc', x: numberArg(name, args, 0), y: numberArg(name, args, 1), r: radius, color: colorArg(name, args, 3) };
    } else if (name === 'draw_line') {
      draw = { op: 'line', x1: numberArg(name, args, 0), y1: numberArg(name, args, 1), x2: numberArg(name, args, 2), y2: numberArg(name, args, 3), color: colorArg(name, args, 4) };
    } else if (name === 'draw_pixel') {
      draw = { op: 'pixel', x: numberArg(name, args, 0), y: numberArg(name, args, 1), color: colorArg(name, args, 2) };
    } else if (name === 'draw_text') {
      var text = String(args[0]);
      if (text.length > MAX_STRING) fail('RUN007', 'draw_text exceeds ' + MAX_STRING + ' characters.');
      draw = { op: 'text', text: text, x: numberArg(name, args, 1), y: numberArg(name, args, 2), color: colorArg(name, args, 3) };
    } else {
      fail('RUN005', 'Unknown host ' + name + '.');
    }
    if (draw) pushDraw(draw);
    hostLog.push({ seq: hostLog.length + 1, builtin: name, args: args, result: result, frame: frame, time: time, draw: draw });
    return result;
  },
  event: function (event) {
    throwEvents.push(event);
  }
};
function resetHost() {
  output = [];
  draws = [];
  throwEvents = [];
  hostLog = [];
  dropped = 0;
  bytes = 0;
  frame = 0;
  time = 0;
}
function drain() {
  var batch = { output: output, draws: draws, events: throwEvents, hostLog: hostLog, droppedLines: dropped };
  output = [];
  draws = [];
  throwEvents = [];
  hostLog = [];
  dropped = 0;
  return batch;
}
function post(message) {
  message.version = PROTOCOL;
  self.postMessage(message);
}
`;

const WORKER_BOOTSTRAP = `
var api = null;
var currentRunId = '';
var lastState = null;
function readyState() {
  return lastState || {
    status: 'ok', initialized: false, halted: false, instructions: 0, framesPeak: 0,
    frame: 0, time: 0, globals: [], canvas: { width: 0, height: 0 }, hasRender: false,
    traceTruncated: false, error: null
  };
}
self.onmessage = function (event) {
  var message = event.data;
  if (!message || message.version !== PROTOCOL || typeof message.type !== 'string') {
    post({ type: 'error', message: 'Invalid runtime protocol message.' });
    return;
  }
  try {
    if (message.type === 'start') {
      currentRunId = String(message.runId || '');
      resetHost();
      api = self.PixelCraftCreateProgram(host);
      if (!api || typeof api.init !== 'function' || typeof api.tick !== 'function') {
        throw new Error('Generated program does not expose init/tick.');
      }
      api.setTrace(true);
      lastState = api.init();
      post({ type: 'ready', state: lastState, batch: drain(), trace: api.takeTrace() });
      return;
    }
    if (message.type === 'tick') {
      if (!api || message.runId !== currentRunId) {
        post({ type: 'error', message: 'Stale or unstarted execution tick.', state: readyState() });
        return;
      }
      var ticks = Number(message.ticks);
      if (!Number.isInteger(ticks) || ticks < 1 || ticks > 5) {
        post({ type: 'error', message: 'Tick count must be an integer from 1 to 5.', state: readyState() });
        return;
      }
      if (lastState && lastState.error) {
        post({ type: 'tick', state: lastState, batch: drain(), trace: api.takeTrace() });
        return;
      }
      for (var index = 0; index < ticks; index += 1) {
        lastState = api.tick();
        if (lastState && lastState.error) break;
      }
      post({ type: 'tick', state: lastState, batch: drain(), trace: api.takeTrace() });
      return;
    }
    if (message.type === 'stop') {
      post({ type: 'stopped' });
      self.close();
      return;
    }
    post({ type: 'error', message: 'Unknown runtime command ' + message.type + '.', state: readyState() });
  } catch (caught) {
    post({
      type: 'error',
      message: String(caught && caught.message ? caught.message : caught),
      state: readyState()
    });
  }
};
`;

export function buildExecutionWorkerSource(artifact: Pick<JsArtifact, 'source' | 'metadata'>): string {
  if (!artifact.source) throw new Error('Cannot build an execution worker without generated JavaScript.');
  const header = [
    '/* Generated execution worker. Do not edit: rebuilt from verified PCASM assembly. */',
    `/* assemblyHash=${artifact.metadata.assemblyTextHash} jsHash=${artifact.metadata.sourceHash} */`,
    `/* backend=${artifact.metadata.backend} */`,
  ].join('\n');
  return [header, WORKER_PRELUDE, artifact.source, WORKER_BOOTSTRAP].join('\n');
}
