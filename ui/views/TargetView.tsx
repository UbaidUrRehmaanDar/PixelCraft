import { useMemo, useState } from 'react';
import { AutomatonGraph, type GraphEdge, type GraphNode } from '../diagrams/AutomatonGraph.tsx';
import type {
  FunctionAllocation,
  FunctionFrame,
  FunctionInterference,
  FunctionLiveness,
  TargetAnalysisResult,
} from '../../core/target/model.ts';

export type TargetMode = 'liveness' | 'interference' | 'regalloc' | 'frame-layout';

const MODE_INFO: Record<TargetMode, { title: string; blurb: string }> = {
  liveness: {
    title: 'Liveness',
    blurb: 'Fixed-point may-liveness over CFG edges, including loop backedges and conservative exception edges. USE, DEF, IN and OUT are computed from real TAC temporaries.',
  },
  interference: {
    title: 'Interference graph',
    blurb: 'A conservative graph: a definition interferes with every temp live after it, and operands read together interfere. Only temporaries are register-allocated; slots and globals stay canonical.',
  },
  regalloc: {
    title: 'Register allocation',
    blurb: 'Deterministic greedy graph colouring into R1–R3 (R0 is the return register). R4–R6 are scratch, R7 is the reserved frame pointer. A temp that cannot be coloured is assigned its own frame spill slot.',
  },
  'frame-layout': {
    title: 'Frame layout',
    blurb: 'Parameters, locals and spill slots are zero-based slot indices. No native byte layout is claimed. The register bank is fresh per activation.',
  },
};

interface TargetViewProps {
  mode: TargetMode;
  result: TargetAnalysisResult | null;
  allocatableCount: number;
  onAllocatableChange: (count: number) => void;
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return <div><span>{label}</span><strong>{value}</strong></div>;
}

function EmptyTarget() {
  return (
    <div className="view-stack">
      <header className="view-header">
        <div>
          <span className="eyebrow">Target · Phase 8</span>
          <h1>No target analysis yet</h1>
          <p>Optimize a valid program first. Liveness, interference and register allocation are never invented.</p>
        </div>
      </header>
    </div>
  );
}

function pickFunction(result: TargetAnalysisResult, functionId: string): FunctionLiveness | null {
  return result.liveness.find((fn) => fn.functionId === functionId) ?? result.liveness[0] ?? null;
}

function functionSelector(
  result: TargetAnalysisResult,
  selected: FunctionLiveness | null,
  setFunctionId: (id: string) => void,
) {
  return (
    <label className="field">
      <span className="sr-only">Target function</span>
      <select
        aria-label="Target function"
        value={selected?.functionId ?? ''}
        onChange={(event) => setFunctionId(event.target.value)}
      >
        {result.liveness.map((fn) => (
          <option key={fn.functionId} value={fn.functionId}>
            {fn.functionName} · {fn.blocks.length} block(s) · {fn.instructions.length} instruction(s)
          </option>
        ))}
      </select>
    </label>
  );
}

