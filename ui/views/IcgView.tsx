import { useMemo, useState } from 'react';
import type { CfgResult, FunctionCfg, TacGenerationResult } from '../../core/icg/index.ts';
import {
  formatTac,
  instructionText,
  toIndirectTriples,
  toQuadruples,
  toTriples,
} from '../../core/icg/index.ts';
import { runTac, type TacRunResult } from '../../core/icg/interpreter.ts';
import type { GraphEdge, GraphNode } from '../diagrams/AutomatonGraph.tsx';
import { FlowGraph } from '../diagrams/FlowGraph.tsx';

export type IcgMode =
  | 'tac'
  | 'quadruples'
  | 'triples'
  | 'indirect-triples'
  | 'backpatching'
  | 'basic-blocks'
  | 'cfg'
  | 'tac-interpreter';

export interface IcgArtifacts {
  generation: TacGenerationResult;
  cfg: CfgResult;
}

const MODE_TITLES: Record<IcgMode, string> = {
  tac: 'Three-address code',
  quadruples: 'Quadruples',
  triples: 'Triples',
  'indirect-triples': 'Indirect triples',
  backpatching: 'Backpatching trace',
  'basic-blocks': 'Basic blocks',
  cfg: 'Control-flow graph',
  'tac-interpreter': 'TAC interpreter',
};

const MODE_INTRO: Record<IcgMode, string> = {
  tac: 'Typed, non-SSA IR with resolved slots, labels, effects and source origins. This is the artifact later phases must consume.',
  quadruples: 'Each row is (op, arg1, arg2, result). CALL/HOST keep their argument vectors in the meta column.',
  triples: 'Intermediate temps are referenced by the row that produced them. Temp IDs are unique in this IR, so this reference is unambiguous.',
  'indirect-triples': 'Stable triples plus a pointer order. The pointer order is the identity here; reordering is an optimization, not a G6 rewrite.',
  backpatching: 'Real mutation of unresolved target fields. Every patch is recorded; a second patch or a leftover "?" is ICG001.',
  'basic-blocks': 'Leaders are the function entry, labels and instructions after terminators. Terminator and handler depth are shown per block.',
  cfg: 'Normal and exceptional edges. Calls and throws use the nearest active local handler; there are no cross-function CFG edges.',
  'tac-interpreter': 'Independent lab interpreter and oracle. It is not the production Run path; assembly-derived JS is mandatory later.',
};

function formatSpan(span: { line: number; col: number }): string {
  return `${span.line}:${span.col}`;
}

function functionLabel(name: string, kind: string, count: number): string {
  return `${name} (${kind}, ${count} instr)`;
}

