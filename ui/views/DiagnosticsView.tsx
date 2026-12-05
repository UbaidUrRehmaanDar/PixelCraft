import { useMemo, useState } from 'react';
import type { Diagnostic } from '../../core/common/diagnostic.ts';
import type { ViewId } from '../navigation.ts';
import { DIAGNOSTIC_CODES, DIAGNOSTIC_PREFIXES } from '../../core/common/diagnosticCodes.ts';

const PREFIX_INFO: Record<string, { phase: string; route: ViewId }> = {
  LEX: { phase: 'Lexical', route: 'lexical-errors' },
  SYN: { phase: 'Syntax', route: 'syntax-errors' },
  SEM: { phase: 'Semantic', route: 'semantic-errors' },
  TYP: { phase: 'Type', route: 'semantic-errors' },
  CTL: { phase: 'Control', route: 'semantic-errors' },
  GRM: { phase: 'Grammar Lab', route: 'grammar-lab' },
  ICG: { phase: 'ICG', route: 'tac' },
  OPT: { phase: 'Optimization', route: 'opt-stats' },
  TGT: { phase: 'Target', route: 'target-errors' },
  ASM: { phase: 'Assembly', route: 'target-errors' },
  JSG: { phase: 'JS generation', route: 'target-errors' },
  RUN: { phase: 'Runtime', route: 'execution-errors' },
  IOF: { phase: 'I/O', route: 'diagnostics' },
};

const CODE_NOTES: Record<string, string> = {
  LEX001: 'Unexpected character outside any accepting scanner transition.',
  LEX002: 'Unterminated string literal.',
  LEX003: 'Invalid escape sequence.',
  LEX004: 'A lone `&` or `|`; use `&&` or `||`.',
  LEX005: 'A number ending in `.` without digits.',
  LEX006: 'Identifier characters directly after a number.',
  SYN001: 'Required delimiter missing.',
  SYN002: 'Expected an identifier, type or expression.',
  SYN003: 'Invalid statement or chained assignment.',
  SEM001: 'Undefined name in the current scope chain.',
  SEM002: 'Undefined function.',
  SEM003: 'Duplicate declaration in the same scope.',
  SEM004: 'Assignment to a const, read-only binding or function.',
  TYP001: 'Initializer or assignment type mismatch.',
  TYP002: 'Operator does not accept the supplied operand types.',
  TYP003: 'Condition is not bool.',
  TYP010: 'Statically known zero divisor.',
  CTL001: 'Non-void function has a path without return.',
  CTL006: 'break/continue outside a loop.',
  GRM003: 'Parser-table conflict; not automatically an ambiguity proof.',
  GRM006: 'Ambiguity witness found from two distinct derivations.',
  ICG001: 'Unresolved backpatch target.',
  OPT001: 'A pass produced invalid IR; the change was rolled back and Run is blocked.',
  OPT003: 'Observable-equivalence check failed.',
  TGT001: 'Register allocation conflict.',
  TGT002: 'Illegal frame layout.',
  ASM001: 'Assembly syntax or directive error.',
  ASM002: 'Unknown opcode.',
  ASM003: 'Invalid operand, register or slot.',
  ASM004: 'Duplicate or unresolved label.',
  ASM005: 'Invalid function signature or entry.',
  ASM006: 'Control-flow or handler verification failed.',
  JSG001: 'Assembled schema/version rejected at the JS boundary.',
  JSG002: 'No JS lowering for an assembly opcode/operand.',
  RUN001: 'Uncaught user throw.',
  RUN002: 'Instruction budget reached.',
  RUN003: 'Call-depth limit reached.',
  RUN004: 'Host geometry/value fault or draw limit.',
  RUN005: 'Invalid runtime state or assembly invariant.',
  RUN006: 'Worker/CSP/start failure; no silent fallback.',
  RUN007: 'Console/output/string budget exceeded.',
  IOF001: 'File read/write failure.',
  IOF002: 'Unsupported file format.',
  IOF003: 'Invalid encoding or size limit.',
};

export interface PhaseStatusRow {
  label: string;
  status: 'not-run' | 'ok' | 'error';
  detail: string;
}