function LivenessPanel({ selected }: { selected: FunctionLiveness | null }) {
  const [blockId, setBlockId] = useState('');
  const [iteration, setIteration] = useState<'final' | number>('final');
  const block = selected?.blocks.find((candidate) => candidate.blockId === blockId) ?? selected?.blocks[0] ?? null;
  if (!selected || !block) return <p className="honest-note">This function has no blocks to analyse.</p>;
  const rows = selected.instructions.filter((row) => row.index >= block.start && row.index <= block.end);
  const iterations = [...new Set(selected.iterations.map((row) => row.iteration))];
  const traceRows =
    iteration === 'final'
      ? selected.iterations
      : selected.iterations.filter((row) => row.iteration === iteration);
  return (
    <>
      <section className="panel">
        <h2>Fixed-point result</h2>
        <p className="result-count">
          {selected.fixedPoint ? 'Fixed point reached' : 'No fixed point'} in {selected.iterationCount} iteration(s).
          Verification: <strong>{selected.verified ? 'pass' : 'fail'}</strong>.
        </p>
        {selected.reasons.map((reason) => <p className="honest-note" key={reason}>{reason}</p>)}
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th scope="col">Block</th><th scope="col">Label</th><th scope="col">Successors</th><th scope="col">USE</th><th scope="col">DEF</th><th scope="col">IN</th><th scope="col">OUT</th></tr>
            </thead>
            <tbody>
              {selected.blocks.map((entry) => (
                <tr
                  key={entry.blockId}
                  className={entry.blockId === block.blockId ? 'selected-row' : undefined}
                  onClick={() => setBlockId(entry.blockId)}
                >
                  <td><code>{entry.blockId}</code>{entry.reachable ? '' : ' (unreachable)'}</td>
                  <td>{entry.label ?? '—'}</td>
                  <td>{entry.successors.join(', ') || '—'}</td>
                  <td><code>{entry.use.join(', ') || '∅'}</code></td>
                  <td><code>{entry.def.join(', ') || '∅'}</code></td>
                  <td><code>{entry.liveIn.join(', ') || '∅'}</code></td>
                  <td><code>{entry.liveOut.join(', ') || '∅'}</code></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <h2>Instruction liveness · {block.blockId}</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th scope="col">Instruction</th><th scope="col">Op</th><th scope="col">DEF</th><th scope="col">USE</th><th scope="col">Live before</th><th scope="col">Live after</th></tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.instructionId}>
                  <td><code>{row.instructionId}</code></td>
                  <td>{row.op}</td>
                  <td><code>{row.defs.join(', ') || '—'}</code></td>
                  <td><code>{row.uses.join(', ') || '—'}</code></td>
                  <td><code>{row.liveBefore.join(', ') || '∅'}</code></td>
                  <td><code>{row.liveAfter.join(', ') || '∅'}</code></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <h2>Iteration replay</h2>
        <label className="field">
          <span>Iteration</span>
          <select value={String(iteration)} onChange={(event) => setIteration(event.target.value === 'final' ? 'final' : Number(event.target.value))}>
            <option value="final">All changed rows</option>
            {iterations.map((value) => <option key={value} value={value}>Iteration {value}</option>)}
          </select>
        </label>
        {traceRows.length > 200 ? <p className="honest-note">Showing the first 200 trace rows; final sets are complete.</p> : null}
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th scope="col">Iter</th><th scope="col">Block</th><th scope="col">Previous IN</th><th scope="col">Next IN</th><th scope="col">Previous OUT</th><th scope="col">Next OUT</th></tr>
            </thead>
            <tbody>
              {traceRows.slice(0, 200).map((row, index) => (
                <tr key={`${row.iteration}:${row.blockId}:${index}`}>
                  <td>{row.iteration}</td>
                  <td><code>{row.blockId}</code></td>
                  <td><code>{row.previousIn.join(', ') || '∅'}</code></td>
                  <td><code>{row.nextIn.join(', ') || '∅'}</code></td>
                  <td><code>{row.previousOut.join(', ') || '∅'}</code></td>
                  <td><code>{row.nextOut.join(', ') || '∅'}</code></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="honest-note">
          May-liveness is conservative: a value may be kept live on an exceptional successor even when the catch body
          reads canonical slots instead. It never under-approximates a real future use.
        </p>
      </section>
    </>
  );
}

function InterferencePanel({
  graph,
  allocation,
}: {
  graph: FunctionInterference | null;
  allocation: FunctionAllocation | null;
}) {
  if (!graph) return <p className="honest-note">This function has no interference graph.</p>;
  const spilled = new Set(allocation?.spilledTempIds ?? []);
  const nodes: GraphNode[] = graph.nodes.map((node) => ({
    id: node.tempId,
    label: `${node.tempId} · d${node.degree}`,
    category: spilled.has(node.tempId) ? 'error' : node.degree === 0 ? 'trivia' : 'operator',
    title: `${node.type}${spilled.has(node.tempId) ? ' (spilled)' : ''}`,
  }));
  const edges: GraphEdge[] = graph.edges.map((edge) => ({
    from: edge.a,
    to: edge.b,
    category: edge.reason === 'read-together' ? 'accepting' : 'plain',
  }));
  return (
    <>
      <section className="panel">
        <h2>Interference graph</h2>
        <p className="result-count">
          {graph.nodes.length} temp node(s), {graph.edges.length} edge(s), verification {graph.verified ? 'pass' : 'fail'}.
          Red nodes are spilled.
        </p>
        <AutomatonGraph
          title={`${graph.functionName} interference`}
          startId={graph.nodes[0]?.tempId ?? 'none'}
          nodes={nodes}
          edges={edges}
          emptyMessage="No temporary values are present."
        />
      </section>
      <section className="panel">
        <h2>Nodes and edges</h2>
        <div className="table-wrap">
          <table>
            <thead><tr><th scope="col">Temp</th><th scope="col">Type</th><th scope="col">Degree</th><th scope="col">Location</th></tr></thead>
            <tbody>
              {graph.nodes.map((node) => {
                const location = allocation?.assignments[node.tempId];
                return (
                  <tr key={node.tempId}>
                    <td><code>{node.tempId}</code></td>
                    <td>{node.type}</td>
                    <td>{node.degree}</td>
                    <td><code>{location?.kind === 'register' ? location.register : location?.kind === 'spill' ? `S${location.slotIndex}` : '—'}</code></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th scope="col">Left</th><th scope="col">Right</th><th scope="col">Reason</th></tr></thead>
            <tbody>
              {graph.edges.map((edge) => (
                <tr key={`${edge.a}:${edge.b}`}><td><code>{edge.a}</code></td><td><code>{edge.b}</code></td><td>{edge.reason}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

function AllocationPanel({
  allocation,
  result,
  allocatableCount,
  onAllocatableChange,
}: {
  allocation: FunctionAllocation | null;
  result: TargetAnalysisResult;
  allocatableCount: number;
  onAllocatableChange: (count: number) => void;
}) {
  if (!allocation) return <p className="honest-note">This function has no allocation result.</p>;
  return (
    <>
      <section className="panel">
        <h2>Allocator settings</h2>
        <label className="field">
          <span>Allocatable registers</span>
          <select value={allocatableCount} onChange={(event) => onAllocatableChange(Number(event.target.value))}>
            {[1, 2, 3].map((count) => <option key={count} value={count}>{count} register(s), {ALLOCATABLE_REGISTERS.slice(0, count).join('–')}</option>)}
          </select>
        </label>
        <p className="honest-note">
          R0 is the return register and is never allocated to a temp; R4–R6 remain scratch and R7 remains the reserved frame pointer. Changing this count recomputes liveness,
          interference, allocation and frame layout; it never changes runtime semantics.
        </p>
        <p className={allocation.conflicts.length === 0 ? 'ok-text' : 'error-text'}>
          Conflicts: {allocation.conflicts.length === 0 ? 'none' : allocation.conflicts.join('; ')}
        </p>
      </section>
      <section className="panel">
        <h2>Register descriptors</h2>
        <div className="frame-grid">
          {allocation.registers.map((register) => (
            <article className="frame-card" key={register.register}>
              <header><strong>{register.register}</strong><span className="symbol-pill">{register.role}</span></header>
              <p>{register.tempIds.length > 0 ? register.tempIds.join(', ') : 'unused'}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="panel">
        <h2>Greedy colouring order</h2>
        <div className="table-wrap">
          <table>
            <thead><tr><th scope="col">#</th><th scope="col">Temp</th><th scope="col">Degree</th><th scope="col">Neighbours</th><th scope="col">Blocked</th><th scope="col">Chosen</th><th scope="col">Reason</th></tr></thead>
            <tbody>
              {allocation.order.map((step, index) => (
                <tr key={step.tempId}>
                  <td>{index + 1}</td>
                  <td><code>{step.tempId}</code></td>
                  <td>{step.degree}</td>
                  <td><code>{step.neighbours.join(', ') || '—'}</code></td>
                  <td><code>{step.blockedRegisters.join(', ') || '—'}</code></td>
                  <td><code>{step.chosen.kind === 'register' ? step.chosen.register : `S${step.chosen.slotIndex}`}</code></td>
                  <td>{step.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="panel">
        <h2>Spills</h2>
        {allocation.spilledTempIds.length === 0 ? (
          <p>No spills. Every temp fits in the available registers.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th scope="col">Temp</th><th scope="col">Frame slot</th><th scope="col">Planned memory access</th></tr></thead>
              <tbody>
                {allocation.spilledTempIds.map((tempId) => {
                  const location = allocation.assignments[tempId];
                  return (
                    <tr key={tempId}>
                      <td><code>{tempId}</code></td>
                      <td><code>{location?.kind === 'spill' ? `S${location.slotIndex}` : '—'}</code></td>
                      <td>LDS/STS will be emitted by the G9 assembly lowering; no assembly is fabricated here.</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <p className="honest-note">
        Registers are per-frame tagged values. A recursive call receives a fresh register bank, so a live temp survives
        a call without a caller-save protocol. This is the PCASM VM convention, not a physical CPU ABI.
      </p>
      <p className="honest-note">
        Target analysis totals: {result.stats.allocatedToRegisters} temp(s) in registers, {result.stats.spilled} spilled,
        {' '}{result.stats.totalSlots} frame slot(s).
      </p>
    </>
  );
}

function FramePanel({ frame, result }: { frame: FunctionFrame | null; result: TargetAnalysisResult }) {
  if (!frame) return <p className="honest-note">This function has no frame layout.</p>;
  return (
    <>
      <section className="panel">
        <h2>Activation frame · {frame.functionName}</h2>
        <div className="semantic-stat-grid">
          <Stat label="Params" value={frame.params} />
          <Stat label="Locals" value={frame.locals} />
          <Stat label="Spills" value={frame.spills} />
          <Stat label="Total slots" value={frame.totalSlots} />
          <Stat label="Return" value={frame.returnType} />
          <Stat label="Globals" value={result.program.globals.length} />
        </div>
        <p className={frame.verified ? 'ok-text' : 'error-text'}>
          Frame verification: {frame.verified ? 'pass' : 'fail'}.
        </p>
        <div className="table-wrap">
          <table>
            <thead><tr><th scope="col">Slot</th><th scope="col">Kind</th><th scope="col">Name</th><th scope="col">Type</th><th scope="col">Stable ID</th></tr></thead>
            <tbody>
              {frame.slots.map((slot) => (
                <tr key={slot.slotId}>
                  <td><code>S{slot.index}</code></td>
                  <td>{slot.kind}</td>
                  <td>{slot.name}</td>
                  <td>{slot.type}</td>
                  <td><code>{slot.slotId}</code>{slot.tempId ? ' (spilled temp)' : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="panel">
        <h2>Logical frame header</h2>
        <div className="table-wrap">
          <table>
            <tbody>
              {Object.entries(frame.header).map(([key, value]) => (
                <tr key={key}><th scope="row">{key}</th><td>{value}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="honest-note">
          These are logical fields, not native memory addresses. Slot indices are real; no byte offsets are claimed
          because no concrete byte layout is implemented. Each recursive call gets its own frame, local slots and
          register bank.
        </p>
      </section>
    </>
  );
}

export function TargetView({ mode, result, allocatableCount, onAllocatableChange }: TargetViewProps) {
  const info = MODE_INFO[mode];
  const [functionId, setFunctionId] = useState('');
  const selected = useMemo(() => (result ? pickFunction(result, functionId) : null), [result, functionId]);
  const graph = useMemo(
    () => result?.interference.find((entry) => entry.functionId === selected?.functionId) ?? null,
    [result, selected],
  );
  const allocation = useMemo(
    () => result?.allocations.find((entry) => entry.functionId === selected?.functionId) ?? null,
    [result, selected],
  );
  const frame = useMemo(
    () => result?.frames.find((entry) => entry.functionId === selected?.functionId) ?? null,
    [result, selected],
  );

  if (!result) return <EmptyTarget />;
  return (
    <div className="view-stack">
      <header className="view-header">
        <div>
          <span className="eyebrow">Target · Phase 8</span>
          <h1>{info.title}</h1>
          <p>{info.blurb}</p>
        </div>
        <span className={`status-pill ${result.status === 'ok' ? 'ok' : 'error'}`}>{result.status.toUpperCase()}</span>
      </header>

      <section className="panel">
        <div className="grammar-lab-actions">
          {functionSelector(result, selected, setFunctionId)}
          <span className="panel-meta">No optimization or target result is reused after a change.</span>
        </div>
        <div className="semantic-stat-grid">
          <Stat label="Functions" value={result.stats.functions} />
          <Stat label="Temps" value={result.stats.temps} />
          <Stat label="Interference edges" value={result.stats.interferenceEdges} />
          <Stat label="In registers" value={result.stats.allocatedToRegisters} />
          <Stat label="Spilled" value={result.stats.spilled} />
          <Stat label="Slots" value={result.stats.totalSlots} />
        </div>
        {result.diagnostics.length > 0 ? (
          <ul className="diagnostic-list">
            {result.diagnostics.map((diagnostic) => (
              <li key={diagnostic.id} className={diagnostic.severity}><strong>{diagnostic.code}</strong> {diagnostic.message}</li>
            ))}
          </ul>
        ) : null}
      </section>

      {mode === 'liveness' ? <LivenessPanel selected={selected} /> : null}
      {mode === 'interference' ? <InterferencePanel graph={graph} allocation={allocation} /> : null}
      {mode === 'regalloc' ? (
        <AllocationPanel
          allocation={allocation}
          result={result}
          allocatableCount={allocatableCount}
          onAllocatableChange={onAllocatableChange}
        />
      ) : null}
      {mode === 'frame-layout' ? <FramePanel frame={frame} result={result} /> : null}
    </div>
  );
}

const ALLOCATABLE_REGISTERS = ['R1', 'R2', 'R3'];
