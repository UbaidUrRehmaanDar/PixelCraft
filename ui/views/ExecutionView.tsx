import { CanvasSurface } from '../runtime/CanvasSurface.tsx';
import type { ExecutionState } from '../runtime/useExecution.ts';
import type { JsArtifact } from '../../core/target/jsgen.ts';

export type ExecutionMode = 'vm-trace' | 'canvas' | 'execution-errors';

function show(value: unknown): string {
  if (value === undefined || value === null) return '·';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' && Object.is(value, -0)) return '-0';
  return String(value);
}

function stateBadge(state: ExecutionState): string {
  if (state.status === 'error') return 'badge error';
  if (state.status === 'running' || state.status === 'paused' || state.status === 'stopped') return 'badge ok';
  if (state.status === 'starting') return 'badge warning';
  return 'badge warning';
}

export function ExecutionView({
  mode,
  state,
  js,
  stale,
  onBack,
}: {
  mode: ExecutionMode;
  state: ExecutionState;
  js: JsArtifact | null;
  stale: boolean;
  onBack: () => void;
}) {
  if (state.status === 'idle' || !js) {
    return (
      <div className="phase-view" data-testid="execution-not-run">
        <header className="phase-head">
          <div>
            <p className="eyebrow">Execution</p>
            <h1>{mode === 'canvas' ? 'Canvas execution' : mode === 'execution-errors' ? 'Runtime errors' : 'VM trace'}</h1>
            <p className="phase-summary">
              Execution has not run. Run uses the verified assembly-derived JavaScript in an isolated
              worker; no AST or source-level JavaScript path exists.
            </p>
          </div>
          <button type="button" className="button small" onClick={onBack}>
            Back
          </button>
        </header>
        <section className="card">
          <h2>How to produce real runtime evidence</h2>
          <ol className="step-list">
            <li>Compile a valid program, or press Run to compile and execute.</li>
            <li>The app serializes PCASM text, assembles it, verifies it, then generates JavaScript.</li>
            <li>The worker executes that generated module with fixed tick scheduling and bounded logs.</li>
          </ol>
          <p className="muted">No runtime state, trace, draw command or console line is invented here.</p>
        </section>
      </div>
    );
  }

  const canvasWidth = js.metadata.canvas.width;
  const canvasHeight = js.metadata.canvas.height;
  const recentTrace = state.trace.slice(-120);
  const errorMapping = state.error?.pc
    ? js.debugMap.find(
        (entry) => entry.functionName === state.error?.pc?.functionName && entry.pc === state.error?.pc?.pc,
      )
    : undefined;

  return (
    <div className="phase-view" data-testid={`execution-${mode}`}>
      <header className="phase-head">
        <div>
          <p className="eyebrow">Execution · {state.engine ?? 'PCASM → JS worker'}</p>
          <h1>{mode === 'canvas' ? 'Canvas execution' : mode === 'execution-errors' ? 'Runtime errors' : 'VM trace'}</h1>
          <p className="phase-summary">
            Instrumented generated-JS dispatcher, not the reference VM oracle. Fixed simulation
            timestep 1/60 s; playback speed changes scheduling only.
          </p>
        </div>
        <div className="phase-actions">
          <span className={stateBadge(state)}>{state.status}</span>
          {stale ? <span className="badge warning">stale</span> : null}
          <button type="button" className="button small" onClick={onBack}>
            Back
          </button>
        </div>
      </header>

      <section className="metric-row">
        <div className="metric">
          <span>Run</span>
          <strong>{state.runId ?? '—'}</strong>
        </div>
        <div className="metric">
          <span>Frame</span>
          <strong data-testid="execution-frame">{state.frame}</strong>
        </div>
        <div className="metric">
          <span>Time</span>
          <strong>{state.time.toFixed(3)} s</strong>
        </div>
        <div className="metric">
          <span>Instructions</span>
          <strong>{state.instructions}</strong>
        </div>
        <div className="metric">
          <span>Frames peak</span>
          <strong>{state.framesPeak}</strong>
        </div>
        <div className="metric">
          <span>Draws retained</span>
          <strong>{state.draws.length}</strong>
        </div>
      </section>

      {mode === 'canvas' ? (
        <>
          <section className="card">
            <h2>Canvas</h2>
            <CanvasSurface width={canvasWidth} height={canvasHeight} draws={state.draws} stale={stale} />
            <p className="muted">
              {canvasWidth} × {canvasHeight} logical pixels · backend <code>{js.metadata.backend}</code> · assembly hash{' '}
              <code>{js.metadata.assemblyTextHash.slice(0, 16)}…</code>
            </p>
          </section>
          <section className="card">
            <h2>Console</h2>
            <pre className="log-block" data-testid="execution-console">
              {state.output.length > 0 ? state.output.join('\n') : '(no output)'}
              {state.droppedLines > 0 ? `\n… ${state.droppedLines} earlier line(s) dropped` : ''}
            </pre>
          </section>
          <section className="card">
            <h2>Last draw commands</h2>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Command</th>
                    <th>Arguments</th>
                  </tr>
                </thead>
                <tbody>
                  {state.draws.slice(-25).map((draw, index) => (
                    <tr key={`${index}-${draw.op}`}>
                      <td>{Math.max(0, state.draws.length - 25) + index + 1}</td>
                      <td>
                        <code>{draw.op}</code>
                      </td>
                      <td>
                        <code>
                          {draw.op === 'fillRect'
                            ? `${show(draw.x)}, ${show(draw.y)}, ${show(draw.w)}, ${show(draw.h)}, ${draw.color}`
                            : draw.op === 'arc'
                              ? `${show(draw.x)}, ${show(draw.y)}, r=${show(draw.r)}, ${draw.color}`
                              : draw.op === 'line'
                                ? `${show(draw.x1)}, ${show(draw.y1)} → ${show(draw.x2)}, ${show(draw.y2)}, ${draw.color}`
                                : draw.op === 'pixel'
                                  ? `${show(draw.x)}, ${show(draw.y)}, ${draw.color}`
                                  : draw.op === 'text'
                                    ? JSON.stringify(draw.text) + `, ${draw.x}, ${draw.y}, ${draw.color}`
                                    : 'entire canvas'}
                        </code>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : null}

      {mode === 'vm-trace' ? (
        <section className="card">
          <h2>Instruction trace</h2>
          <p className="muted">
            Before-state samples from the generated dispatcher. The worker trace is bounded; rows are
            newest last{state.traceTruncated ? ' and earlier events were dropped' : ''}.
          </p>
          <div className="table-wrap">
            <table data-testid="execution-trace-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Frame / time</th>
                  <th>Function : PC</th>
                  <th>Opcode</th>
                  <th>Registers</th>
                  <th>Slots / handlers</th>
                  <th>Assembly / source</th>
                </tr>
              </thead>
              <tbody>
                {recentTrace.map((event, index) => {
                  const mapped = js.debugMap.find(
                    (entry) => entry.functionName === event.functionName && entry.pc === event.pc,
                  );
                  return (
                    <tr key={`${event.functionName}-${event.pc}-${index}`}>
                      <td>{Math.max(0, state.trace.length - recentTrace.length) + index + 1}</td>
                      <td>
                        f{event.frame} · {event.time.toFixed(3)}s
                      </td>
                      <td>
                        <code>
                          {event.functionName}:{event.pc}
                        </code>
                      </td>
                      <td>
                        <code>{event.opcode}</code>
                      </td>
                      <td className="compact">
                        {event.registers.map((value, register) => `R${register}=${show(value)}`).join(' ')}
                      </td>
                      <td className="compact">
                        {event.slots.length > 0 ? event.slots.map((value, slot) => `S${slot}=${show(value)}`).join(' ') : '—'}
                        {event.handlers.length > 0 ? ` · H=[${event.handlers.join(', ')}]` : ''}
                      </td>
                      <td>
                        {mapped ? (
                          <small>
                            asm {mapped.assemblyLine} · js {mapped.jsStartLine}
                            {mapped.sourceLine ? ` · source ${mapped.sourceLine}:${mapped.sourceColumn ?? 1}` : ''}
                          </small>
                        ) : (
                          <small>unmapped PC</small>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {recentTrace.length === 0 ? <p className="muted">The worker returned no instruction samples.</p> : null}
          </div>
        </section>
      ) : null}

      {mode === 'execution-errors' ? (
        <>
          <section className="card">
            <h2>Runtime status</h2>
            {state.error ? (
              <div className="diagnostic-card error" data-testid="execution-error">
                <strong>{state.error.code}</strong>
                <p>{state.error.message}</p>
                {state.error.pc ? (
                  <p>
                    At <code>{state.error.pc.functionName}:{state.error.pc.pc}</code>
                    {errorMapping
                      ? ` · assembly line ${errorMapping.assemblyLine} · generated JS line ${errorMapping.jsStartLine}${
                          errorMapping.sourceLine
                            ? ` · source ${errorMapping.sourceLine}:${errorMapping.sourceColumn ?? 1}`
                            : ''
                        }`
                      : ''}
                  </p>
                ) : null}
                {state.error.callStack && state.error.callStack.length > 0 ? (
                  <pre className="log-block">{state.error.callStack.map((frame) => `${frame.functionName}:${frame.pc}`).join('\n')}</pre>
                ) : null}
                {state.error.value !== undefined ? <p>Thrown value: {JSON.stringify(state.error.value)}</p> : null}
              </div>
            ) : (
              <p className="muted" data-testid="execution-no-error">
                No uncaught runtime error in this run. A caught user exception is an event, not a
                failed compile.
              </p>
            )}
            <p className="muted">
              Reference VM comparison is available under Target → Assembly and in differential tests.
              This page shows the production generated-JS worker only.
            </p>
          </section>
          <section className="card">
            <h2>Caught and uncaught throw events</h2>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Frame</th>
                    <th>Value</th>
                    <th>Caught</th>
                  </tr>
                </thead>
                <tbody>
                  {state.throwEvents.map((event, index) => (
                    <tr key={`${index}-${event.value}`}>
                      <td>{index + 1}</td>
                      <td>{event.frame}</td>
                      <td>
                        <code>{event.value}</code>
                      </td>
                      <td>{event.caught ? 'yes' : 'no'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {state.throwEvents.length === 0 ? <p className="muted">No user throws were observed.</p> : null}
            </div>
          </section>
        </>
      ) : null}

      <section className="card">
        <h2>Provenance</h2>
        <p className="muted">
          Generated JS hash <code>{js.metadata.sourceHash.slice(0, 16)}…</code> · assembly hash{' '}
          <code>{js.metadata.assemblyTextHash.slice(0, 16)}…</code> · {js.metadata.instructionCount} mapped
          instruction case(s). The worker never imports source text, tokens, CST, AST or TAC.
        </p>
      </section>
    </div>
  );
}
