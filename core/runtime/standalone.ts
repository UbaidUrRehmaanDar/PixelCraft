import type { JsArtifact } from '../target/jsgen.ts';
import { buildExecutionWorkerSource } from './workerSource.ts';

export interface StandaloneOptions {
  title?: string;
  fileName?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function scriptJson(value: string): string {
  return JSON.stringify(value).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}

/**
 * Builds one offline, self-contained HTML file. The only executable program is
 * the generated assembly-derived module; no PixelCraft source or AST is
 * shipped and no network/CDN asset is referenced.
 */
export function buildStandaloneHtml(artifact: JsArtifact, options: StandaloneOptions = {}): string {
  if (artifact.status !== 'ok') throw new Error('Refusing to export a failed JavaScript artifact.');
  const workerSource = buildExecutionWorkerSource(artifact);
  const title = options.title ?? 'PixelCraft program';
  const fileName = options.fileName ?? 'pixelcraft-program.pxl';
  const width = Math.max(1, Math.min(4096, artifact.metadata.canvas.width));
  const height = Math.max(1, Math.min(4096, artifact.metadata.canvas.height));
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' blob:; worker-src blob:; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'none'">
<title>${escapeHtml(title)} — PixelCraft standalone</title>
<style>
:root { color-scheme: dark; --bg:#0b0e17; --panel:#131826; --line:#2a3246; --ink:#e8edf7; --muted:#93a0b8; --accent:#7dd3fc; --ok:#34d399; --bad:#fb7185; }
* { box-sizing: border-box; }
body { margin:0; background:var(--bg); color:var(--ink); font:14px/1.5 "Segoe UI", system-ui, sans-serif; }
header { display:flex; flex-wrap:wrap; gap:12px; align-items:center; padding:14px 20px; border-bottom:1px solid var(--line); background:var(--panel); }
h1 { font-size:16px; margin:0; }
.badge { border:1px solid var(--line); border-radius:999px; padding:2px 9px; color:var(--muted); font-size:12px; }
main { display:grid; grid-template-columns:minmax(0,1fr) 360px; gap:16px; padding:16px; max-width:1280px; margin:0 auto; }
section { background:var(--panel); border:1px solid var(--line); border-radius:12px; padding:14px; }
canvas { display:block; width:100%; height:auto; max-height:70vh; object-fit:contain; background:#0a0d16; border-radius:8px; border:1px solid var(--line); }
button, select { background:#1d2639; color:var(--ink); border:1px solid var(--line); border-radius:7px; padding:6px 11px; font:inherit; cursor:pointer; }
button.primary { background:#1e4a67; border-color:#2c729b; }
button:disabled { opacity:.45; cursor:not-allowed; }
.controls { display:flex; flex-wrap:wrap; gap:8px; margin-top:12px; align-items:center; }
.stats { display:flex; flex-wrap:wrap; gap:12px; color:var(--muted); font-size:12px; margin-top:10px; }
pre { margin:0; white-space:pre-wrap; overflow-wrap:anywhere; max-height:300px; overflow:auto; font:12px/1.5 ui-monospace, SFMono-Regular, Consolas, monospace; }
.log { border-top:1px solid var(--line); margin-top:12px; padding-top:10px; }
.error { color:var(--bad); white-space:pre-wrap; margin-top:10px; }
.note { color:var(--muted); font-size:12px; }
@media (max-width:860px) { main { grid-template-columns:1fr; } }
</style>
</head>
<body>
<header>
  <h1>PixelCraft standalone — ${escapeHtml(title)}</h1>
  <span class="badge">PCASM → JS</span>
  <span class="badge">offline · no network</span>
  <span class="badge">${escapeHtml(fileName)}</span>
</header>
<main>
  <section>
    <canvas id="surface" width="${width}" height="${height}" aria-label="Program canvas"></canvas>
    <div class="controls">
      <button id="run" class="primary" type="button">Run</button>
      <button id="pause" type="button">Pause</button>
      <button id="step" type="button">Step</button>
      <button id="stop" type="button">Stop</button>
      <button id="restart" type="button">Restart</button>
      <label class="note">Speed <select id="speed"><option value="1">1×</option><option value="2">2×</option><option value="4">4×</option></select></label>
    </div>
    <div class="stats">
      <span id="status">not run</span><span id="frame">frame 0</span><span id="time">t 0.000s</span>
      <span id="size">${width} × ${height}</span><span id="drawcount">0 draws</span>
    </div>
    <p id="error" class="error" hidden></p>
  </section>
  <section>
    <h2 style="font-size:14px;margin:0 0 8px">Console</h2>
    <pre id="log" aria-live="polite"></pre>
    <div class="log note">
      Generated from verified assembly text. Assembly hash
      <code>${escapeHtml(artifact.metadata.assemblyTextHash.slice(0, 16))}…</code><br>
      JS hash <code>${escapeHtml(artifact.metadata.sourceHash.slice(0, 16))}…</code>
    </div>
  </section>
</main>
<script>
(function () {
'use strict';
var WORKER_SOURCE = ${scriptJson(workerSource)};
var canvas = document.getElementById('surface');
var ctx = canvas.getContext('2d');
var statusEl = document.getElementById('status');
var frameEl = document.getElementById('frame');
var timeEl = document.getElementById('time');
var drawEl = document.getElementById('drawcount');
var logEl = document.getElementById('log');
var errorEl = document.getElementById('error');
var speedEl = document.getElementById('speed');
var worker = null;
var url = null;
var raf = 0;
var running = false;
var inFlight = false;
var lastTimestamp = 0;
var debt = 0;
var runToken = 0;
var lines = [];
var draws = 0;
var createUrl = window.URL || window.webkitURL;
function setEnabled(id, enabled) { document.getElementById(id).disabled = !enabled; }
function appendLines(values, dropped) {
  for (var i = 0; i < values.length; i += 1) lines.push(String(values[i]));
  if (dropped > 0) lines.push('… ' + dropped + ' earlier line(s) dropped');
  while (lines.length > 200) lines.shift();
  logEl.textContent = lines.join('\\n');
}
function fail(message) {
  errorEl.hidden = false;
  errorEl.textContent = String(message);
  running = false;
  inFlight = false;
  statusEl.textContent = 'error';
  if (raf) cancelAnimationFrame(raf);
  raf = 0;
}
function terminate() {
  running = false;
  inFlight = false;
  if (raf) cancelAnimationFrame(raf);
  raf = 0;
  if (worker) { worker.terminate(); worker = null; }
  if (url) { createUrl.revokeObjectURL(url); url = null; }
}
function drawCommands(commands) {
  for (var i = 0; i < commands.length; i += 1) {
    var command = commands[i];
    if (!command || typeof command !== 'object') continue;
    draws += 1;
    if (command.op === 'clear') { ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.fillStyle = '#0a0d16'; ctx.fillRect(0, 0, canvas.width, canvas.height); }
    else if (command.op === 'fillRect') { ctx.fillStyle = String(command.color); ctx.fillRect(Number(command.x), Number(command.y), Number(command.w), Number(command.h)); }
    else if (command.op === 'arc') { ctx.fillStyle = String(command.color); ctx.beginPath(); ctx.arc(Number(command.x), Number(command.y), Number(command.r), 0, Math.PI * 2); ctx.fill(); }
    else if (command.op === 'line') { ctx.strokeStyle = String(command.color); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(Number(command.x1), Number(command.y1)); ctx.lineTo(Number(command.x2), Number(command.y2)); ctx.stroke(); }
    else if (command.op === 'pixel') { ctx.fillStyle = String(command.color); ctx.fillRect(Number(command.x), Number(command.y), 1, 1); }
    else if (command.op === 'text') { ctx.fillStyle = String(command.color); ctx.font = '16px ui-monospace, monospace'; ctx.textBaseline = 'top'; ctx.fillText(String(command.text), Number(command.x), Number(command.y)); }
  }
  drawEl.textContent = draws + ' draws';
}
function applyState(state, trace) {
  if (!state) return;
  statusEl.textContent = state.error ? 'error (' + state.error.code + ')' : drawingStatus;
  frameEl.textContent = 'frame ' + state.frame;
  timeEl.textContent = 't ' + Number(state.time || 0).toFixed(3) + 's';
  if (state.canvas && state.canvas.width && (canvas.width !== state.canvas.width || canvas.height !== state.canvas.height)) {
    canvas.width = state.canvas.width;
    canvas.height = state.canvas.height;
  }
  if (state.error) fail(state.error.message + (state.error.pc ? ' at ' + state.error.pc.functionName + ':' + state.error.pc.pc : ''));
  if (trace && trace.truncated) lines.push('… trace truncated');
}
var drawingStatus = 'running';
function schedule() {
  if (!running) return;
  if (raf) cancelAnimationFrame(raf);
  raf = requestAnimationFrame(loop);
}
function loop(timestamp) {
  if (!running) return;
  if (!lastTimestamp) lastTimestamp = timestamp;
  var elapsed = Math.min(0.25, (timestamp - lastTimestamp) / 1000);
  lastTimestamp = timestamp;
  debt += elapsed * 60 * Number(speedEl.value || 1);
  if (!inFlight) {
    var ticks = Math.min(5, Math.floor(debt));
    if (ticks > 0) {
      debt -= ticks;
      inFlight = true;
      worker.postMessage({ version: 1, type: 'tick', runId: String(runToken), ticks: ticks });
    }
  } else if (debt > 10) { debt = 5; }
  raf = requestAnimationFrame(loop);
}
function start() {
  terminate();
  runToken += 1;
  lines = [];
  draws = 0;
  debt = 0;
  lastTimestamp = 0;
  logEl.textContent = '';
  errorEl.hidden = true;
  ctx.setTransform(1,0,0,1,0,0);
  ctx.clearRect(0,0,canvas.width,canvas.height);
  try {
    var blob = new Blob([WORKER_SOURCE], { type: 'text/javascript' });
    url = createUrl.createObjectURL(blob);
    worker = new Worker(url);
  } catch (caught) {
    fail('RUN006: This browser could not start the isolated execution worker. Open the Studio through its local server. ' + caught);
    return;
  }
  statusEl.textContent = 'starting';
  worker.onerror = function (event) { fail('RUN006: Worker failed: ' + (event.message || 'unknown error')); };
  worker.onmessage = function (event) {
    var message = event.data;
    if (!message || message.version !== 1) return;
    if (message.type === 'ready' || message.type === 'tick') {
      inFlight = false;
      applyState(message.state, message.trace);
      if (message.batch) { appendLines(message.batch.output || [], message.batch.droppedLines || 0); drawCommands(message.batch.draws || []); }
      if (message.state && message.state.error) { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; return; }
      if (message.type === 'ready') { running = true; drawingStatus = 'running'; statusEl.textContent = 'running'; schedule(); }
      return;
    }
    if (message.type === 'error') fail('RUN006: ' + message.message);
  };
  worker.postMessage({ version: 1, type: 'start', runId: String(runToken) });
}
function pause() { running = false; inFlight = false; drawingStatus = 'paused'; statusEl.textContent = 'paused'; if (raf) cancelAnimationFrame(raf); raf = 0; }
function step() {
  pause();
  if (!worker) return;
  inFlight = true;
  worker.postMessage({ version: 1, type: 'tick', runId: String(runToken), ticks: 1 });
}
function stop() { terminate(); statusEl.textContent = 'stopped'; drawingStatus = 'stopped'; }
document.getElementById('run').onclick = start;
document.getElementById('pause').onclick = pause;
document.getElementById('step').onclick = step;
document.getElementById('stop').onclick = stop;
document.getElementById('restart').onclick = start;
})();
</script>
</body>
</html>`;
}
