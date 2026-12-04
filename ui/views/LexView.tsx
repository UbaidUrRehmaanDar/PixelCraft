import { useMemo, useState } from 'react';
import type { LexResult, Token } from '../../core/lexer/tokens.ts';

export type LexMode = 'tokens' | 'summary' | 'line-dfa' | 'errors';

export interface LexViewProps {
  mode: LexMode;
  result: LexResult | null;
  onBack: () => void;
  onTokenClick: (token: Token) => void;
}

function kindCategory(kind: string): string {
  if (kind.startsWith('KW_')) return 'keyword';
  if (kind === 'IDENT') return 'identifier';
  if (kind === 'INT_LIT' || kind === 'FLOAT_LIT') return 'number';
  if (kind === 'STRING_LIT') return 'string';
  if (kind === 'EOF') return 'eof';
  return 'operator/punctuation';
}

export function LexView({ mode, result, onBack, onTokenClick }: LexViewProps) {
  const [filter, setFilter] = useState('');
  const [includeEof, setIncludeEof] = useState(false);
  const [includeTrivia, setIncludeTrivia] = useState(false);

  const rows = useMemo<Token[]>(() => {
    if (!result) return [];
    return result.tokens.filter((token) => {
      if (token.kind === 'EOF' && !includeEof) return false;
      if (!filter.trim()) return true;
      const needle = filter.trim().toLowerCase();
      return (
        token.kind.toLowerCase().includes(needle) ||
        token.lexeme.toLowerCase().includes(needle)
      );
    });
  }, [filter, includeEof, result]);

  const summary = useMemo(() => {
    if (!result) return [];
    const counts = new Map<string, number>();
    for (const token of result.tokens) {
      if (token.kind === 'EOF') continue;
      counts.set(token.kind, (counts.get(token.kind) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [result]);

  const byLine = useMemo(() => {
    if (!result) return [];
    const lines = new Map<number, typeof result.steps>();
    for (const step of result.steps) {
      const line = step.span.line;
      const existing = lines.get(line);
      if (existing) existing.push(step);
      else lines.set(line, [step]);
    }
    return [...lines.entries()].sort((a, b) => a[0] - b[0]);
  }, [result]);

  const title =
    mode === 'tokens'
      ? 'Token table'
      : mode === 'summary'
        ? 'Token summary'
        : mode === 'line-dfa'
          ? 'Line-by-line DFA'
          : 'Lexical errors';

  return (
    <div className="phase-view">
      <div className="phase-head">
        <div>
          <p className="eyebrow">Lexical · Phase 2</p>
          <h1>{title}</h1>
        </div>
        <button type="button" className="button small" onClick={onBack}>
          Back to overview
        </button>
      </div>

      {!result ? (
        <section className="panel">
          <h2>No scan yet</h2>
          <p className="honest-note">
            Press <strong>Compile</strong> to run the real scanner. This view never shows
            placeholder tokens.
          </p>
        </section>
      ) : (
        <>
          <section className="panel">
            <h2>Current scan</h2>
            <dl className="status-grid">
              <div>
                <dt>Tokens (no EOF)</dt>
                <dd>{result.tokenCount}</dd>
              </div>
              <div>
                <dt>Trivia</dt>
                <dd>{result.trivia.length}</dd>
              </div>
              <div>
                <dt>Diagnostics</dt>
                <dd>{result.diagnostics.length}</dd>
              </div>
              <div>
                <dt>DFA events</dt>
                <dd>{result.steps.length}</dd>
              </div>
            </dl>
          </section>

          {mode === 'errors' ? (
            <section className="panel">
              <h2>Lexical diagnostics</h2>
              {result.diagnostics.length === 0 ? (
                <p className="honest-note">No lexical errors in the current source.</p>
              ) : (
                <ul className="diagnostic-list">
                  {result.diagnostics.map((diagnostic) => (
                    <li key={diagnostic.id} className="diagnostic">
                      <div className="diagnostic-head">
                        <code>{diagnostic.code}</code>
                        <span>
                          {diagnostic.span?.line ?? 1}:{diagnostic.span?.col ?? 1}
                        </span>
                      </div>
                      <p>{diagnostic.message}</p>
                      {diagnostic.hint ? <p className="hint">{diagnostic.hint}</p> : null}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ) : null}

          {mode === 'summary' ? (
            <section className="panel">
              <h2>By token kind</h2>
              <p className="result-count">
                {result.tokenCount} tokens in total; denominator excludes EOF and trivia.
              </p>
              <div className="bar-list">
                {summary.map(([kind, count]) => (
                  <div className="bar-row" key={kind}>
                    <span className="bar-label">
                      <code>{kind}</code>
                      <small>{kindCategory(kind)}</small>
                    </span>
                    <span className="bar-track">
                      <span
                        className="bar-fill"
                        style={{
                          width: `${Math.max(4, (count / Math.max(1, result.tokenCount)) * 100)}%`,
                        }}
                      />
                    </span>
                    <span className="bar-count">{count}</span>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {mode === 'tokens' ? (
            <section className="panel">
              <div className="panel-head">
                <div>
                  <h2>Tokens</h2>
                  <p>Spans are UTF-16 offsets with 1-based line and column.</p>
                </div>
                <div className="keyword-controls">
                  <label className="field">
                    <span className="sr-only">Filter tokens</span>
                    <input
                      type="search"
                      placeholder="Filter kind or lexeme…"
                      value={filter}
                      onChange={(event) => setFilter(event.target.value)}
                    />
                  </label>
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={includeEof}
                      onChange={(event) => setIncludeEof(event.target.checked)}
                    />
                    EOF
                  </label>
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={includeTrivia}
                      onChange={(event) => setIncludeTrivia(event.target.checked)}
                    />
                    Trivia
                  </label>
                </div>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th scope="col">#</th>
                      <th scope="col">Kind</th>
                      <th scope="col">Lexeme</th>
                      <th scope="col">Value</th>
                      <th scope="col">Line:Col</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((token, index) => (
                      <tr key={token.id}>
                        <td>{index + 1}</td>
                        <td>
                          <button
                            type="button"
                            className="link-button"
                            onClick={() => onTokenClick(token)}
                          >
                            <code>{token.kind}</code>
                          </button>
                        </td>
                        <td>
                          <code>{JSON.stringify(token.lexeme)}</code>
                        </td>
                        <td>{token.value === null ? '—' : JSON.stringify(token.value)}</td>
                        <td>
                          {token.span.line}:{token.span.col}
                        </td>
                      </tr>
                    ))}
                    {includeTrivia
                      ? result.trivia.map((item, index) => (
                          <tr key={item.id} className="trivia-row">
                            <td>t{index + 1}</td>
                            <td>
                              <code>{item.kind}</code>
                            </td>
                            <td>
                              <code>{JSON.stringify(item.lexeme)}</code>
                            </td>
                            <td>—</td>
                            <td>
                              {item.span.line}:{item.span.col}
                            </td>
                          </tr>
                        ))
                      : null}
                  </tbody>
                </table>
              </div>
            </section>
          ) : null}

          {mode === 'line-dfa' ? (
            <section className="panel">
              <h2>Per-line DFA projection</h2>
              <p>
                Each row is a projection of the real scanner events for that line. State names
                come from the scanner, not a second automaton.
              </p>
              <div className="line-traces">
                {byLine.map(([line, steps]) => (
                  <article className="line-trace" key={line}>
                    <header>
                      <strong>Line {line}</strong>
                      <span>{steps.length} events</span>
                    </header>
                    <div className="trace-chips">
                      {steps.slice(0, 80).map((event) => (
                        <span
                          key={event.id}
                          className={`trace-chip ${event.action}`}
                          title={`${event.charClass} · ${event.action}`}
                        >
                          <code>{event.from}</code>→<code>{event.to}</code>
                          <span className="trace-char">
                            {event.char === '\n'
                              ? '⏎'
                              : event.char === '\r'
                                ? '␍'
                                : event.char === '\t'
                                  ? '⇥'
                                  : event.char === ' '
                                    ? '␠'
                                    : event.char || 'EOF'}
                          </span>
                        </span>
                      ))}
                      {steps.length > 80 ? (
                        <span className="trace-chip error">truncated at 80 events</span>
                      ) : null}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}
