import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  KEYWORDS,
  KEYWORD_CATEGORIES,
  groupKeywords,
  type KeywordCategory,
} from '../../core/common/keywords.ts';
import { EXAMPLES } from '../editor/samples.ts';
import type { ViewId } from '../navigation.ts';
import { prefersReducedMotion } from '../shell/motion.ts';

export type HomeSection = 'home' | 'overview' | 'keywords' | 'operators' | 'language';

export interface HomeViewProps {
  section: HomeSection;
  onNavigate: (view: ViewId) => void;
  onLoadExample: (source: string) => void;
  /** Real result per pipeline stage, in PIPELINE order. */
  pipelineStatus?: readonly ('not-run' | 'ok' | 'error')[];
  /** Real session state, so the dashboard never invents a build or a run. */
  buildStatus?: 'idle' | 'ready' | 'error';
  runStatus?: 'idle' | 'starting' | 'running' | 'paused' | 'stopped' | 'error';
  tokenCount?: number;
  symbolCount?: number;
  errorCount?: number;
  onCompile?: () => void;
  onRun?: () => void;
}

const PIPELINE = [
  'Source .pxl',
  'Lexer / real DFA',
  'RD parser → CST',
  'AST',
  'Semantic + types',
  'Typed TAC + CFG',
  'Optimization',
  'Liveness + registers',
  'PCASM assembly text',
  'Assembler + verifier',
  'Assembly → JS',
  'Canvas runtime',
];

const OPERATORS = [
  { level: 1, operators: '||', types: 'bool × bool → bool (short-circuit)', assoc: 'left' },
  { level: 2, operators: '&&', types: 'bool × bool → bool (short-circuit)', assoc: 'left' },
  { level: 3, operators: '== !=', types: 'number/number, string/string, bool/bool → bool', assoc: 'left' },
  { level: 4, operators: '< <= > >=', types: 'number × number → bool', assoc: 'left' },
  { level: 5, operators: '+ -', types: 'numeric (+ string + string)', assoc: 'left' },
  { level: 6, operators: '* / %', types: '× numeric; / → float; % int only', assoc: 'left' },
  { level: 7, operators: '! -', types: '! bool; - numeric (prefix)', assoc: 'right' },
];

const TYPES = [
  { type: 'int', values: '2147483647 … 0 … signed source literals', notes: 'Widens to float; % is int-only.' },
  { type: 'float', values: 'IEEE-754 double', notes: 'Division always produces float.' },
  { type: 'string', values: 'UTF-8 text with \\n \\t \\" \\\\ escapes', notes: 'No raw newline; + joins strings.' },
  { type: 'bool', values: 'true, false', notes: 'Only bool conditions; no truthiness.' },
  { type: 'color', values: '#rgb, #rrggbb, #rrggbbaa, rgb(), rgba()', notes: 'Opaque; no operators, not even ==.' },
  { type: 'void', values: 'no value', notes: 'Function return only; cannot print or use.' },
];

function KeywordCard({ entry }: { entry: (typeof KEYWORDS)[number] }) {
  return (
    <article className="keyword-card" data-testid="keyword-card">
      <div className="keyword-head">
        <code className="keyword-word">{entry.word}</code>
        <span className="token-chip">{entry.token}</span>
      </div>
      <p className="keyword-meaning">{entry.meaning}</p>
      <dl className="keyword-facts">
        <div>
          <dt>Syntax</dt>
          <dd>
            <code>{entry.syntax}</code>
          </dd>
        </div>
        <div>
          <dt>Example</dt>
          <dd>
            <code>{entry.example}</code>
          </dd>
        </div>
        <div>
          <dt>Rule</dt>
          <dd>
            <code>{entry.grammarRule}</code> · <code>{entry.docsAnchor}</code>
          </dd>
        </div>
      </dl>
    </article>
  );
}