function InstructionTable({ generation, functionId }: { generation: TacGenerationResult; functionId: string }) {
  const fn = generation.program.functions.find((candidate) => candidate.id === functionId);
  if (!fn) return <p className="honest-note">Function not found.</p>;
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th scope="col">ID</th>
            <th scope="col">Op</th>
            <th scope="col">Instruction</th>
            <th scope="col">Type</th>
            <th scope="col">Effect</th>
            <th scope="col">Source</th>
            <th scope="col">Origin</th>
          </tr>
        </thead>
        <tbody>
          {fn.instructions.map((instruction) => (
            <tr key={instruction.id}>
              <td><code>{instruction.id}</code></td>
              <td><code>{instruction.op}</code></td>
              <td><code>{instructionText(instruction)}</code></td>
              <td>
                {'resultType' in instruction
                  ? <code>{instruction.resultType}</code>
                  : instruction.op === 'LOAD_SLOT' || instruction.op === 'STORE_SLOT'
                    ? <code>{instruction.slot.type}</code>
                    : '—'}
              </td>
              <td>{instruction.effect}</td>
              <td>{formatSpan(instruction.span)}</td>
              <td><code>{instruction.originIds.join(', ')}</code></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RepresentationTable({ generation, functionId, kind }: { generation: TacGenerationResult; functionId: string; kind: 'quad' | 'triple' }) {
  const fn = generation.program.functions.find((candidate) => candidate.id === functionId);
  if (!fn) return <p className="honest-note">Function not found.</p>;
  if (kind === 'quad') {
    const rows = toQuadruples(fn);
    return (
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">#</th>
              <th scope="col">Instruction</th>
              <th scope="col">Op</th>
              <th scope="col">arg1</th>
              <th scope="col">arg2</th>
              <th scope="col">result</th>
              <th scope="col">Effect</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>{row.index}</td>
                <td><code>{row.id}</code></td>
                <td><code>{row.op}</code></td>
                <td><code>{row.arg1 || '—'}</code></td>
                <td><code>{row.arg2 || '—'}</code></td>
                <td><code>{row.result || '—'}</code></td>
                <td>{row.meta}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  const rows = toTriples(fn);
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th scope="col">Row</th>
            <th scope="col">Op</th>
            <th scope="col">arg1</th>
            <th scope="col">arg2</th>
            <th scope="col">Produced</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.index}>
              <td>{row.index}</td>
              <td><code>{row.op}</code></td>
              <td><code>{row.arg1 || '—'}</code></td>
              <td><code>{row.arg2 || '—'}</code></td>
              <td><code>{row.destination || '—'}</code></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function IndirectTable({ generation, functionId }: { generation: TacGenerationResult; functionId: string }) {
  const fn = generation.program.functions.find((candidate) => candidate.id === functionId);
  if (!fn) return <p className="honest-note">Function not found.</p>;
  const indirect = toIndirectTriples(fn);
  return (
    <>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th scope="col">Pointer</th><th scope="col">Triple row</th></tr>
          </thead>
          <tbody>
            {indirect.pointers.map((pointer, index) => (
              <tr key={`${pointer}-${index}`}>
                <td>{index}</td>
                <td><code>{pointer}</code></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="honest-note">{indirect.note}</p>
      <RepresentationTable generation={generation} functionId={functionId} kind="triple" />
    </>
  );
}

export function IcgView({
  mode,
  artifacts,
  onBack,
}: {
  mode: IcgMode;
  artifacts: IcgArtifacts | null;
  onBack: () => void;
}) {
  const [functionId, setFunctionId] = useState<string>('');
  const [selectedBlock, setSelectedBlock] = useState<string>('');
  const [renderTicks, setRenderTicks] = useState(0);
  const [maxSteps, setMaxSteps] = useState(10000);
  const [runResult, setRunResult] = useState<TacRunResult | null>(null);

  const generation = artifacts?.generation;
  const cfg = artifacts?.cfg;
  const selected = useMemo(
    () =>
      generation?.program.functions.find((fn) => fn.id === functionId) ??
      generation?.program.functions[0] ??
      null,
    [generation, functionId],
  );
  const functionCfg: FunctionCfg | null =
    cfg?.functions.find((fn) => fn.functionId === selected?.id) ?? cfg?.functions[0] ?? null;
  const block = functionCfg?.blocks.find((candidate) => candidate.id === selectedBlock) ?? functionCfg?.blocks[0] ?? null;

  if (!artifacts || !generation || !cfg) {
    return (
      <div className="phase-view">
        <div className="phase-head">
          <div>
            <p className="eyebrow">ICG · Phase 6</p>
            <h1>{MODE_TITLES[mode]}</h1>
          </div>
          <button type="button" className="button small" onClick={onBack}>Back to overview</button>
        </div>
        <section className="panel">
          <h2>No intermediate code yet</h2>
          <p className="honest-note">
            Press Compile. Lexical, syntax and semantic analysis must succeed first. No TAC,
            quadruples or CFG are invented when an earlier phase fails.
          </p>
        </section>
      </div>
    );
  }

  const graphNodes: GraphNode[] = functionCfg
    ? functionCfg.blocks.map((entry) => ({
        id: entry.id,
        label: entry.label ? `${entry.id} · ${entry.label}` : entry.id,
        category: entry.unreachable ? 'error' : entry.id === functionCfg.entry ? 'start' : 'plain',
        shape: 'rect' as const,
        title: `${entry.leaderReason}\n${entry.instructionIds.join('\n')}`,
      }))
    : [];
  const graphEdges: GraphEdge[] = functionCfg
    ? functionCfg.edges.map((edge) => ({
        from: edge.from,
        to: edge.to,
        label: edge.kind,
        category: edge.kind === 'exception' ? 'error' : edge.kind === 'jump' ? 'operator' : 'plain',
      }))
    : [];
  const run = () => {
    setRunResult(
      runTac(generation.program, {
        renderTicks,
        maxSteps,
        traceLimit: 1200,
      }),
    );
  };

  return (
    <div className="phase-view">
      <div className="phase-head">
        <div>
          <p className="eyebrow">ICG · Phase 6</p>
          <h1>{MODE_TITLES[mode]}</h1>
        </div>
        <div className="hero-actions">
          <span className={generation.status === 'ok' ? 'badge ok' : 'badge warning'}>
            {generation.status}
          </span>
          <button type="button" className="button small" onClick={onBack}>Back to overview</button>
        </div>
      </div>
      <p className="honest-note">{MODE_INTRO[mode]}</p>

      <section className="panel">
        <div className="semantic-stat-grid">
          <div><span>Instructions</span><strong>{generation.instructions.length}</strong></div>
          <div><span>Functions</span><strong>{generation.program.functions.length}</strong></div>
          <div><span>Blocks</span><strong>{cfg.functions.reduce((sum, fn) => sum + fn.blocks.length, 0)}</strong></div>
          <div><span>Backpatches</span><strong>{generation.backpatch.filter((event) => event.kind === 'patch').length}</strong></div>
          <div><span>ICG errors</span><strong>{generation.diagnostics.length + cfg.errors.length}</strong></div>
          <div><span>CFG</span><strong>{cfg.status}</strong></div>
        </div>
        <div className="grammar-lab-actions">
          <label className="field">
            <span className="sr-only">IR function</span>
            <select
              value={selected?.id ?? ''}
              onChange={(event) => {
                setFunctionId(event.target.value);
                setRunResult(null);
              }}
            >
              {generation.program.functions.map((fn) => (
                <option key={fn.id} value={fn.id}>
                  {functionLabel(fn.name, fn.kind, fn.instructions.length)}
                </option>
              ))}
            </select>
          </label>
          <span className="badge">canvas {generation.program.canvas.width}×{generation.program.canvas.height}</span>
          <span className="badge">{generation.program.globals.length} global(s)</span>
        </div>
        {generation.diagnostics.length > 0 ? (
          <ul className="diagnostic-list">
            {generation.diagnostics.map((diagnostic) => (
              <li className="diagnostic" key={diagnostic.id}>
                <div className="diagnostic-head"><code>{diagnostic.code}</code><span>ICG</span></div>
                <p>{diagnostic.message}</p>
              </li>
            ))}
          </ul>
        ) : null}
        {cfg.errors.length > 0 ? (
          <ul className="diagnostic-list">
            {cfg.errors.map((error, index) => (
              <li className="diagnostic" key={`${error.code}-${index}`}>
                <div className="diagnostic-head"><code>{error.code}</code><span>CFG</span></div>
                <p>{error.message}</p>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      {mode === 'tac' ? (
        <section className="panel">
          <h2>TAC listing</h2>
          <p className="result-count">Unoptimized IR; every instruction has a source span and an effect.</p>
          {selected ? <InstructionTable generation={generation} functionId={selected.id} /> : null}
          <details className="graph-a11y">
            <summary>Copyable whole-program TAC</summary>
            <pre className="code-block"><code>{formatTac(generation.program)}</code></pre>
          </details>
        </section>
      ) : mode === 'quadruples' ? (
        <section className="panel">
          <h2>Quadruples</h2>
          {selected ? <RepresentationTable generation={generation} functionId={selected.id} kind="quad" /> : null}
        </section>
      ) : mode === 'triples' ? (
        <section className="panel">
          <h2>Triples</h2>
          {selected ? <RepresentationTable generation={generation} functionId={selected.id} kind="triple" /> : null}
        </section>
      ) : mode === 'indirect-triples' ? (
        <section className="panel">
          <h2>Indirect triples</h2>
          {selected ? <IndirectTable generation={generation} functionId={selected.id} /> : null}
        </section>
      ) : mode === 'backpatching' ? (
        <section className="panel">
          <h2>Actual patch log</h2>
          <p className="result-count">{generation.backpatch.length} events</p>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th scope="col">#</th><th scope="col">Kind</th><th scope="col">List</th><th scope="col">Detail</th><th scope="col">Patched</th></tr>
              </thead>
              <tbody>
                {generation.backpatch.map((event, index) => (
                  <tr key={`${event.kind}-${event.listId}-${index}`}>
                    <td>{index + 1}</td>
                    <td><code>{event.kind}</code></td>
                    <td>L{event.listId}</td>
                    <td>{event.detail}</td>
                    <td>{event.patched ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h3>Current targets</h3>
          {selected ? <InstructionTable generation={generation} functionId={selected.id} /> : null}
        </section>
      ) : mode === 'basic-blocks' ? (
        <section className="panel">
          <h2>Basic blocks</h2>
          {functionCfg ? (
            <>
              <p className="result-count">
                {functionCfg.blocks.length} blocks, {functionCfg.edges.length} edges, unreachable:{' '}
                {functionCfg.unreachable.length > 0 ? functionCfg.unreachable.join(', ') : 'none'}
              </p>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th scope="col">Block</th><th scope="col">Leader reason</th><th scope="col">Terminator</th><th scope="col">Depth</th><th scope="col">Pred</th><th scope="col">Succ</th><th scope="col">Unreachable</th></tr>
                  </thead>
                  <tbody>
                    {functionCfg.blocks.map((entry) => (
                      <tr key={entry.id} className={entry.id === block?.id ? 'selected-row' : undefined} onClick={() => setSelectedBlock(entry.id)}>
                        <td><code>{entry.id}</code></td>
                        <td>{entry.leaderReason}</td>
                        <td><code>{entry.terminator ?? '—'}</code></td>
                        <td>{entry.handlerDepth}</td>
                        <td><code>{entry.predecessors.join(', ') || '—'}</code></td>
                        <td><code>{entry.successors.join(', ') || '—'}</code></td>
                        <td>{entry.unreachable ? 'yes' : 'no'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {block ? (
                <>
                  <h3>{block.id} instructions</h3>
                  <ul className="production-list">
                    {block.instructionIds.map((id) => {
                      const instruction = selected?.instructions.find((candidate) => candidate.id === id);
                      return <li key={id}><code>{id}</code> {instruction ? instructionText(instruction) : id}</li>;
                    })}
                  </ul>
                </>
              ) : null}
            </>
          ) : <p className="honest-note">No CFG for this function.</p>}
        </section>
      ) : mode === 'cfg' ? (
        <section className="panel">
          <h2>{functionCfg?.functionName ?? selected?.name} control-flow graph</h2>
          {functionCfg ? (
            <>
              <FlowGraph
                title={`${functionCfg.functionName} CFG`}
                startId={functionCfg.entry ?? 'B0'}
                nodes={graphNodes}
                edges={graphEdges}
                direction="RIGHT"
                height={420}
                activeNodeIds={block ? [block.id] : []}
                onNodeSelect={(node) => {
                  if (node) setSelectedBlock(node.id);
                }}
              />
              <div className="table-wrap">
                <table>
                  <thead><tr><th scope="col">From</th><th scope="col">To</th><th scope="col">Kind</th></tr></thead>
                  <tbody>
                    {functionCfg.edges.map((edge, index) => (
                      <tr key={`${edge.from}-${edge.to}-${edge.kind}-${index}`}>
                        <td><code>{edge.from}</code></td><td><code>{edge.to}</code></td><td>{edge.kind}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="honest-note">
                Exception semantics are shown as <code>exception</code> edges in the table.
                Calls may throw into the nearest active local handler; runtime unwinding remains dynamic.
              </p>
            </>
          ) : <p className="honest-note">No CFG for this function.</p>}
        </section>
      ) : (
        <section className="panel">
          <h2>TAC interpreter (oracle only)</h2>
          <p>
            This interpreter executes the unoptimized IR directly. It is a differential-test oracle,
            not the final Run path; later gates must run verified assembly-derived JavaScript.
          </p>
          <div className="grammar-lab-actions">
            <label className="field"><span>Max steps</span><input type="number" min={1} value={maxSteps} onChange={(event) => setMaxSteps(Number(event.target.value))} /></label>
            <label className="field"><span>Render ticks</span><input type="number" min={0} value={renderTicks} onChange={(event) => setRenderTicks(Number(event.target.value))} /></label>
            <button type="button" className="button primary" onClick={run}>Run TAC</button>
          </div>
          {runResult ? (
            <>
              <div className="semantic-stat-grid">
                <div><span>Status</span><strong>{runResult.status}</strong></div>
                <div><span>Instructions</span><strong>{runResult.instructions}</strong></div>
                <div><span>Peak frames</span><strong>{runResult.framesPeak}</strong></div>
                <div><span>Frame</span><strong>{runResult.finalFrame}</strong></div>
                <div><span>Draws</span><strong>{runResult.draws.length}</strong></div>
                <div><span>Trace</span><strong>{runResult.traceTruncated ? 'capped' : runResult.steps.length}</strong></div>
              </div>
              {runResult.error ? (
                <p className="error-note">
                  {runResult.error.code}: {runResult.error.message}
                  {runResult.error.span ? ` at ${formatSpan(runResult.error.span)}` : ''}
                </p>
              ) : null}
              <h3>Console output</h3>
              <pre className="code-block"><code>{runResult.output.length > 0 ? runResult.output.join('\n') : '(no output)'}</code></pre>
              <h3>Host log</h3>
              <div className="table-wrap">
                <table>
                  <thead><tr><th scope="col">#</th><th scope="col">Built-in</th><th scope="col">Args</th><th scope="col">Result</th><th scope="col">Frame</th></tr></thead>
                  <tbody>
                    {runResult.hostLog.map((event) => (
                      <tr key={event.seq}>
                        <td>{event.seq}</td><td><code>{event.builtin}</code></td>
                        <td><code>{event.args.map((arg) => JSON.stringify(arg)).join(', ')}</code></td>
                        <td>{event.result !== undefined ? <code>{JSON.stringify(event.result)}</code> : '—'}</td>
                        <td>{event.frame}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <h3>Instruction trace</h3>
              <div className="table-wrap">
                <table>
                  <thead><tr><th scope="col">#</th><th scope="col">Function</th><th scope="col">PC</th><th scope="col">Instruction</th><th scope="col">Text</th></tr></thead>
                  <tbody>
                    {runResult.steps.slice(0, 200).map((step) => (
                      <tr key={`${step.seq}-${step.instructionId}`}>
                        <td>{step.seq}</td><td>{step.functionName}</td><td>{step.pc}</td>
                        <td><code>{step.instructionId}</code></td><td><code>{step.text}</code></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <h3>Globals</h3>
              <pre className="code-block"><code>{JSON.stringify(runResult.globals, null, 2)}</code></pre>
            </>
          ) : (
            <p className="honest-note">Not run. Press <strong>Run TAC</strong> to execute the current IR.</p>
          )}
        </section>
      )}
    </div>
  );
}
