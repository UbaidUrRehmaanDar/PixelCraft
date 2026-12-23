import { useMemo, useState } from 'react';
import type { GraphEdge } from '../diagrams/AutomatonGraph.tsx';
import { FlowGraph, supportsInteractiveFlow, type FlowGraphNode } from '../diagrams/FlowGraph.tsx';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatTac } from '../../core/icg/tac.ts';
import type {
  ChangeRecord,
  LoopCandidate,
  OptimizeResult,
  PassId,
  SafePassId,
} from '../../core/optimize/index.ts';
import {
  analyzeJamming,
  analyzeLoops,
  buildDag,
  classifyMachineIdioms,
  loopInvariantMotion,
  unrollLoop,
  verifyEquivalence,
} from '../../core/optimize/index.ts';

export type OptimizeMode =
  | 'constant-folding'
  | 'dag'
  | 'cse'
  | 'dead-code'
  | 'loop-labs'
  | 'peephole'
  | 'machine-idioms'
  | 'opt-stats';

const MODE_INFO: Record<OptimizeMode, { title: string; blurb: string }> = {
  'constant-folding': {
    title: 'Constant folding',
    blurb: 'Literal and block-local literal-temp operations are evaluated with JavaScript numeric semantics. Unsafe integers and non-finite results are not folded.',
  },
  dag: {
    title: 'DAG',
    blurb: 'Per-basic-block value DAG. Leaves are literals or slots; operation nodes are interned by opcode, type and ordered children. Shared nodes are real reuse, not a drawing convention.',
  },
  cse: {
    title: 'Common subexpressions',
    blurb: 'Local value numbering inside one basic block. Pure operations and slot loads are reused only while their operands and stored values are unchanged.',
  },
  'dead-code': {
    title: 'Dead code',
    blurb: 'Backward liveness over the CFG. A definition is removed only when it is pure and its result is not live on any normal or exceptional successor.',
  },
  'loop-labs': {
    title: 'Loop labs',
    blurb: 'Real CFG loop discovery, invariant hoisting and canonical loop unrolling. Jamming is reported only when its full independence preconditions are not met.',
  },
  peephole: {
    title: 'Peephole',
    blurb: 'Local TAC rewrites with an explicit reason. Target-level assembly peepholes run after instruction selection at G9.',
  },
  'machine-idioms': {
    title: 'Machine idioms',
    blurb: 'Classification of TAC patterns that a target selector can lower to idioms at G9. No target rewrite is claimed before the assembly ISA exists.',
  },
  'opt-stats': {
    title: 'Before / after',
    blurb: 'Exact counts from the original and optimized IR, pass order, change records and differential TAC interpreter evidence.',
  },
};

interface OptimizeViewProps {
  mode: OptimizeMode;
  result: OptimizeResult;
  enabled: Record<PassId, boolean>;
  onToggle: (pass: SafePassId) => void;
  onSetEnabled: (value: boolean) => void;
  onReset: () => void;
}

function changeRows(changes: ChangeRecord[], pass?: PassId): ChangeRecord[] {
  return pass ? changes.filter((change) => change.pass === pass) : changes;
}