export function HomeView({
  section,
  onNavigate,
  onLoadExample,
  pipelineStatus,
  buildStatus = 'idle',
  runStatus = 'idle',
  tokenCount = 0,
  symbolCount = 0,
  errorCount = 0,
  onCompile,
  onRun,
}: HomeViewProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<KeywordCategory | 'All'>('All');
  const grouped = useMemo(() => groupKeywords(), []);
  const pipelineRef = useRef<HTMLOListElement | null>(null);

  useEffect(() => {
    if (section !== 'overview') return;
    const list = pipelineRef.current;
    if (!list || prefersReducedMotion()) return;

    const context = gsap.context(() => {
      gsap.from(list.querySelectorAll('li'), {
        opacity: 0,
        x: -6,
        duration: 0.3,
        stagger: 0.03,
        ease: 'power2.out',
      });
      gsap.from(list.querySelectorAll('.pipeline-status'), {
        scale: 0.4,
        opacity: 0,
        duration: 0.25,
        stagger: 0.03,
        delay: 0.12,
        ease: 'power2.out',
      });
    }, list);

    return () => context.revert();
  }, [section]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return KEYWORDS.filter((entry) => {
      if (category !== 'All' && entry.category !== category) return false;
      if (!needle) return true;
      return (
        entry.word.toLowerCase().includes(needle) ||
        entry.meaning.toLowerCase().includes(needle) ||
        entry.syntax.toLowerCase().includes(needle)
      );
    });
  }, [category, query]);

  const showHome = section === 'home';
  const showOverview = section === 'overview';
  const showKeywords = section === 'keywords';
  const showOperators = section === 'operators';
  const showLanguage = section === 'language';

  const phasesPassed = pipelineStatus?.filter((status) => status === 'ok').length ?? 0;
  const phaseTotal = pipelineStatus?.length ?? 0;
  const buildTone = buildStatus === 'ready' ? 'ok' : buildStatus === 'error' ? 'error' : 'warning';
  const buildLabel =
    buildStatus === 'ready' ? 'Verified' : buildStatus === 'error' ? 'Failed' : 'Not run';
  const runLabel =
    runStatus === 'starting'
      ? 'Starting'
      : runStatus === 'running'
        ? 'Running'
        : runStatus === 'paused'
          ? 'Paused'
          : runStatus === 'stopped'
            ? 'Stopped'
            : runStatus === 'error'
              ? 'Error'
              : 'Not run';
  const runTone = runStatus === 'error' ? 'error' : runStatus === 'idle' ? 'warning' : 'ok';

  return (
    <div className="home-view">
      {showHome ? (
        <section className="home-dashboard">
          <div className="st-page-head">
            <div>
              <p className="st-bracket">[ WORKSPACE ]</p>
              <h1>PixelCraft Compiler Studio</h1>
              <p>
                Write a graphics program, compile every phase, inspect the evidence, and run the
                verified result.
              </p>
            </div>
            <div className="st-page-actions">
              <button
                type="button"
                className="button primary"
                onClick={() => onLoadExample(EXAMPLES[0].source)}
              >
                Load demo
              </button>
              <button type="button" className="button" onClick={() => onNavigate('tokens')}>
                Open pipeline
              </button>
            </div>
          </div>

          <div className="st-explore">
            <button type="button" onClick={() => onNavigate('tokens')}>
              <span>01</span>
              <b aria-hidden="true">↗</b>
              <h2>Pipeline walkthrough</h2>
              <p>Tokens, grammar, TAC, registers, PCASM and the Canvas runtime.</p>
              <i aria-hidden="true">→</i>
            </button>
            <button type="button" onClick={() => onNavigate('project')}>
              <span>02</span>
              <b aria-hidden="true">↗</b>
              <h2>Project overview</h2>
              <p>The twelve-stage map, the assembly gate and the honest status rule.</p>
              <i aria-hidden="true">→</i>
            </button>
            <button type="button" onClick={() => onNavigate('checklist')}>
              <span>03</span>
              <b aria-hidden="true">↗</b>
              <h2>Assessment</h2>
              <p>Viva answers, demo steps, requirement checklist and release evidence.</p>
              <i aria-hidden="true">→</i>
            </button>
          </div>

          <div className="st-state-grid">
            <section>
              <header>
                <p className="st-bracket">[ BUILD STATE ]</p>
                <span className={`badge ${buildTone}`}>{buildLabel}</span>
              </header>
              {buildStatus === 'ready' ? (
                <>
                  <h2>
                    {phasesPassed} of {phaseTotal} phases passed
                  </h2>
                  <p>
                    The current source produced a verified executable artifact. Every value below
                    comes from this compile.
                  </p>
                  <div className="st-metrics">
                    <span>
                      <b>{tokenCount}</b> tokens
                    </span>
                    <span>
                      <b>{symbolCount}</b> symbols
                    </span>
                    <span>
                      <b>{errorCount}</b> errors
                    </span>
                  </div>
                </>
              ) : buildStatus === 'error' ? (
                <>
                  <h2>Compile failed</h2>
                  <p>
                    {errorCount} diagnostic{errorCount === 1 ? '' : 's'} blocked the pipeline. Later
                    phases stay not run until the failing stage passes.
                  </p>
                  <button
                    type="button"
                    className="st-text-action"
                    onClick={() => onNavigate('diagnostics')}
                  >
                    Open diagnostics <span aria-hidden="true">→</span>
                  </button>
                </>
              ) : (
                <>
                  <h2>Not run yet</h2>
                  <p>
                    Load the demo or write source, then compile to create real phase evidence.
                  </p>
                  {onCompile ? (
                    <button type="button" className="st-text-action" onClick={onCompile}>
                      Build source <span aria-hidden="true">→</span>
                    </button>
                  ) : null}
                </>
              )}
            </section>

            <section className="st-dot-panel">
              <header>
                <p className="st-bracket">[ RUN STATE ]</p>
                <span className={`badge ${runTone}`}>{runLabel}</span>
              </header>
              <h2>{buildStatus === 'ready' ? 'Your artifact is ready.' : 'Build your first artifact.'}</h2>
              <p>
                {buildStatus === 'ready'
                  ? 'Run the assembly-derived program or inspect its VM trace.'
                  : 'The demo covers drawing, loops, functions, and typed values.'}
              </p>
              <button
                type="button"
                className="st-text-action"
                onClick={() =>
                  buildStatus === 'ready' && onRun
                    ? onRun()
                    : onCompile
                      ? onCompile()
                      : onNavigate('source')
                }
              >
                {buildStatus === 'ready' ? 'Run on Canvas' : 'Build current source'}{' '}
                <span aria-hidden="true">→</span>
              </button>
            </section>
          </div>

          <div className="st-version">
            <span>PixelCraft Studio v0.1.0</span>
            <span>Build {buildLabel}</span>
            <span>Offline</span>
          </div>
        </section>
      ) : null}

      {showOverview ? (
        <>
          <section className="hero">
            <div className="hero-copy">
              <p className="eyebrow">
                <span className="eyebrow-dot" aria-hidden="true" />
                Compiler Construction · PBL
              </p>
              <h1>PixelCraft Compiler Studio</h1>
              <p className="hero-text">
                A statically typed, C-like DSL for 2D graphics and animation. Every compiler
                stage is inspectable — from a real DFA, through typed TAC and PCASM assembly
                text, to JavaScript that draws on an HTML5 Canvas.
              </p>
              <div className="hero-actions">
                <button
                  type="button"
                  className="button primary"
                  onClick={() => onLoadExample(EXAMPLES[0].source)}
                >
                  Load demo
                </button>
                <button type="button" className="button" onClick={() => onNavigate('tokens')}>
                  Open pipeline
                </button>
              </div>
              <div className="hero-meta">
                <span className="meta-chip">37 reserved words</span>
                <span className="meta-chip">12 pipeline stages</span>
                <span className="meta-chip">Offline · no network</span>
                <span className="meta-chip muted">
                  <span className="meta-chip-key">Build</span> <span>v0.1.0 · verified</span>
                </span>
              </div>
              <p className="honest-note">
                Every panel is driven by a real compiler run. A stage that has not run says
                <strong> not run</strong>; nothing is prefilled, and a failed stage blocks the
                stages after it.
              </p>
            </div>
            <div className="pipeline-card" aria-label="Compiler pipeline">
              <h2>Pipeline</h2>
              <ol className="pipeline" ref={pipelineRef}>
                {PIPELINE.map((stage, index) => {
                  const status = pipelineStatus?.[index];
                  return (
                    <li key={stage} className={index >= 8 && index <= 9 ? 'gate' : undefined}>
                      <span className="pipeline-index">{index + 1}</span>
                      <span className="pipeline-label">{stage}</span>
                      {status ? (
                        <span className={`pipeline-status ${status}`}>
                          <span className="sr-only">{status}</span>
                        </span>
                      ) : null}
                    </li>
                  );
                })}
              </ol>
              <p className="pipeline-note">
                Assembly is mandatory: the JavaScript backend accepts only a verified
                assembled program. PCASM is provisional until the teacher confirms the ISA.
              </p>
            </div>
          </section>

          <section className="quick-grid">
            <button type="button" className="quick-card" onClick={() => onNavigate('tokens')}>
              <strong>Pipeline evidence</strong>
              <span>Per-line DFA projection, grammar tables, TAC, registers and assembly.</span>
            </button>
            <button type="button" className="quick-card" onClick={() => onNavigate('keywords')}>
              <strong>Language reference</strong>
              <span>37 reserved words, operators, types and runnable examples.</span>
            </button>
            <button type="button" className="quick-card" onClick={() => onNavigate('grammar-lab')}>
              <strong>Grammar Lab</strong>
              <span>Paste any grammar and compute FIRST/FOLLOW, LL(1) and LR tables.</span>
            </button>
          </section>
        </>
      ) : null}

      {showKeywords ? (
        <section className="panel" id="keywords">
          <div className="panel-head">
            <div>
              <h2>All 37 reserved words</h2>
              <p>
                One registry drives the lexer, editor highlighting, tooltips, these cards and
                the tests. Count is locked at {KEYWORDS.length}.
              </p>
            </div>
            <div className="keyword-controls">
              <label className="field">
                <span className="sr-only">Search reserved words</span>
                <input
                  type="search"
                  placeholder="Search words, meaning, syntax…"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </label>
              <label className="field">
                <span className="sr-only">Filter keyword category</span>
                <select
                  value={category}
                  onChange={(event) => setCategory(event.target.value as KeywordCategory | 'All')}
                >
                  <option value="All">All categories</option>
                  {KEYWORD_CATEGORIES.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
          <p className="result-count" role="status">
            Showing {filtered.length} of {KEYWORDS.length} words
          </p>
          {category === 'All' && !query ? (
            KEYWORD_CATEGORIES.map((name) => (
              <div className="keyword-group" key={name}>
                <h3>
                  {name} <span>({grouped.get(name)?.length ?? 0})</span>
                </h3>
                <div className="keyword-grid">
                  {grouped.get(name)?.map((entry) => (
                    <KeywordCard key={entry.word} entry={entry} />
                  ))}
                </div>
              </div>
            ))
          ) : (
            <div className="keyword-grid">
              {filtered.map((entry) => (
                <KeywordCard key={entry.word} entry={entry} />
              ))}
            </div>
          )}
        </section>
      ) : null}

      {showOperators ? (
        <section className="panel" id="operators">
          <h2>Operators, precedence and delimiters</h2>
          <div className="table-wrap">
            <table>
              <caption>Precedence from lowest to highest. All binary operators are left-associative.</caption>
              <thead>
                <tr>
                  <th scope="col">Level</th>
                  <th scope="col">Operators</th>
                  <th scope="col">Typing</th>
                  <th scope="col">Associativity</th>
                </tr>
              </thead>
              <tbody>
                {OPERATORS.map((row) => (
                  <tr key={row.level}>
                    <td>{row.level}</td>
                    <td>
                      <code>{row.operators}</code>
                    </td>
                    <td>{row.types}</td>
                    <td>{row.assoc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="two-col">
            <div>
              <h3>Assignment</h3>
              <p>
                <code>=</code>, <code>+=</code>, <code>-=</code> are statements, not expressions.
                Chaining like <code>x = y = 3</code> is a syntax error. Compound assignment checks
                the binary result against the target type.
              </p>
              <h3>Delimiters</h3>
              <p>
                <code>()</code> grouping/conditions/arguments · <code>{'{}'}</code> blocks ·{' '}
                <code>,</code> lists · <code>;</code> statement end · <code>:</code> type
                annotation and case labels · <code>" "</code> strings and colors ·{' '}
                <code>//</code> line comment.
              </p>
            </div>
            <div>
              <h3>Numeric policy</h3>
              <p>
                <code>/</code> always yields <code>float</code>; <code>%</code> is{' '}
                <code>int × int → int</code>. A statically known zero divisor is a compile error;
                a dynamic zero keeps IEEE <code>Infinity</code>/<code>NaN</code> per the legacy
                policy. <code>-0</code> is preserved.
              </p>
            </div>
          </div>
        </section>
      ) : null}

      {showLanguage ? (
        <section className="panel" id="language">
          <h2>Language at a glance</h2>
          <div className="two-col">
            <div>
              <h3>Types</h3>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th scope="col">Type</th>
                      <th scope="col">Values</th>
                      <th scope="col">Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {TYPES.map((row) => (
                      <tr key={row.type}>
                        <td>
                          <code>{row.type}</code>
                        </td>
                        <td>{row.values}</td>
                        <td>{row.notes}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <h3>Execution model</h3>
              <p>
                Top-level statements run once in source order. <code>canvas(w,h)</code> is
                metadata. <code>on_render</code> is optional and runs at a fixed 60 ticks per
                second; globals persist, render locals are recreated. <code>frame</code> and{' '}
                <code>time</code> are read-only.
              </p>
            </div>
            <div>
              <h3>Examples</h3>
              <div className="example-list">
                {EXAMPLES.map((example) => (
                  <div className="example" key={example.id}>
                    <div className="example-head">
                      <strong>{example.label}</strong>
                      <button
                        type="button"
                        className="button small"
                        onClick={() => onLoadExample(example.source)}
                      >
                        Load
                      </button>
                    </div>
                    <pre>
                      <code>{example.source}</code>
                    </pre>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
