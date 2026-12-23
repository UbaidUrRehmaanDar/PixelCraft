import { useEffect, useMemo, useState } from 'react';
import {
  type Grammar,
  grammarToText,
  parseGrammarText,
  tokenizeLabInput,
} from '../../core/grammar/model.ts';
import {
  computeFirstFollow,
  formatSet,
  type FirstFollowResult,
} from '../../core/grammar/firstFollow.ts';
import {
  buildLl1Table,
  ll1Cell,
  runLl1,
  type Ll1Result,
  type Ll1RunResult,
} from '../../core/grammar/ll1.ts';
import {
  buildLr,
  formatLrItem,
  lrActions,
  lrGoto,
  runLr,
  type LrKind,
  type LrResult,
  type LrRunResult,
} from '../../core/grammar/lr.ts';
import {
  computeOperatorPrecedence,
  parseOperatorPrecedence,
  type OperatorPrecedenceResult,
  type OpParseResult,
} from '../../core/grammar/operatorPrecedence.ts';
import {
  findAmbiguityWitness,
  type AmbiguityResult,
} from '../../core/grammar/ambiguity.ts';
import {
  eliminateLeftRecursion,
  leftFactor,
  GrammarTransformError,
  type TransformResult,
} from '../../core/grammar/transforms.ts';
import { GRAMMAR_PRESETS, PIXELCRAFT_PRESET_ID, getPreset } from '../../core/grammar/presets.ts';
import type { GraphEdge, GraphNode } from '../diagrams/AutomatonGraph.tsx';
import { FlowGraph, flowEdgeKey } from '../diagrams/FlowGraph.tsx';

export type AnalysisKind =
  | 'first-follow'
  | 'll1'
  | 'lr0'
  | 'slr'
  | 'clr'
  | 'lalr'
  | 'operator'
  | 'ambiguity';

interface LabState {
  grammar: Grammar;
  firstFollow: FirstFollowResult;
  ll1?: Ll1Result;
  ll1Run?: Ll1RunResult;
  lr?: LrResult;
  lrRun?: LrRunResult;
  operator?: OperatorPrecedenceResult;
  operatorRun?: OpParseResult;
  ambiguity?: AmbiguityResult;
  transform?: TransformResult;
  transformKind?: 'left-recursion' | 'left-factor';
}

const ANALYSIS_LABELS: Record<AnalysisKind, string> = {
  'first-follow': 'Nullable / FIRST / FOLLOW',
  ll1: 'LL(1) table + driver',
  lr0: 'LR(0) items',
  slr: 'SLR(1)',
  clr: 'CLR(1)',
  lalr: 'LALR(1)',
  operator: 'Operator precedence',
  ambiguity: 'Ambiguity witness',
};

function actionText(action: { kind: string; state?: number; production?: number }): string {
  if (action.kind === 'shift') return `s${action.state}`;
  if (action.kind === 'reduce') return `r${action.production}`;
  return 'acc';
}

function lrGraph(result: LrResult): { nodes: GraphNode[]; edges: GraphEdge[] } {
  return {
    nodes: result.states.map((state) => ({
      id: `I${state.id}`,
      label: `I${state.id}`,
      category: state.id === 0 ? 'start' : 'plain',
      title: state.items.map((item) => formatLrItem(result, item)).join('\n'),
    })),
    edges: result.edges.map((edge) => ({
      from: `I${edge.from}`,
      to: `I${edge.to}`,
      label: edge.symbol,
    })),
  };
}

