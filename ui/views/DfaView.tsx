import { useMemo, useState } from 'react';
import {
  DFA_STATES,
  DFA_TRANSITIONS,
  type DfaStateDef,
} from '../../core/lexer/dfa.ts';
import { AutomatonGraph, type GraphEdge, type GraphNode } from '../diagrams/AutomatonGraph.tsx';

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

export function DfaView({ onBack }: { onBack: () => void }) {
  const [category, setCategory] = useState<(typeof CATEGORY_ORDER)[number]>('all');
  const [query, setQuery] = useState('');

  const nodes = useMemo<GraphNode[]>(
    () =>
      DFA_STATES.filter(
        (state) => category === 'all' || state.category === category,
      ).map((state) => ({
        id: state.id,
        label: state.id,
        category: state.accepting ? 'accepting' : state.category,
        accepting: state.accepting,
        title: state.description,
      })),
    [category],
  );

  const visibleIds = new Set(nodes.map((node) => node.id));
  const edges = useMemo<GraphEdge[]>(
    () =>
      DFA_TRANSITIONS.filter(
        (transition) =>
          visibleIds.has(transition.from) && visibleIds.has(transition.to),
      ).map((transition) => ({
        from: transition.from,
        to: transition.to,
        label: transition.exact ? transition.label : transition.on,
        category: transition.action === 'error' ? 'error' : 'plain',
      })),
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
        <AutomatonGraph
          title="PixelCraft master lexical DFA (start S, double border = accepting)"
          startId="S"
          nodes={nodes}
          edges={edges}
        />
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
