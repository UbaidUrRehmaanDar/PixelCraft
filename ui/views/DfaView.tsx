import { useEffect, useMemo, useState } from 'react';
import {
  DFA_STATES,
  DFA_TRANSITIONS,
  type DfaStateDef,
} from '../../core/lexer/dfa.ts';
import { simulateDfa, type DfaSimResult } from '../../core/lexer/dfaSim.ts';
import {
  FlowGraph,
  flowEdgeKey,
  type FlowGraphEdge,
  type FlowGraphNode,
} from '../diagrams/FlowGraph.tsx';

const CATEGORY_ORDER: Array<DfaStateDef['category'] | 'all'> = [
  'all',
  'start',
  'identifier',
  'number',
  'string',
  'trivia',
  'operator',
  'error',
];

const ALL_NODES: FlowGraphNode[] = DFA_STATES.map((state) => ({
  id: state.id,
  label: state.id,
  category: state.category,
  accepting: state.accepting,
  title: state.description,
  shape: 'circle',
}));

const ALL_EDGES: FlowGraphEdge[] = DFA_TRANSITIONS.map((transition, index) => ({
  id: flowEdgeKey(transition, index),
  from: transition.from,
  to: transition.to,
  label: transition.exact ? transition.label : transition.on,
  category: transition.action === 'error' ? 'error' : 'plain',
}));