export function GrammarLabView({
  onBack,
  initialAnalysis = 'll1',
  initialPreset,
  initialInput,
  programInput,
  heading = 'Paste any grammar',
}: {
  onBack: () => void;
  initialAnalysis?: AnalysisKind;
  initialInput?: string;
  programInput?: string;
  initialPreset?: string;
  heading?: string;
}) {
  const initial =
    getPreset(initialPreset ?? '') ?? getPreset('ll-expression') ?? GRAMMAR_PRESETS[0];
  const [presetId, setPresetId] = useState(initial.id);
  const [grammarText, setGrammarText] = useState(initial.grammar);
  const [inputText, setInputText] = useState(initialInput ?? 'id + id * id');
  const [analysis, setAnalysis] = useState<AnalysisKind>(initialAnalysis);
  const [state, setState] = useState<LabState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ll1Step, setLl1Step] = useState(0);
  const [lrStep, setLrStep] = useState(0);

  const analyzeText = (
    grammarText: string,
    nextInputText: string,
    nextAnalysis: AnalysisKind,
  ) => {
    setError(null);
    try {
      const grammar = parseGrammarText(grammarText);
      const firstFollow = computeFirstFollow(grammar);
      const next: LabState = { grammar, firstFollow };
      if (nextAnalysis === 'll1') {
        const ll1 = buildLl1Table(grammar);
        next.ll1 = ll1;
        next.ll1Run = runLl1(grammar, ll1, tokenizeLabInput(nextInputText, grammar.terminals));
      } else if (nextAnalysis === 'operator') {
        const operator = computeOperatorPrecedence(grammar);
        next.operator = operator;
        if (operator.eligible) {
          next.operatorRun = parseOperatorPrecedence(
            grammar,
            operator,
            tokenizeLabInput(nextInputText, grammar.terminals),
          );
        }
      } else if (nextAnalysis === 'ambiguity') {
        next.ambiguity = findAmbiguityWitness(grammar);
      } else if (nextAnalysis !== 'first-follow') {
        const lr = buildLr(grammar, nextAnalysis as LrKind);
        next.lr = lr;
        next.lrRun = runLr(lr, tokenizeLabInput(nextInputText, grammar.terminals));
      }
      setLl1Step(0);
      setLrStep(0);
      setState(next);
    } catch (caught) {
      setState(null);
      setError((caught as Error).message);
    }
  };

  const analyze = () => analyzeText(grammarText, inputText, analysis);

  useEffect(() => {
    if (!initialPreset) return;
    const nextInput =
      presetId === PIXELCRAFT_PRESET_ID && programInput ? programInput : inputText;
    if (nextInput !== inputText) setInputText(nextInput);
    analyzeText(grammarText, nextInput, analysis);
    // Runs when a phase page opens and whenever a compile changes the program tokens.
  }, [programInput]);

  const applyTransform = (kind: 'left-recursion' | 'left-factor') => {
    setError(null);
    try {
      const grammar = parseGrammarText(grammarText);
      const transform =
        kind === 'left-recursion' ? eliminateLeftRecursion(grammar) : leftFactor(grammar);
      setState({
        grammar: transform.grammar,
        firstFollow: computeFirstFollow(transform.grammar),
        transform,
        transformKind: kind,
      });
      setGrammarText(transform.text);
    } catch (caught) {
      if (caught instanceof GrammarTransformError) setError(caught.message);
      else setError((caught as Error).message);
    }
  };

  const loadPreset = (id: string) => {
    const preset = getPreset(id);
    if (!preset) return;
    setPresetId(id);
    setGrammarText(preset.grammar);
    if (id === PIXELCRAFT_PRESET_ID && programInput) setInputText(programInput);
    setState(null);
    setError(null);
  };

  const lrNodes = useMemo(() => (state?.lr ? lrGraph(state.lr) : null), [state]);
  const tokens = useMemo(
    () => (state ? tokenizeLabInput(inputText, state.grammar.terminals) : []),
    [state, inputText],
  );

  const ll1Rows = state?.ll1Run?.rows ?? [];
  const ll1Index = ll1Rows.length > 0 ? Math.min(ll1Step, ll1Rows.length - 1) : 0;
  const ll1Current = ll1Rows[ll1Index] ?? null;
  const ll1ActiveCell =
    ll1Current && ll1Current.nonterminal
      ? { nonterminal: ll1Current.nonterminal, terminal: ll1Current.terminal ?? '' }
      : null;

  const lrRows = state?.lrRun?.rows ?? [];
  const lrIndex = lrRows.length > 0 ? Math.min(lrStep, lrRows.length - 1) : 0;
  const lrCurrent = lrRows[lrIndex] ?? null;
  const lrActiveNode =
    lrCurrent && lrCurrent.toState !== undefined
      ? `I${lrCurrent.toState}`
      : lrCurrent
        ? `I${lrCurrent.state}`
        : null;
  let lrActiveEdgeKey: string | null = null;
  if (
    lrCurrent &&
    lrCurrent.fromState !== undefined &&
    lrCurrent.toState !== undefined &&
    lrNodes
  ) {
    const from = `I${lrCurrent.fromState}`;
    const to = `I${lrCurrent.toState}`;
    const edgeIndex = lrNodes.edges.findIndex(
      (edge) => edge.from === from && edge.to === to && (edge.label ?? '') === (lrCurrent.edgeSymbol ?? ''),
    );
    if (edgeIndex >= 0) {
      lrActiveEdgeKey = flowEdgeKey(lrNodes.edges[edgeIndex], edgeIndex);
    }
  }

  return (
    <div className="phase-view">
      <div className="phase-head">
        <div>
          <p className="eyebrow">Grammar Lab · Phase 4</p>
          <h1>{heading}</h1>
        </div>
        <button type="button" className="button small" onClick={onBack}>
          Back to overview
        </button>
      </div>

      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Grammar and input</h2>
            <p>
              One production per line, <code>A -&gt; α | β</code>. Quote terminals, use{' '}
              <code>ε</code> for the empty alternative. Everything below is computed from this
              text — no hard-coded tables.
            </p>
          </div>
          <label className="field">
            <span className="sr-only">Grammar preset</span>
            <select value={presetId} onChange={(event) => loadPreset(event.target.value)}>
              {GRAMMAR_PRESETS.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="grammar-lab-editors">
          <label className="field">
            <span>Grammar</span>
            <textarea
              aria-label="Grammar text"
              value={grammarText}
              onChange={(event) => setGrammarText(event.target.value)}
              spellCheck={false}
              rows={12}
            />
          </label>
          <label className="field">
            <span>Test input (space-separated or longest-match)</span>
            <textarea
              aria-label="Grammar test input"
              value={inputText}
              onChange={(event) => setInputText(event.target.value)}
              spellCheck={false}
              rows={4}
            />
          </label>
        </div>
        <div className="grammar-lab-actions">
          <label className="field">
            <span className="sr-only">Analysis</span>
            <select
              value={analysis}
              onChange={(event) => setAnalysis(event.target.value as AnalysisKind)}
            >
              {Object.entries(ANALYSIS_LABELS).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="button primary" onClick={analyze}>
            Analyze grammar
          </button>
          <button
            type="button"
            className="button"
            onClick={() => applyTransform('left-recursion')}
          >
            Remove left recursion
          </button>
          <button type="button" className="button" onClick={() => applyTransform('left-factor')}>
            Left factor
          </button>
          <button
            type="button"
            className="button"
            onClick={() => {
              setGrammarText(state?.grammar ? grammarToText(state.grammar) : grammarText);
            }}
          >
            Load current text
          </button>
        </div>
        {error ? <p className="honest-note error-note">GRM001: {error}</p> : null}
        {state ? (
          <p className="honest-note">
            Parsed {state.grammar.nonterminals.length} nonterminals and{' '}
            {state.grammar.productions.length} productions. Input tokens:{' '}
            {tokens.length > 0 ? JSON.stringify(tokens) : '(empty)'}.
          </p>
        ) : null}
      </section>

      {state ? (
        <>
          <section className="panel">
            <h2>Nullable, FIRST and FOLLOW</h2>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Nonterminal</th>
                    <th scope="col">Nullable</th>
                    <th scope="col">FIRST</th>
                    <th scope="col">FOLLOW</th>
                  </tr>
                </thead>
                <tbody>
                  {state.grammar.nonterminals.map((nonterminal) => (
                    <tr key={nonterminal}>
                      <td>
                        <code>{nonterminal}</code>
                      </td>
                      <td>{state.firstFollow.nullable.has(nonterminal) ? 'yes' : 'no'}</td>
                      <td>
                        <code>{formatSet(state.firstFollow.first.get(nonterminal))}</code>
                      </td>
                      <td>
                        <code>{formatSet(state.firstFollow.follow.get(nonterminal))}</code>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <details className="graph-a11y">
              <summary>
                Iteration evidence (
                {state.firstFollow.firstSteps.length + state.firstFollow.followSteps.length}{' '}
                changes)
              </summary>
              <pre className="code-block">
                <code>
                  {[...state.firstFollow.firstSteps, ...state.firstFollow.followSteps].join('\n')}
                </code>
              </pre>
            </details>
          </section>

          {state.ll1 ? (
            <section className="panel">
              <div className="panel-head">
                <div>
                  <h2>LL(1) table</h2>
                  <p>
                    {state.ll1.conflicts.length === 0
                      ? 'Conflict-free table.'
                      : `${state.ll1.conflicts.length} conflict cell(s).`}{' '}
                    Cells show the production and why it was added.
                  </p>
                </div>
                <span className={state.ll1.status === 'ok' ? 'badge ok' : 'badge warning'}>
                  {state.ll1.status}
                </span>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th scope="col">Nonterminal</th>
                      {state.ll1.columns.map((column) => (
                        <th
                          scope="col"
                          key={column}
                          className={
                            ll1ActiveCell && ll1ActiveCell.terminal === column
                              ? 'cell-active'
                              : undefined
                          }
                        >
                          <code>{column}</code>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {state.ll1.rows.map((row) => {
                      const rowActive =
                        ll1ActiveCell !== null && ll1ActiveCell.nonterminal === row;
                      return (
                        <tr key={row} className={rowActive ? 'selected-row' : undefined}>
                          <td className={rowActive ? 'cell-active' : undefined}>
                            <code>{row}</code>
                          </td>
                          {state.ll1?.columns.map((column) => {
                            const cell = ll1Cell(state.ll1 as Ll1Result, row, column);
                            const active =
                              rowActive && ll1ActiveCell?.terminal === column
                                ? 'cell-active'
                                : '';
                            if (!cell) {
                              return (
                                <td key={column} className={active || undefined}>
                                  —
                                </td>
                              );
                            }
                            return (
                              <td
                                key={column}
                                className={
                                  [cell.conflict ? 'cell-conflict' : '', active]
                                    .filter(Boolean)
                                    .join(' ') || undefined
                                }
                              >
                                <code>
                                  {cell.actions
                                    .map((action) => `P${action.production.id}`)
                                    .join(' / ')}
                                </code>
                                <br />
                                <small>
                                  {cell.conflict ? cell.conflict.kind : cell.actions[0]?.reason}
                                </small>
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {state.ll1.conflicts.length > 0 ? (
                <ul className="diagnostic-list">
                  {state.ll1.conflicts.map((conflict) => (
                    <li
                      className="diagnostic"
                      key={`${conflict.nonterminal}-${conflict.terminal}`}
                    >
                      <div className="diagnostic-head">
                        <code>GRM003</code>
                        <span>
                          M[{conflict.nonterminal}, {conflict.terminal}]
                        </span>
                      </div>
                      <p>{conflict.reason}</p>
                    </li>
                  ))}
                </ul>
              ) : null}
              {state.ll1Run ? (
                <>
                  <h3>LL(1) driver</h3>
                  <p>
                    Input {JSON.stringify(inputText)} is{' '}
                    <strong className={state.ll1Run.accepted ? 'ok-text' : 'error-text'}>
                      {state.ll1Run.accepted ? 'accepted' : 'rejected'}
                    </strong>
                    {state.ll1Run.error ? `: ${state.ll1Run.error}` : ''}
                  </p>
                  {ll1Rows.length > 0 ? (
                    <div className="grammar-lab-actions">
                      <button
                        type="button"
                        className="button small"
                        onClick={() => setLl1Step(Math.max(0, ll1Index - 1))}
                        disabled={ll1Index <= 0}
                      >
                        Prev step
                      </button>
                      <button
                        type="button"
                        className="button small"
                        onClick={() => setLl1Step(Math.min(ll1Rows.length - 1, ll1Index + 1))}
                        disabled={ll1Index >= ll1Rows.length - 1}
                      >
                        Next step
                      </button>
                      <span className="result-count">
                        Step {ll1Index + 1} of {ll1Rows.length}
                        {ll1Current?.nonterminal
                          ? ` · M[${ll1Current.nonterminal}, ${ll1Current.terminal}] → ${ll1Current.action}`
                          : ` · ${ll1Current?.action ?? ''}`}
                      </span>
                    </div>
                  ) : null}
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th scope="col">#</th>
                          <th scope="col">Stack</th>
                          <th scope="col">Input</th>
                          <th scope="col">Production</th>
                          <th scope="col">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {state.ll1Run.rows.slice(0, 120).map((row, index) => (
                          <tr
                            key={row.step}
                            className={index === ll1Index ? 'selected-row' : undefined}
                            onClick={() => setLl1Step(index)}
                          >
                            <td>
                              <button
                                type="button"
                                className="link-button"
                                onClick={() => setLl1Step(index)}
                                aria-label={`Inspect LL(1) step ${row.step}`}
                              >
                                {row.step}
                              </button>
                            </td>
                            <td>
                              <code>{row.stack}</code>
                            </td>
                            <td>
                              <code>{row.input}</code>
                            </td>
                            <td>{row.production}</td>
                            <td>
                              {row.action}
                              {row.note ? ` — ${row.note}` : ''}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : null}
            </section>
          ) : null}

          {state.lr ? (
            <section className="panel">
              <div className="panel-head">
                <div>
                  <h2>{ANALYSIS_LABELS[state.lr.kind]}</h2>
                  <p>
                    {state.lr.states.length} states, {state.lr.edges.length} transitions.
                    {state.lr.mergedFrom
                      ? ` Canonical LR(1) had ${state.lr.mergedFrom} states before merging by LR(0) core.`
                      : ''}
                  </p>
                </div>
                <span className={state.lr.status === 'ok' ? 'badge ok' : 'badge warning'}>
                  {state.lr.status}
                </span>
              </div>
              {lrNodes ? (
                <FlowGraph
                  title={`${ANALYSIS_LABELS[state.lr.kind]} automaton`}
                  startId="I0"
                  nodes={lrNodes.nodes}
                  edges={lrNodes.edges}
                  direction="RIGHT"
                  height={460}
                  activeNodeIds={lrActiveNode ? [lrActiveNode] : []}
                  activeEdgeKey={lrActiveEdgeKey}
                  emptyMessage="This grammar produces no reachable LR states."
                />
              ) : null}
              <h3>ACTION / GOTO</h3>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th scope="col">State</th>
                      {state.lr.terminals.map((terminal) => (
                        <th
                          scope="col"
                          key={`a-${terminal}`}
                          className={
                            lrCurrent && lrCurrent.symbol === terminal ? 'cell-active' : undefined
                          }
                        >
                          <code>{terminal}</code>
                        </th>
                      ))}
                      {state.lr.nonterminals.map((nonterminal) => (
                        <th
                          scope="col"
                          key={`g-${nonterminal}`}
                          className={
                            lrCurrent &&
                            lrCurrent.action === 'reduce' &&
                            lrCurrent.edgeSymbol === nonterminal
                              ? 'cell-active'
                              : undefined
                          }
                        >
                          <code>{nonterminal}</code>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {state.lr?.states.map((lrState) => {
                      const rowConsulted = lrCurrent !== null && lrCurrent.state === lrState.id;
                      return (
                        <tr
                          key={lrState.id}
                          className={rowConsulted ? 'selected-row' : undefined}
                        >
                          <td className={rowConsulted ? 'cell-active' : undefined}>
                            <code>I{lrState.id}</code>
                          </td>
                          {state.lr?.terminals.map((terminal) => {
                            const actions = lrActions(state.lr as LrResult, lrState.id, terminal);
                            const active = rowConsulted && lrCurrent?.symbol === terminal;
                            return (
                              <td
                                key={`a-${terminal}`}
                                className={
                                  [actions.length > 1 ? 'cell-conflict' : '', active ? 'cell-active' : '']
                                    .filter(Boolean)
                                    .join(' ') || undefined
                                }
                              >
                                {actions.length > 0 ? (
                                  <code>{actions.map(actionText).join(' / ')}</code>
                                ) : (
                                  '—'
                                )}
                              </td>
                            );
                          })}
                          {state.lr?.nonterminals.map((nonterminal) => {
                            const target = lrGoto(
                              state.lr as LrResult,
                              lrState.id,
                              nonterminal,
                            );
                            const active =
                              lrCurrent !== null &&
                              lrCurrent.action === 'reduce' &&
                              lrCurrent.fromState === lrState.id &&
                              lrCurrent.edgeSymbol === nonterminal;
                            return (
                              <td
                                key={`g-${nonterminal}`}
                                className={active ? 'cell-active' : undefined}
                              >
                                {target !== undefined ? <code>{target}</code> : '—'}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
               
                  </tbody>
                </table>
              </div>
                            {state.lrRun ? (
                <>
                  <h3>LR driver</h3>
                  <p>
                    Input {JSON.stringify(inputText)} is{' '}
                    <strong className={state.lrRun.accepted ? 'ok-text' : 'error-text'}>
                      {state.lrRun.accepted ? 'accepted' : 'rejected'}
                    </strong>
                    {state.lrRun.error ? `: ${state.lrRun.error}` : ''}
                  </p>
                  {lrRows.length > 0 ? (
                    <>
                      <div className="grammar-lab-actions">
                        <button
                          type="button"
                          className="button small"
                          onClick={() => setLrStep(Math.max(0, lrIndex - 1))}
                          disabled={lrIndex <= 0}
                        >
                          Prev step
                        </button>
                        <button
                          type="button"
                          className="button small"
                          onClick={() => setLrStep(Math.min(lrRows.length - 1, lrIndex + 1))}
                          disabled={lrIndex >= lrRows.length - 1}
                        >
                          Next step
                        </button>
                        <span className="result-count">
                          Step {lrIndex + 1} of {lrRows.length} · ACTION[I{lrCurrent?.state},{' '}
                          {lrCurrent?.symbol}] → {lrCurrent?.action}
                        </span>
                      </div>
                      <div className="table-wrap">
                        <table>
                          <thead>
                            <tr>
                              <th scope="col">#</th>
                              <th scope="col">State stack</th>
                              <th scope="col">Symbols</th>
                              <th scope="col">Input</th>
                              <th scope="col">Action</th>
                              <th scope="col">Production / transition</th>
                            </tr>
                          </thead>
                          <tbody>
                            {lrRows.slice(0, 200).map((row, index) => (
                              <tr
                                key={row.step}
                                className={index === lrIndex ? 'selected-row' : undefined}
                                onClick={() => setLrStep(index)}
                              >
                                <td>
                                  <button
                                    type="button"
                                    className="link-button"
                                    onClick={() => setLrStep(index)}
                                    aria-label={`Inspect LR step ${row.step}`}
                                  >
                                    {row.step}
                                  </button>
                                </td>
                                <td>
                                  <code>{row.stateStack}</code>
                                </td>
                                <td>
                                  <code>{row.symbolStack}</code>
                                </td>
                                <td>
                                  <code>{row.input}</code>
                                </td>
                                <td>{row.action}</td>
                                <td>{row.note ?? '—'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </>
                  ) : null}
                </>
              ) : null}
{state.lr.conflicts.length > 0 ? (
                <ul className="diagnostic-list">
                  {state.lr.conflicts.map((conflict, index) => (
                    <li
                      className="diagnostic"
                      key={`${conflict.state}-${conflict.symbol}-${index}`}
                    >
                      <div className="diagnostic-head">
                        <code>GRM003</code>
                        <span>
                          I{conflict.state} on {conflict.symbol}
                        </span>
                      </div>
                      <p>
                        {conflict.kind}: {conflict.actions.map(actionText).join(' / ')}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : null}
              <h3>States and items</h3>
              <div className="state-grid">
                {state.lr.states.map((lrState) => (
                  <details key={lrState.id} className="state-card" open={lrState.id === 0}>
                    <summary>
                      <code>I{lrState.id}</code> ({lrState.items.length} items)
                    </summary>
                    <ul>
                      {lrState.items.map((item, index) => (
                        <li key={`${item.production}-${item.dot}-${index}`}>
                          <code>{formatLrItem(state.lr as LrResult, item)}</code>
                        </li>
                      ))}
                    </ul>
                  </details>
                ))}
              </div>
            </section>
          ) : null}

          {state.operator ? (
            <section className="panel">
              <div className="panel-head">
                <div>
                  <h2>Operator precedence</h2>
                  <p>
                    {state.operator.eligible
                      ? `${state.operator.relations.size} relation cells; ${state.operator.conflicts.length} conflict(s).`
                      : `Unsupported: ${state.operator.reason}`}
                  </p>
                </div>
                <span
                  className={state.operator.status === 'ok' ? 'badge ok' : 'badge warning'}
                >
                  {state.operator.status}
                </span>
              </div>
              <div className="two-col">
                <div>
                  <h3>FIRSTVT / LASTVT</h3>
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th scope="col">Nonterminal</th>
                          <th scope="col">FIRSTVT</th>
                          <th scope="col">LASTVT</th>
                        </tr>
                      </thead>
                      <tbody>
                        {state.grammar.nonterminals.map((nonterminal) => (
                          <tr key={nonterminal}>
                            <td>
                              <code>{nonterminal}</code>
                            </td>
                            <td>
                              <code>{formatSet(state.operator?.firstvt.get(nonterminal))}</code>
                            </td>
                            <td>
                              <code>{formatSet(state.operator?.lastvt.get(nonterminal))}</code>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
                <div>
                  <h3>Relations</h3>
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th scope="col">Left \ Right</th>
                          {state.operator.terminals.map((terminal) => (
                            <th key={terminal} scope="col">
                              <code>{terminal}</code>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {state.operator.terminals.map((left) => (
                          <tr key={left}>
                            <td>
                              <code>{left}</code>
                            </td>
                            {state.operator?.terminals.map((right) => {
                              const cell = state.operator?.relations.get(`${left}\u0000${right}`);
                              return (
                                <td
                                  key={right}
                                  className={
                                    cell && cell.relations.length > 1 ? 'cell-conflict' : ''
                                  }
                                >
                                  {cell ? cell.relations.join('') : ''}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
              {state.operatorRun ? (
                <>
                  <h3>Operator-precedence parse</h3>
                  <p>
                    Input is{' '}
                    <strong className={state.operatorRun.accepted ? 'ok-text' : 'error-text'}>
                      {state.operatorRun.accepted ? 'accepted' : 'rejected'}
                    </strong>
                    {state.operatorRun.error ? `: ${state.operatorRun.error}` : ''}
                  </p>
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th scope="col">#</th>
                          <th scope="col">Stack</th>
                          <th scope="col">Input</th>
                          <th scope="col">Relation</th>
                          <th scope="col">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {state.operatorRun.rows.map((row) => (
                          <tr key={row.step}>
                            <td>{row.step}</td>
                            <td>
                              <code>{row.stack}</code>
                            </td>
                            <td>
                              <code>{row.input}</code>
                            </td>
                            <td>
                              <code>{row.relation}</code>
                            </td>
                            <td>
                              {row.action}
                              {row.note ? ` — ${row.note}` : ''}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : null}
            </section>
          ) : null}

          {state.ambiguity ? (
            <section className="panel">
              <div className="panel-head">
                <div>
                  <h2>Bounded ambiguity witness</h2>
                  <p>
                    Bounded search over leftmost derivations up to depth {state.ambiguity.maxDepth}{' '}
                    and terminal strings up to length {state.ambiguity.maxLength}. A missing
                    witness is not proof of unambiguity.
                  </p>
                </div>
                <span
                  className={state.ambiguity.status === 'witness' ? 'badge warning' : 'badge'}
                >
                  {state.ambiguity.status}
                </span>
              </div>
              <p>{state.ambiguity.note}</p>
              <p className="result-count">Explored {state.ambiguity.explored} frontier states.</p>
              {state.ambiguity.witness ? (
                <>
                  <p>
                    Terminal string: <code>{state.ambiguity.witness.terminalString}</code>
                  </p>
                  <div className="two-col">
                    {state.ambiguity.witness.derivations.map((derivation, index) => (
                      <div key={index}>
                        <h3>Derivation {index + 1}</h3>
                        <ol className="production-list">
                          {derivation.map((step, stepIndex) => (
                            <li key={`${stepIndex}-${step}`}>
                              <code>{step}</code>
                            </li>
                          ))}
                        </ol>
                      </div>
                    ))}
                  </div>
                </>
              ) : null}
            </section>
          ) : null}

          {state.transform ? (
            <section className="panel">
              <h2>
                Transformation:{' '}
                {state.transformKind === 'left-recursion'
                  ? 'left recursion removal'
                  : 'left factoring'}
              </h2>
              <ol>
                {state.transform.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
              <pre className="code-block">
                <code>{state.transform.text}</code>
              </pre>
            </section>
          ) : null}
        </>
      ) : null}

      <p className="honest-note">
        General CFG ambiguity is undecidable. Table conflicts are not a proof of ambiguity; a
        witness is evidence for one string only. Operator-precedence support is limited to
        grammars with no ε and no adjacent nonterminals, with documented unit-closure matching.
      </p>
    </div>
  );
}
