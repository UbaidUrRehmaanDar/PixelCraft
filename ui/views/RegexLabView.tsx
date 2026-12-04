import { useMemo, useState } from 'react';
import { parseRegex, RegexSyntaxError } from '../../core/regex/parser.ts';
import { buildNfa, type Nfa } from '../../core/regex/nfa.ts';
import { buildDfa, type Dfa } from '../../core/regex/dfa.ts';
import { simulateDfa } from '../../core/regex/simulate.ts';
import { AutomatonGraph, type GraphEdge, type GraphNode } from '../diagrams/AutomatonGraph.tsx';

type Built =
  | { ok: true; pattern: string; nfa: Nfa; dfa: Dfa }
  | { ok: false; pattern: string; message: string; position?: number };

function charLabel(chars: readonly string[]): string {
  if (chars.length === 0) return '∅';
  const visible = chars.map((char) =>
    char === ' ' ? '␠' : char === '\n' ? '⏎' : char === '\t' ? '⇥' : char,
  );
  if (visible.length <= 6) return visible.join(',');
  return `${visible.slice(0, 5).join(',')}…(${visible.length})`;
}

export function RegexLabView({ onBack }: { onBack: () => void }) {
  const [pattern, setPattern] = useState('(a|b)*abb');
  const [input, setInput] = useState('aabb');
  const [built, setBuilt] = useState<Built | null>(null);

  const build = () => {
    try {
      const nfa = buildNfa(parseRegex(pattern));
      const dfa = buildDfa(nfa);
      setBuilt({ ok: true, pattern, nfa, dfa });
    } catch (error) {
      if (error instanceof RegexSyntaxError) {
        setBuilt({ ok: false, pattern, message: error.message, position: error.position });
      } else {
        setBuilt({ ok: false, pattern, message: (error as Error).message });
      }
    }
  };

  const simulation = useMemo(() => {
    if (!built?.ok) return null;
    return simulateDfa(built.dfa, input);
  }, [built, input]);

  const nfaNodes = useMemo<GraphNode[]>(() => {
    if (!built?.ok) return [];
    return built.nfa.states.map((state) => ({
      id: `n${state.id}`,
      label: `${state.id}`,
      category:
        state.id === built.nfa.accept
          ? 'accepting'
          : state.id === built.nfa.start
            ? 'start'
            : 'plain',
      accepting: state.id === built.nfa.accept,
      title: `NFA state ${state.id} (${state.label})`,
    }));
  }, [built]);

  const nfaEdges = useMemo<GraphEdge[]>(() => {
    if (!built?.ok) return [];
    const edges: GraphEdge[] = [];
    for (const state of built.nfa.states) {
      for (const target of state.epsilon) {
        edges.push({ from: `n${state.id}`, to: `n${target}`, label: 'ε' });
      }
      for (const edge of state.edges) {
        edges.push({
          from: `n${state.id}`,
          to: `n${edge.to}`,
          label: charLabel(edge.chars),
        });
      }
    }
    return edges;
  }, [built]);

  const dfaNodes = useMemo<GraphNode[]>(() => {
    if (!built?.ok) return [];
    return built.dfa.states.map((state) => ({
      id: state.id,
      label: `${state.id} {${state.nfaStates.join(',')}}`,
      category: state.accepting
        ? 'accepting'
        : state.id === built.dfa.start
          ? 'start'
          : 'plain',
      accepting: state.accepting,
      title: `DFA state ${state.id} = NFA {${state.nfaStates.join(', ')}}`,
    }));
  }, [built]);

  const dfaEdges = useMemo<GraphEdge[]>(() => {
    if (!built?.ok) return [];
    return built.dfa.states.flatMap((state) =>
      state.edges.map((edge) => ({
        from: state.id,
        to: edge.to,
        label: charLabel(edge.chars),
      })),
    );
  }, [built]);

  return (
    <div className="phase-view">
      <div className="phase-head">
        <div>
          <p className="eyebrow">Lexical · Phase 2 · Educational lab</p>
          <h1>Regex → NFA → DFA</h1>
        </div>
        <button type="button" className="button small" onClick={onBack}>
          Back to overview
        </button>
      </div>

      <section className="panel">
        <h2>Restricted regex</h2>
        <p>
          Supported: literals, escapes, character classes/ranges, grouping, union <code>|</code>,
          concatenation, <code>*</code>, <code>+</code>, <code>?</code>, and epsilon (empty
          pattern). Lookaround, anchors and backreferences are rejected. The automata are built
          by Thompson construction and subset construction; DFA minimisation is not applied.
        </p>
        <div className="regex-inputs">
          <label className="field">
            <span>Pattern</span>
            <input
              value={pattern}
              onChange={(event) => setPattern(event.target.value)}
              spellCheck={false}
              aria-label="Regular expression pattern"
            />
          </label>
          <label className="field">
            <span>Test input</span>
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              spellCheck={false}
              aria-label="Test input string"
            />
          </label>
          <button type="button" className="button primary" onClick={build}>
            Build automata
          </button>
        </div>
        {built ? (
          built.ok ? (
            <p className="honest-note">
              Built from pattern {JSON.stringify(built.pattern)}: {built.nfa.states.length} NFA
              states, {built.dfa.states.length} DFA states, alphabet{' '}
              {JSON.stringify(built.dfa.alphabet)}.
            </p>
          ) : (
            <p className="honest-note error-note">
              GRM001 at offset {built.position ?? 0}: {built.message}
            </p>
          )
        ) : (
          <p className="honest-note">Press Build automata to compute the real automata.</p>
        )}
      </section>

      {built?.ok ? (
        <>
          <section className="panel">
            <h2>Simulation</h2>
            {simulation ? (
              <>
                <p>
                  Input {JSON.stringify(input)} is{' '}
                  <strong className={simulation.accepted ? 'ok-text' : 'error-text'}>
                    {simulation.accepted ? 'accepted' : 'rejected'}
                  </strong>
                  {simulation.stoppedAt !== null
                    ? ` (no transition at index ${simulation.stoppedAt})`
                    : ''}.
                </p>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th scope="col">#</th>
                        <th scope="col">Char</th>
                        <th scope="col">From</th>
                        <th scope="col">To</th>
                        <th scope="col">OK</th>
                      </tr>
                    </thead>
                    <tbody>
                      {simulation.rows.map((row) => (
                        <tr key={row.index}>
                          <td>{row.index}</td>
                          <td>
                            <code>{JSON.stringify(row.char)}</code>
                          </td>
                          <td>
                            <code>{row.from}</code>
                          </td>
                          <td>
                            <code>{row.to ?? '—'}</code>
                          </td>
                          <td>{row.ok ? '✔' : '✘'}</td>
                        </tr>
                      ))}
                      {simulation.rows.length === 0 ? (
                        <tr>
                          <td colSpan={5}>Empty input: accept iff the start state is accepting.</td>
                        </tr>
                      ) : null}
                    </tbody>
                  </table>
                </div>
              </>
            ) : null}
          </section>

          <section className="panel">
            <h2>NFA (Thompson)</h2>
            <p className="result-count">
              {built.nfa.states.length} states · {nfaEdges.length} edges · ε-closure used by
              subset construction
            </p>
            <AutomatonGraph
              title="Epsilon-NFA"
              startId={`n${built.nfa.start}`}
              nodes={nfaNodes}
              edges={nfaEdges}
            />
          </section>

          <section className="panel">
            <h2>DFA (subset construction)</h2>
            <p className="result-count">
              {built.dfa.states.length} states · accepting {built.dfa.accepting.join(', ') || 'none'}
            </p>
            <AutomatonGraph
              title="Subset-construction DFA"
              startId={built.dfa.start}
              nodes={dfaNodes}
              edges={dfaEdges}
            />
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th scope="col">DFA state</th>
                    <th scope="col">NFA set</th>
                    <th scope="col">Accepting</th>
                    <th scope="col">Transitions</th>
                  </tr>
                </thead>
                <tbody>
                  {built.dfa.states.map((state) => (
                    <tr key={state.id}>
                      <td>
                        <code>{state.id}</code>
                      </td>
                      <td>
                        <code>{`{${state.nfaStates.join(',')}}`}</code>
                      </td>
                      <td>{state.accepting ? 'yes' : 'no'}</td>
                      <td>
                        {state.edges
                          .map((edge) => `${charLabel(edge.chars)}→${edge.to}`)
                          .join(' · ') || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : null}
    </div>
  );
}