function ChangeTable({ changes }: { changes: ChangeRecord[] }) {
  if (changes.length === 0) {
    return <p className="honest-note">No change record for this pass in the current program.</p>;
  }
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th scope="col">Pass</th>
            <th scope="col">Before</th>
            <th scope="col">After</th>
            <th scope="col">Reason</th>
            <th scope="col">Preconditions</th>
          </tr>
        </thead>
        <tbody>
          {changes.map((change) => (
            <tr key={change.id}>
              <td><code>{change.pass}</code></td>
              <td><code>{change.beforeIds.length > 0 ? change.beforeIds.join(', ') : '—'}</code></td>
              <td><code>{change.afterIds.length > 0 ? change.afterIds.join(', ') : 'removed'}</code></td>
              <td>{change.reason}</td>
              <td>{change.preconditions.join('; ')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function InstructionDiff({ result }: { result: OptimizeResult }) {
  return (
    <div className="two-col">
      <section className="panel">
        <h3>Unoptimized TAC</h3>
        <pre className="code-block"><code>{formatTac(result.original)}</code></pre>
      </section>
      <section className="panel">
        <h3>Optimized TAC</h3>
        <pre className="code-block"><code>{formatTac(result.optimized)}</code></pre>
      </section>
    </div>
  );
}

function EquivalenceCard({ result }: { result: OptimizeResult }) {
  const equivalence = result.equivalence;
  return (
    <section className="panel">
      <h2>Equivalence evidence</h2>
      <p className={equivalence.status === 'pass' ? 'ok-text' : 'error-text'}>
        TAC interpreter: <strong>{equivalence.status}</strong> — {equivalence.reason}
      </p>
      {equivalence.before && equivalence.after ? (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Version</th>
                <th scope="col">Status</th>
                <th scope="col">Output</th>
                <th scope="col">Draws</th>
                <th scope="col">Executed instructions</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>unoptimized</td>
                <td>{equivalence.before.status}</td>
                <td><code>{equivalence.before.output.join(' | ') || '(none)'}</code></td>
                <td>{equivalence.before.drawCount}</td>
                <td>{equivalence.before.steps}</td>
              </tr>
              <tr>
                <td>optimized</td>
                <td>{equivalence.after.status}</td>
                <td><code>{equivalence.after.output.join(' | ') || '(none)'}</code></td>
                <td>{equivalence.after.drawCount}</td>
                <td>{equivalence.after.steps}</td>
              </tr>
            </tbody>
          </table>
        </div>
      ) : null}
      <p className="honest-note">
        This is observable behaviour equivalence on the independent TAC oracle. It is not a proof and it ignores
        instruction counts, which optimization is expected to change.
      </p>
    </section>
  );
}

function PassTable({ result }: { result: OptimizeResult }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th scope="col">Pass</th>
            <th scope="col">Status</th>
            <th scope="col">Instructions</th>
            <th scope="col">Blocks</th>
            <th scope="col">Changes</th>
            <th scope="col">Reason</th>
          </tr>
        </thead>
        <tbody>
          {result.passes.map((pass) => (
            <tr key={pass.id}>
              <td>{pass.label}</td>
              <td><span className={`status-pill ${pass.status === 'applied' ? 'ok' : ''}`}>{pass.status}</span></td>
              <td>{pass.beforeInstructions} → {pass.afterInstructions}</td>
              <td>{pass.beforeBlocks} → {pass.afterBlocks}</td>
              <td>{pass.changes.length}</td>
              <td>{pass.reason}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function LoopCards({ loops }: { loops: LoopCandidate[] }) {
  if (loops.length === 0) return <p className="honest-note">No natural loop was found in the current program.</p>;
  return (
    <div className="frame-grid">
      {loops.map((loop) => (
        <article className="frame-card" key={`${loop.functionId}:${loop.headerId}`}>
          <header>
            <strong>{loop.functionName}</strong>
            <span className="symbol-pill">{loop.headerLabel ?? loop.headerId}</span>
          </header>
          <p>
            Blocks <code>{loop.blockIds.join(', ')}</code>; instructions {loop.start + 1}–{loop.end + 1}; back edge
            from {loop.backEdgeFrom.join(', ')}.
          </p>
          <p>Preheader: <strong>{loop.preheaderEligible ? 'eligible' : 'rejected'}</strong> — {loop.preheaderReason}</p>
          <p>Invariant candidates: <strong>{loop.invariantCandidates}</strong></p>
          <p>
            Unrolling: <strong>{loop.unrollEligible ? 'eligible' : 'rejected'}</strong>
            {loop.unrollReasons.length > 0 ? ` — ${loop.unrollReasons.join(' ')}` : ' — canonical contiguous region with one back edge.'}
          </p>
          {loop.hasHandlerOrCall ? <p className="honest-note">A call or handler in the region blocks unrolling.</p> : null}
        </article>
      ))}
    </div>
  );
}

function DagPanel({ program }: { program: OptimizeResult['optimized'] }) {
  const blocks = useMemo(() => buildDag(program), [program]);
  const [selected, setSelected] = useState<string>('');
  const block = blocks.find((candidate) => candidate.blockId === selected) ?? blocks[0];
  if (!block) return <p className="honest-note">No block can be drawn for the current IR.</p>;
  const nodes: FlowGraphNode[] = block.nodes.map((node) => ({
    id: node.id,
    label: `${node.id}: ${node.label}`,
    category: node.op === 'leaf' ? 'terminal' : node.reused ? 'accepting' : 'operator',
    title: `${node.instructionId} ${node.op}${node.reused ? ' (shared)' : ''}`,
    shape: 'rect',
  }));
  const edges: GraphEdge[] = block.nodes.flatMap((node) =>
    node.children.map((child) => ({ from: child, to: node.id })),
  );
  return (
    <section className="panel">
      <h2>Block DAG</h2>
      <label className="field">
        <span>Block</span>
        <select value={block.blockId} onChange={(event) => setSelected(event.target.value)}>
          {blocks.map((candidate) => (
            <option key={`${candidate.functionId}:${candidate.blockId}`} value={candidate.blockId}>
              {candidate.functionName} · {candidate.blockId} · {candidate.nodes.length} node(s)
            </option>
          ))}
        </select>
      </label>
      <FlowGraph
        title={`${block.functionName} ${block.blockId} DAG`}
        startId={block.nodes[0]?.id ?? 'none'}
        nodes={nodes}
        edges={edges}
        direction="DOWN"
        height={420}
        emptyMessage="This block has no value nodes."
      />
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th scope="col">Instruction</th><th scope="col">Expression</th><th scope="col">DAG node</th><th scope="col">Reuse</th></tr>
          </thead>
          <tbody>
            {block.rows.map((row) => (
              <tr key={row.instructionId}>
                <td><code>{row.instructionId}</code></td>
                <td>{row.text}</td>
                <td><code>{row.nodeId ?? '—'}</code></td>
                <td>{row.reused ? 'shared' : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {block.labels.length > 0 ? (
        <p className="honest-note">
          Current variable labels: {block.labels.map((label) => `${label.name}→${label.nodeId}`).join(', ')}
        </p>
      ) : null}
    </section>
  );
}

function PassChart({ result }: { result: OptimizeResult }) {
  if (!supportsInteractiveFlow()) return null;
  const data = result.passes.map((pass) => ({
    name: pass.id,
    before: pass.beforeInstructions,
    after: pass.afterInstructions,
  }));
  if (data.length === 0) return null;
  return (
    <section className="panel">
      <h2>Instructions by pass</h2>
      <p className="result-count">
        Real counts from the optimizer: {result.stats.inputInstructions} →{' '}
        {result.stats.outputInstructions} instruction(s), {result.stats.changes} recorded change(s).
      </p>
      <div className="chart-frame" style={{ width: '100%', height: 280 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e9ecf1" />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
            <Tooltip />
            <Legend />
            <Bar dataKey="before" name="Before pass" fill="#94a3b8" />
            <Bar dataKey="after" name="After pass" fill="#0043ca" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

function CountCard({ label, value }: { label: string; value: string | number }) {
  return <div><span>{label}</span><strong>{value}</strong></div>;
}

export function OptimizeView({ mode, result, enabled, onToggle, onSetEnabled, onReset }: OptimizeViewProps) {
  const info = MODE_INFO[mode];
  const loops = useMemo(() => analyzeLoops(result.original), [result.original]);
  const [lab, setLab] = useState<'invariant' | 'unroll' | 'jamming'>('invariant');
  const [factor, setFactor] = useState(2);
  const labOutcome = useMemo(() => {
    if (lab === 'invariant') return loopInvariantMotion(result.original);
    if (lab === 'unroll') return unrollLoop(result.original, factor);
    return null;
  }, [lab, factor, result.original]);
  const labEquivalence = useMemo(() => {
    if (!labOutcome || labOutcome.changes.length === 0) return null;
    return verifyEquivalence(result.original, labOutcome.program);
  }, [labOutcome, result.original]);
  const jamming = useMemo(() => analyzeJamming(result.original), [result.original]);
  const idioms = useMemo(() => classifyMachineIdioms(result.original), [result.original]);
  const changes = changeRows(result.changes);
  const selectedChanges =
    mode === 'constant-folding'
      ? changeRows(result.changes, 'constant-folding')
      : mode === 'cse'
        ? changeRows(result.changes, 'cse')
        : mode === 'dead-code'
          ? changeRows(result.changes, 'dead-code')
          : mode === 'peephole'
            ? changeRows(result.changes, 'peephole')
            : changes;

  return (
    <div className="view-stack">
      <header className="view-header">
        <div>
          <span className="eyebrow">Optimize · Phase 7</span>
          <h1>{info.title}</h1>
          <p>{info.blurb}</p>
        </div>
        <span className={`status-pill ${result.status === 'ok' ? 'ok' : result.status === 'error' ? 'error' : ''}`}>
          {result.status.toUpperCase()}
        </span>
      </header>

      <section className="panel">
        <h2>Pass selection</h2>
        <div className="chip-row">
          {(['constant-folding', 'cse', 'dead-code', 'peephole'] as SafePassId[]).map((pass) => (
            <label className="chip" key={pass}>
              <input type="checkbox" checked={enabled[pass]} onChange={() => onToggle(pass)} />
              {pass}
            </label>
          ))}
        </div>
        <div className="grammar-lab-actions">
          <button type="button" onClick={() => onSetEnabled(false)}>No optimization</button>
          <button type="button" onClick={() => onSetEnabled(true)}>Enable all safe passes</button>
          <button type="button" onClick={onReset}>Reset defaults</button>
        </div>
        <p className="honest-note">
          Changing a checkbox recomputes the optimization and its CFG/equivalence checks immediately. Old results are
          never shown as current.
        </p>
      </section>

      <section className="panel">
        <div className="semantic-stat-grid">
          <CountCard label="Instructions" value={`${result.stats.inputInstructions} → ${result.stats.outputInstructions}`} />
          <CountCard label="Temps" value={`${result.stats.inputTemps} → ${result.stats.outputTemps}`} />
          <CountCard label="Blocks" value={`${result.stats.inputBlocks} → ${result.stats.outputBlocks}`} />
          <CountCard label="Changes" value={result.stats.changes} />
          <CountCard label="Equivalence" value={result.equivalence.status} />
          <CountCard label="No optimization" value={result.noOptimization ? 'yes' : 'no'} />
        </div>
        {result.diagnostics.length > 0 ? (
          <ul className="diagnostic-list">
            {result.diagnostics.map((diagnostic) => (
              <li key={diagnostic.id} className={diagnostic.severity}>
                <strong>{diagnostic.code}</strong> {diagnostic.message}
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      {mode === 'constant-folding' ? (
        <>
          <section className="panel">
            <h2>Fold records</h2>
            <ChangeTable changes={selectedChanges} />
          </section>
          <InstructionDiff result={result} />
        </>
      ) : mode === 'dag' ? (
        <DagPanel program={result.optimized} />
      ) : mode === 'cse' ? (
        <>
          <section className="panel">
            <h2>CSE records</h2>
            <ChangeTable changes={selectedChanges} />
            <p className="honest-note">
              A repeated expression after a store to an operand slot is not reused. Calls clear all slot facts. Floats
              are never reassociated or commuted.
            </p>
          </section>
          <DagPanel program={result.optimized} />
        </>
      ) : mode === 'dead-code' ? (
        <>
          <section className="panel">
            <h2>Removed definitions</h2>
            <ChangeTable changes={selectedChanges} />
            <p className="honest-note">
              Host calls, stores, calls, throws and handler operations are never removed as dead code. Unreachable
              blocks are reported separately by the CFG; this pass does not delete them.
            </p>
          </section>
          <InstructionDiff result={result} />
        </>
      ) : mode === 'loop-labs' ? (
        <>
          <section className="panel">
            <h2>Detected natural loops</h2>
            <LoopCards loops={loops.loops} />
            {loops.reasons.map((reason) => <p className="honest-note" key={reason}>{reason}</p>)}
          </section>
          <section className="panel">
            <h2>Transformation lab</h2>
            <div className="grammar-lab-actions">
              <label className="field">
                <span>Lab</span>
                <select value={lab} onChange={(event) => setLab(event.target.value as typeof lab)}>
                  <option value="invariant">Loop invariant motion</option>
                  <option value="unroll">Loop unrolling</option>
                  <option value="jamming">Loop jamming analysis</option>
                </select>
              </label>
              {lab === 'unroll' ? (
                <label className="field">
                  <span>Factor</span>
                  <select value={factor} onChange={(event) => setFactor(Number(event.target.value))}>
                    <option value={2}>2 copies</option>
                    <option value={3}>3 copies</option>
                    <option value={4}>4 copies</option>
                  </select>
                </label>
              ) : null}
            </div>
            {lab === 'jamming' ? (
              <div className="panel-inset">
                <p><strong>{jamming.status}</strong> — {jamming.reason}</p>
                {jamming.pairs.length > 0 ? (
                  <ul>
                    {jamming.pairs.map((pair) => (
                      <li key={`${pair.first}:${pair.second}`}>
                        {pair.first} + {pair.second}: {pair.reason}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : labOutcome ? (
              <>
                <p><strong>{labOutcome.changes.length} change(s).</strong> {labOutcome.reason}</p>
                <ChangeTable changes={labOutcome.changes} />
                {labEquivalence ? (
                  <p className={labEquivalence.status === 'pass' ? 'ok-text' : 'error-text'}>
                    Lab equivalence: {labEquivalence.status} — {labEquivalence.reason}
                  </p>
                ) : null}
                <div className="two-col">
                  <section className="panel">
                    <h3>Before</h3>
                    <pre className="code-block"><code>{formatTac(result.original)}</code></pre>
                  </section>
                  <section className="panel">
                    <h3>After</h3>
                    <pre className="code-block"><code>{formatTac(labOutcome.program)}</code></pre>
                  </section>
                </div>
              </>
            ) : null}
            <p className="honest-note">
              Jamming is deliberately not applied unless two adjacent loops have identical induction/test/update and a
              complete independence proof. A rejected lab is the correct result, not a missing animation.
            </p>
          </section>
        </>
      ) : mode === 'peephole' ? (
        <>
          <section className="panel">
            <h2>Peephole records</h2>
            <ChangeTable changes={selectedChanges} />
            <div className="panel-inset">
              <p><strong>Implemented TAC rules:</strong></p>
              <ul>
                <li><code>t = t</code> → removed.</li>
                <li><code>goto L</code> immediately followed by <code>L:</code> → removed.</li>
              </ul>
              <p>
                <strong>Not implemented yet:</strong> PCASM register/move peepholes. Assembly does not exist before G9;
                claiming an assembly rewrite now would be fabricated.
              </p>
            </div>
          </section>
          <InstructionDiff result={result} />
        </>
      ) : mode === 'machine-idioms' ? (
        <section className="panel">
          <h2>Target idiom candidates</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th scope="col">Instruction</th><th scope="col">Pattern</th><th scope="col">Target responsibility</th><th scope="col">Status</th><th scope="col">Reason</th></tr>
              </thead>
              <tbody>
                {idioms.map((idiom) => (
                  <tr key={`${idiom.functionName}:${idiom.id}`}>
                    <td><code>{idiom.id}</code></td>
                    <td><code>{idiom.pattern}</code></td>
                    <td>{idiom.targetResponsibility}</td>
                    <td><span className={`status-pill ${idiom.status === 'ready' ? 'ok' : ''}`}>{idiom.status}</span></td>
                    <td>{idiom.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {idioms.length === 0 ? <p className="honest-note">No candidate pattern is present in this program.</p> : null}
          <p className="honest-note">
            This page classifies real TAC patterns. It does not perform a target rewrite: PCASM opcodes, register
            bounds and integer semantics are defined in G9. Unsafe strength reduction is rejected rather than applied.
          </p>
        </section>
      ) : (
        <>
          <PassChart result={result} />
          <section className="panel">
            <h2>Pass order and counts</h2>
            <PassTable result={result} />
          </section>
          <EquivalenceCard result={result} />
          <section className="panel">
            <h2>All change records</h2>
            <ChangeTable changes={selectedChanges} />
          </section>
        </>
      )}

      {mode !== 'opt-stats' ? <EquivalenceCard result={result} /> : null}
    </div>
  );
}
