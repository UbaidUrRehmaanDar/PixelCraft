import { useMemo, useState } from 'react';
import {
  KEYWORDS,
  KEYWORD_CATEGORIES,
  groupKeywords,
  type KeywordCategory,
} from '../../core/common/keywords.ts';
import { EXAMPLES } from '../editor/samples.ts';

export type HomeSection = 'overview' | 'keywords' | 'operators' | 'language';

export interface HomeViewProps {
  section: HomeSection;
  onNavigate: (view: 'grammar-lab' | 'tokens' | 'syntax') => void;
  onLoadExample: (source: string) => void;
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

export function HomeView({ section, onNavigate, onLoadExample }: HomeViewProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<KeywordCategory | 'All'>('All');
  const grouped = useMemo(() => groupKeywords(), []);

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

  const showOverview = section === 'overview';
  const showKeywords = section === 'overview' || section === 'keywords';
  const showOperators = section === 'overview' || section === 'operators';
  const showLanguage = section === 'overview' || section === 'language';

  return (
    <div className="home-view">
      {showOverview ? (
        <>
          <section className="hero">
            <div>
              <p className="eyebrow">Compiler Construction · PBL</p>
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
                  Open token view
                </button>
                <button type="button" className="button" onClick={() => onNavigate('grammar-lab')}>
                  Open Grammar Lab
                </button>
              </div>
              <p className="honest-note">
                Current build: <strong>P1 foundation</strong>. The shell, registry, contracts
                and tests exist. Compiler phases are not implemented yet, so every result panel
                says “not run” instead of showing invented data.
              </p>
            </div>
            <div className="pipeline-card" aria-label="Compiler pipeline">
              <h2>Pipeline</h2>
              <ol className="pipeline">
                {PIPELINE.map((stage, index) => (
                  <li key={stage}>
                    <span className="pipeline-index">{index + 1}</span>
                    {stage}
                  </li>
                ))}
              </ol>
              <p className="pipeline-note">
                Assembly is mandatory: the JavaScript backend accepts only a verified
                assembled program. PCASM is provisional until the teacher confirms the ISA.
              </p>
            </div>
          </section>

          <section className="quick-grid">
            <button type="button" className="quick-card" onClick={() => onNavigate('tokens')}>
              <strong>Lexical evidence</strong>
              <span>Per-line DFA projection, master DFA, token counts</span>
            </button>
            <button type="button" className="quick-card" onClick={() => onNavigate('syntax')}>
              <strong>Grammar evidence</strong>
              <span>EBNF/BNF, FIRST/FOLLOW, LL(1), LR(0) … LALR(1)</span>
            </button>
            <button type="button" className="quick-card" onClick={() => onNavigate('grammar-lab')}>
              <strong>Grammar Lab</strong>
              <span>Paste any grammar and compute the real tables</span>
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