export function DfaView({ onBack }: { onBack: () => void }) {
  const [category, setCategory] = useState<(typeof CATEGORY_ORDER)[number]>('all');
  const [query, setQuery] = useState('');
  const [testInput, setTestInput] = useState('let x = 42;');
  const [simResult, setSimResult] = useState<DfaSimResult | null>(null);
  const [cursor, setCursor] = useState(0);
  const [playing, setPlaying] = useState(false);

  const nodes = useMemo(
    () =>
      ALL_NODES.filter(
        (state) =>
          category === 'all' ||
          DFA_STATES.find((def) => def.id === state.id)?.category === category,
      ),
    [category],
  );

  const visibleIds = useMemo(() => new Set(nodes.map((node) => node.id)), [nodes]);
  const edges = useMemo(
    () => ALL_EDGES.filter((edge) => visibleIds.has(edge.from) && visibleIds.has(edge.to)),
    [visibleIds],
  );

  const filteredTransitions = DFA_TRANSITIONS.filter((transition) => {
    if (category !== 'all') {
      const from = DFA_STATES.find((state) => state.id === transition.from);
      const to = DFA_STATES.find((state) => state.id === transition.to);
      if (from?.category !== category && to?.category !== category) return false;
    }
    if (!query.trim()) return true;
    const needle = query.trim().toLowerCase();
    return (
      transition.from.toLowerCase().includes(needle) ||
      transition.to.toLowerCase().includes(needle) ||
      transition.on.toLowerCase().includes(needle) ||
      transition.label.toLowerCase().includes(needle)
    );
  });

  const dot = useMemo(() => {
    const lines = ['digraph PixelCraftLexer {', '  rankdir=LR;'];
    for (const state of DFA_STATES) {
      const shape = state.accepting ? 'doublecircle' : 'circle';
      lines.push(`  ${state.id} [shape=${shape}];`);
    }
    for (const transition of DFA_TRANSITIONS) {
      const label = `${transition.on}${transition.action === 'error' ? ' (error)' : ''}`;
      lines.push(`  ${transition.from} -> ${transition.to} [label="${label}"];`);
    }
    lines.push('}');
    return lines.join('\n');
  }, []);

  useEffect(() => {
    if (!playing || !simResult) return undefined;
    if (cursor >= simResult.steps.length) {
      setPlaying(false);
      return undefined;
    }
    const timer = window.setTimeout(() => {
      setCursor((current) => Math.min(current + 1, simResult.steps.length));
    }, 420);
    return () => window.clearTimeout(timer);
  }, [playing, cursor, simResult]);

  const prepare = (): DfaSimResult => {
    const result = simulateDfa(testInput);
    setSimResult(result);
    return result;
  };

  const handleSimulate = () => {
    prepare();
    setCursor(0);
    setPlaying(false);
  };

  const handleStep = () => {
    const result = simResult ?? prepare();
    setPlaying(false);
    setCursor((current) => Math.min(current + 1, result.steps.length));
  };

  const handlePlay = () => {
    const result = simResult ?? prepare();
    setCursor(0);
    setPlaying(result.steps.length > 0);
  };

  const handleReset = () => {
    setPlaying(false);
    setCursor(0);
  };

  const revealed = simResult ? simResult.steps.slice(0, cursor) : [];
  const activeStep = revealed.length > 0 ? revealed[revealed.length - 1] : null;
  const activeNodeId = simResult
    ? simResult.visited[Math.min(cursor, simResult.visited.length - 1)]
    : null;
  const activeEdgeKey = activeStep
    ? flowEdgeKey(activeStep, activeStep.transitionIndex)
    : null;
  const atEnd = simResult ? cursor >= simResult.steps.length : false;

  return (
    <div className="phase-view">
      <div className="phase-head">
        <div>
          <p className="eyebrow">Lexical · Phase 2</p>
          <h1>Master DFA</h1>
        </div>
        <button type="button" className="button small" onClick={onBack}>
          Back to overview
        </button>
      </div>

      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>{DFA_STATES.length} states · {DFA_TRANSITIONS.length} transitions</h2>
            <p>
              The scanner records a transition for every consumed character. This graph and
              the transition table come from the same registry, and a test checks that every
              scanner event in the corpus exists here.
            </p>
          </div>
          <div className="keyword-controls">
            <label className="field">
              <span className="sr-only">Filter states or transitions</span>
              <input
                type="search"
                placeholder="Filter state or transition…"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </label>
            <label className="field">
              <span className="sr-only">Filter DFA category</span>
              <select
                value={category}
                onChange={(event) =>
                  setCategory(event.target.value as (typeof CATEGORY_ORDER)[number])
                }
              >
                {CATEGORY_ORDER.map((name) => (
                  <option key={name} value={name}>
                    {name === 'all' ? 'All categories' : name}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="button small"
              onClick={() => void navigator.clipboard?.writeText(dot)}
            >
              Copy DOT
            </button>
          </div>
        </div>
        <FlowGraph
          title={`PixelCraft master lexical DFA (${DFA_STATES.length} states; ▶ = start, double ring = accepting)`}
          startId="S"
          nodes={nodes}
          edges={edges}
          activeNodeIds={activeNodeId ? [activeNodeId] : []}
          activeEdgeKey={activeEdgeKey}
          emptyMessage="No state matches this filter."
        />
      </section>

      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Simulate the DFA</h2>
            <p>
              Runs against the real transition registry. Exact-character transitions win over
              character classes, which win over <code>any</code>. Error transitions reject the
              input; accepting states and <code>accept</code>/<code>skip</code>/<code>keyword</code>{' '}
              actions accept it.
            </p>
          </div>
        </div>
        <div className="grammar-lab-actions">
          <label className="field">
            <span>Test string</span>
            <input
              type="text"
              aria-label="Test string"
              value={testInput}
              onChange={(event) => {
                setTestInput(event.target.value);
                setSimResult(null);
                setCursor(0);
                setPlaying(false);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') handleSimulate();
              }}
            />
          </label>
          <button type="button" className="button primary" onClick={handleSimulate}>
            Simulate
          </button>
          <button type="button" className="button" onClick={handleStep}>
            Step
          </button>
          <button
            type="button"
            className="button"
            onClick={handlePlay}
            disabled={playing}
          >
            Play
          </button>
          <button type="button" className="button" onClick={handleReset}>
            Reset
          </button>
        </div>

        {simResult ? (
          <>
            <dl className="status-grid">
              <div>
                <dt>Current state</dt>
                <dd><code>{activeNodeId ?? simResult.finalState}</code></dd>
              </div>
              <div>
                <dt>Step</dt>
                <dd>{cursor} / {simResult.steps.length}</dd>
              </div>
              <div>
                <dt>Active transition</dt>
                <dd>
                  {activeStep
                    ? `${activeStep.from} → ${activeStep.to} on ${JSON.stringify(activeStep.char)} (${activeStep.label})`
                    : '—'}
                </dd>
              </div>
              <div>
                <dt>Result</dt>
                <dd>
                  {atEnd ? (
                    <span className={simResult.accepted ? 'badge ok' : 'badge warning'}>
                      {simResult.outcome}
                    </span>
                  ) : (
                    <span className="badge">running</span>
                  )}
                </dd>
              </div>
            </dl>
            {atEnd ? (
              <p className={simResult.accepted ? 'ok-text' : 'error-text'}>
                {simResult.accepted ? 'Accepted' : 'Rejected'} — {simResult.reason}
                {simResult.failure
                  ? ` Failure at index ${simResult.failure.index} (${JSON.stringify(simResult.failure.char)}).`
                  : ''}
              </p>
            ) : null}
            <p className="result-count">States visited</p>
            <div className="chip-row" aria-label="States visited">
              {simResult.visited.slice(0, cursor + 1).map((state, index) => (
                <span key={`${state}-${index}`} className="chip">
                  <code>{state}</code>
                </span>
              ))}
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th scope="col">#</th>
                    <th scope="col">Char</th>
                    <th scope="col">Class</th>
                    <th scope="col">From</th>
                    <th scope="col">To</th>
                    <th scope="col">Label</th>
                    <th scope="col">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {revealed.map((step, index) => (
                    <tr
                      key={`${step.index}-${step.from}-${step.to}`}
                      className={index === revealed.length - 1 ? 'selected-row' : undefined}
                    >
                      <td>{step.index + 1}</td>
                      <td><code>{JSON.stringify(step.char)}</code></td>
                      <td>{step.charClass}</td>
                      <td><code>{step.from}</code></td>
                      <td><code>{step.to}</code></td>
                      <td>{step.label}</td>
                      <td>{step.action}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <p className="honest-note">
            Enter a string and press Simulate (or Step) to run this DFA character by character.
          </p>
        )}
      </section>

      <section className="panel">
        <h2>Transition table</h2>
        <p className="result-count">{filteredTransitions.length} visible transitions</p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">From</th>
                <th scope="col">On</th>
                <th scope="col">To</th>
                <th scope="col">Action</th>
                <th scope="col">Meaning</th>
              </tr>
            </thead>
            <tbody>
              {filteredTransitions.map((transition, index) => (
                <tr key={`${transition.from}-${transition.to}-${index}`}>
                  <td>
                    <code>{transition.from}</code>
                  </td>
                  <td>
                    <code>{transition.exact ? JSON.stringify(transition.on) : transition.on}</code>
                  </td>
                  <td>
                    <code>{transition.to}</code>
                  </td>
                  <td>
                    <span className={transition.action === 'error' ? 'badge warning' : 'badge'}>
                      {transition.action}
                    </span>
                  </td>
                  <td>{transition.label}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