export function DiagnosticsView({
  diagnostics,
  source,
  phases,
  initialPrefixes,
  onNavigate,
}: {
  diagnostics: Diagnostic[];
  source: string;
  phases: PhaseStatusRow[];
  initialPrefixes?: string[];
  onNavigate: (view: ViewId) => void;
}) {
  const [prefix, setPrefix] = useState<string>(initialPrefixes?.[0] ?? 'all');
  const [severity, setSeverity] = useState<'all' | 'error' | 'warning' | 'info'>('all');
  const relevantPrefixes = initialPrefixes && initialPrefixes.length > 0 ? initialPrefixes : DIAGNOSTIC_PREFIXES;
  const filtered = useMemo(
    () =>
      diagnostics.filter(
        (diagnostic) =>
          (prefix === 'all' || diagnostic.code.startsWith(prefix)) &&
          (severity === 'all' || diagnostic.severity === severity),
      ),
    [diagnostics, prefix, severity],
  );
  const counts = useMemo(() => {
    const result = { error: 0, warning: 0, info: 0 };
    for (const diagnostic of diagnostics) result[diagnostic.severity] += 1;
    return result;
  }, [diagnostics]);

  return (
    <div className="phase-view" data-testid="diagnostics-view">
      <header className="phase-head">
        <div>
          <p className="eyebrow">Evaluate · diagnostics</p>
          <h1>{initialPrefixes ? 'Target, assembly and JS errors' : 'Diagnostic catalogue'}</h1>
          <p className="phase-summary">
            Actual diagnostics from the current run plus the locked primary-code registry. A later phase
            is skipped after a blocking failure; earlier artifacts stay inspectable.
          </p>
        </div>
      </header>

      <section className="metric-row">
        <div className="metric">
          <span>Current errors</span>
          <strong>{counts.error}</strong>
        </div>
        <div className="metric">
          <span>Warnings</span>
          <strong>{counts.warning}</strong>
        </div>
        <div className="metric">
          <span>Info</span>
          <strong>{counts.info}</strong>
        </div>
        <div className="metric">
          <span>Registered codes</span>
          <strong>{Object.values(DIAGNOSTIC_CODES).flat().length}</strong>
        </div>
      </section>

      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Phase status</h2>
            <p>No green dot is shown for a skipped phase.</p>
          </div>
        </div>
        <div className="phase-status-grid">
          {phases.map((phase) => (
            <div className={`phase-status ${phase.status}`} key={phase.label}>
              <span className={`status-dot ${phase.status === 'not-run' ? 'not-run' : phase.status}`} aria-hidden="true" />
              <strong>{phase.label}</strong>
              <span>{phase.status === 'not-run' ? 'not run' : phase.status}</span>
              <small>{phase.detail}</small>
            </div>
          ))}
        </div>
      </section>

      <section className="panel">
        <div className="viva-controls">
          <label className="field">
            <span>Phase / prefix</span>
            <select value={prefix} onChange={(event) => setPrefix(event.target.value)}>
              <option value="all">All phases</option>
              {relevantPrefixes.map((value) => (
                <option value={value} key={value}>
                  {value} — {PREFIX_INFO[value]?.phase ?? value}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Severity</span>
            <select value={severity} onChange={(event) => setSeverity(event.target.value as typeof severity)}>
              <option value="all">All</option>
              <option value="error">Errors</option>
              <option value="warning">Warnings</option>
              <option value="info">Info</option>
            </select>
          </label>
        </div>

        {filtered.length === 0 ? (
          <p className="muted" data-testid="diagnostics-empty">
            No current {severity === 'all' ? '' : `${severity} `}diagnostics for this filter. A clean
            result is not fabricated; the table is simply empty.
          </p>
        ) : (
          <div className="table-wrap">
            <table data-testid="diagnostics-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Phase / severity</th>
                  <th>Message</th>
                  <th>Source</th>
                  <th>Hint / related</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((diagnostic, index) => {
                  const info = PREFIX_INFO[diagnostic.code.slice(0, 3)];
                  return (
                    <tr key={`${diagnostic.id}-${index}`}>
                      <td>
                        <code>{diagnostic.code}</code>
                      </td>
                      <td>
                        {info?.phase ?? diagnostic.phase}
                        <div className={`badge ${diagnostic.severity === 'error' ? 'error' : 'warning'}`}>
                          {diagnostic.severity}
                        </div>
                      </td>
                      <td>{diagnostic.message}</td>
                      <td>
                        {diagnostic.span ? (
                          <>
                            <code>
                              {diagnostic.span.line}:{diagnostic.span.col}
                            </code>
                            <pre className="caret-excerpt">{sourceExcerpt(source, diagnostic.span.line, diagnostic.span.col)}</pre>
                          </>
                        ) : (
                          <span className="muted">no source span</span>
                        )}
                      </td>
                      <td>
                        {diagnostic.hint ? <div>{diagnostic.hint}</div> : null}
                        {(diagnostic.related ?? []).map((related, relatedIndex) => (
                          <div className="muted" key={relatedIndex}>
                            {related.span.line}:{related.span.col} {related.message}
                          </div>
                        ))}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <div className="phase-actions">
          {filtered.slice(0, 1).map((diagnostic) => {
            const info = PREFIX_INFO[diagnostic.code.slice(0, 3)];
            return info ? (
              <button type="button" className="button small" key={diagnostic.id} onClick={() => onNavigate(info.route)}>
                Open {info.phase} page
              </button>
            ) : null;
          })}
        </div>
      </section>

      <section className="panel">
        <h2>Primary-code registry</h2>
        <p className="muted">
          These are the only codes emitted as primary IDs. The full trigger/expected-behaviour table is in{' '}
          <code>doc/diagnostic-registry.md</code>; legacy aliases are resolved, never emitted.
        </p>
        <div className="code-groups">
          {DIAGNOSTIC_PREFIXES.map((group) => (
            <details key={group} open={group === 'ASM' || group === 'RUN'}>
              <summary>
                <code>{group}</code> · {PREFIX_INFO[group]?.phase} · {DIAGNOSTIC_CODES[group].length} code(s)
              </summary>
              <ul className="code-list">
                {DIAGNOSTIC_CODES[group].map((code) => (
                  <li key={code}>
                    <code>{code}</code>
                    <span>{CODE_NOTES[code] ?? 'Registered primary code; see the diagnostic registry for its exact trigger.'}</span>
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}

function sourceExcerpt(source: string, line: number, column: number): string {
  const text = source.split(/\r\n|\r|\n/)[line - 1] ?? '';
  const clipped = text.length > 140 ? `${text.slice(0, 137)}…` : text;
  const caret = ' '.repeat(Math.max(0, Math.min(column - 1, clipped.length))) + '^';
  return `${clipped}\n${caret}`;
}
