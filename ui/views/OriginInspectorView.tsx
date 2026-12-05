import { useMemo, useState } from 'react';
import type { IcgArtifacts } from './IcgView.tsx';
import type { OptimizeResult } from '../../core/optimize/index.ts';
import type { TargetAnalysisResult } from '../../core/target/model.ts';
import type { AssemblerResult } from '../../core/target/index.ts';
import type { JsArtifact, JsDebugEntry } from '../../core/target/jsgen.ts';
import type { ExecutionState } from '../runtime/useExecution.ts';
import type { RuntimeTraceEvent } from '../../core/runtime/protocol.ts';
import type { Span } from '../../core/common/span.ts';
import type { LexResult, Token } from '../../core/lexer/tokens.ts';
import type { CstNode, ParseResult } from '../../core/parsers/cst.ts';

interface AssemblyLink {
  functionName: string;
  pc: number;
  line: number;
  text: string;
}

interface SourceChain {
  cstId: string | null;
  cstRule: string | null;
  cstSpan: Span | null;
  tokens: Token[];
}

interface OriginRow {
  tacId: string;
  op: string;
  line: number | null;
  column: number | null;
  span: Span | null;
  originIds: string[];
  assembly: AssemblyLink[];
  js: JsDebugEntry[];
  runtime: RuntimeTraceEvent[];
  removedBy?: string;
}

export function OriginInspectorView({
  icg,
  optimize,
  target,
  assembler,
  js,
  execution,
  lex,
  parse,
}: {
  icg: IcgArtifacts | null;
  optimize: OptimizeResult | null;
  target: TargetAnalysisResult | null;
  assembler: AssemblerResult | null;
  js: JsArtifact | null;
  execution: ExecutionState;
  lex: LexResult | null;
  parse: ParseResult | null;
}) {
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const rows = useMemo(() => {
    if (!optimize) return [];
    const program = optimize.optimized;
    const assembly = assembler?.program;
    const assemblyByTac = new Map<string, AssemblyLink[]>();
    for (const fn of assembly?.functions ?? []) {
      for (const instruction of fn.instructions) {
        if (!instruction.tacId) continue;
        const list = assemblyByTac.get(instruction.tacId) ?? [];
        list.push({
          functionName: fn.name,
          pc: instruction.pc,
          line: instruction.line,
          text: instruction.text,
        });
        assemblyByTac.set(instruction.tacId, list);
      }
    }
    const jsByTac = new Map<string, JsDebugEntry[]>();
    for (const entry of js?.debugMap ?? []) {
      if (!entry.tacId) continue;
      const list = jsByTac.get(entry.tacId) ?? [];
      list.push(entry);
      jsByTac.set(entry.tacId, list);
    }
    const runtimeByTac = new Map<string, RuntimeTraceEvent[]>();
    for (const event of execution.trace) {
      const mapping = (js?.debugMap ?? []).find(
        (entry) => entry.functionName === event.functionName && entry.pc === event.pc,
      );
      if (!mapping?.tacId) continue;
      const list = runtimeByTac.get(mapping.tacId) ?? [];
      list.push(event);
      runtimeByTac.set(mapping.tacId, list);
    }
    const liveIds = new Set<string>();
    const result: OriginRow[] = [];
    for (const fn of program.functions) {
      for (const instruction of fn.instructions) {
        liveIds.add(instruction.id);
        result.push({
          tacId: instruction.id,
          op: instruction.op,
          line: instruction.span.line,
          column: instruction.span.col,
          originIds: instruction.originIds,
          span: instruction.span,
          assembly: assemblyByTac.get(instruction.id) ?? [],
          js: jsByTac.get(instruction.id) ?? [],
          runtime: runtimeByTac.get(instruction.id) ?? [],
        });
      }
    }
    const original = new Map<string, OriginRow>();
    for (const fn of optimize.original.functions) {
      for (const instruction of fn.instructions) {
        original.set(instruction.id, {
          tacId: instruction.id,
          op: instruction.op,
          line: instruction.span.line,
          column: instruction.span.col,
          originIds: instruction.originIds,
          span: instruction.span,
          assembly: [],
          js: [],
          runtime: [],
        });
      }
    }
    const seen = new Set<string>();
    for (const change of optimize.changes) {
      for (const beforeId of change.beforeIds) {
        if (liveIds.has(beforeId) || seen.has(beforeId)) continue;
        seen.add(beforeId);
        const row = original.get(beforeId);
        if (row) result.push({ ...row, removedBy: `${change.pass}: ${change.reason}` });
      }
    }
    return result;
  }, [assembler, execution.trace, js, optimize]);

  /**
   * The token and CST half of the join. The optimized TAC span is resolved to
   * the innermost CST node that contains it, and to the tokens inside that node.
   * Nothing here is inferred: both ends must already exist in the recorded
   * lexer and parser artifacts, otherwise the panel says so.
   */
  const chains = useMemo(() => {
    const map = new Map<string, SourceChain>();
    const cstRoot = parse?.cst;
    const tokens = lex?.tokens ?? [];
    if (!cstRoot) return map;
    const innermost = (span: Span): CstNode | null => {
      let best: CstNode | null = null;
      const visit = (node: CstNode) => {
        if (span.start < node.span.start || span.end > node.span.end) return;
        if (!best || node.span.end - node.span.start <= best.span.end - best.span.start) best = node;
        for (const child of node.children) if (child.kind === 'node') visit(child);
      };
      visit(cstRoot);
      return best;
    };
    for (const row of rows) {
      if (!row.span) continue;
      const node = innermost(row.span);
      map.set(row.tacId, {
        cstId: node?.id ?? null,
        cstRule: node?.rule ?? null,
        cstSpan: node?.span ?? null,
        tokens: node
          ? tokens.filter((token) => token.span.start >= node.span.start && token.span.end <= node.span.end).slice(0, 12)
          : [],
      });
    }
    return map;
  }, [lex, parse, rows]);

  const filtered = useMemo(() => {
    const text = query.trim().toLowerCase();
    if (!text) return rows;
    return rows.filter(
      (row) =>
        row.tacId.toLowerCase().includes(text) ||
        row.op.toLowerCase().includes(text) ||
        row.assembly.some((link) => link.text.toLowerCase().includes(text)),
    );
  }, [query, rows]);
  const selected = rows.find((row) => row.tacId === selectedId) ?? filtered[0];

  if (!icg || !optimize) {
    return (
      <div className="phase-view" data-testid="origin-not-run">
        <header className="phase-head">
          <div>
            <p className="eyebrow">Evaluate · cross-phase inspector</p>
            <h1>Origin inspector</h1>
            <p className="phase-summary">
              Compile first. The inspector joins optimized TAC to assembly PC, generated JS line and
              sampled runtime state using recorded IDs only.
            </p>
          </div>
        </header>
        <section className="panel">
          <h2>No artifacts yet</h2>
          <p className="muted">No origin links are fabricated before Compile succeeds through TAC.</p>
        </section>
      </div>
    );
  }

  return (
    <div className="phase-view" data-testid="origin-view">
      <header className="phase-head">
        <div>
          <p className="eyebrow">Evaluate · cross-phase inspector</p>
          <h1>Origin inspector</h1>
          <p className="phase-summary">
            {rows.length} optimized/removed TAC rows · {rows.filter((row) => row.assembly.length > 0).length} linked to assembly ·{' '}
            {rows.filter((row) => row.js.length > 0).length} linked to generated JS ·{' '}
            {rows.filter((row) => row.runtime.length > 0).length} observed at runtime ·{' '}
            {rows.filter((row) => (chains.get(row.tacId)?.tokens.length ?? 0) > 0).length} linked to source tokens.
          </p>
        </div>
        <span className={target?.status === 'ok' ? 'badge ok' : 'badge warning'}>
          target {target?.status ?? 'not run'}
        </span>
      </header>

      <section className="panel">
        <div className="viva-controls">
          <label className="field">
            <span>Filter TAC / assembly</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="t12, ADD, LDS, source line…"
              aria-label="Filter origin rows"
            />
          </label>
        </div>
        <p className="muted">
          Live rows come from the optimized IR. Removed rows keep the optimization change reason; they
          have no PC or JS case by design.
        </p>
      </section>

      <div className="origin-layout">
        <section className="panel origin-table-panel">
          <div className="table-wrap">
            <table data-testid="origin-table">
              <thead>
                <tr>
                  <th>TAC</th>
                  <th>Op</th>
                  <th>Source</th>
                  <th>Assembly</th>
                  <th>JS line</th>
                  <th>Runtime</th>
                </tr>
              </thead>
              <tbody>
                {filtered.slice(0, 250).map((row) => (
                  <tr
                    key={row.tacId}
                    className={row.tacId === selected?.tacId ? 'selected-row' : undefined}
                    onClick={() => setSelectedId(row.tacId)}
                  >
                    <td>
                      <code>{row.tacId}</code>
                    </td>
                    <td>
                      <code>{row.op}</code>
                    </td>
                    <td>{row.line ? `${row.line}:${row.column ?? 1}` : '—'}</td>
                    <td>
                      {row.assembly.length > 0
                        ? row.assembly.map((link) => `${link.functionName}:${link.pc} (line ${link.line})`).join(', ')
                        : row.removedBy
                          ? 'removed'
                          : '—'}
                    </td>
                    <td>{row.js.length > 0 ? row.js.map((entry) => entry.jsStartLine).join(', ') : '—'}</td>
                    <td>{row.runtime.length > 0 ? `${row.runtime.length} sample(s)` : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filtered.length === 0 ? <p className="muted">No row matches this filter.</p> : null}
          {filtered.length > 250 ? <p className="muted">Showing first 250 of {filtered.length} rows.</p> : null}
        </section>

        <section className="panel origin-detail">
          {selected ? (
            <>
              <p className="eyebrow">Selected TAC instruction</p>
              <h2>
                <code>{selected.tacId}</code> · {selected.op}
              </h2>
              <dl className="origin-facts">
                <div>
                  <dt>Source</dt>
                  <dd>{selected.line ? `${selected.line}:${selected.column ?? 1}` : 'no source span'}</dd>
                </div>
                <div>
                  <dt>Origin IDs</dt>
                  <dd>{selected.originIds.length > 0 ? selected.originIds.join(', ') : 'none recorded'}</dd>
                </div>
                <div>
                  <dt>Assembly</dt>
                  <dd>
                    {selected.assembly.length > 0
                      ? selected.assembly.map((link) => `${link.functionName}:${link.pc}`).join(', ')
                      : selected.removedBy
                        ? 'removed before assembly'
                        : 'not emitted'}
                  </dd>
                </div>
                <div>
                  <dt>JS debug range</dt>
                  <dd>
                    {selected.js.length > 0
                      ? selected.js.map((entry) => `${entry.jsStartLine}–${entry.jsEndLine}`).join(', ')
                      : 'no generated case'}
                  </dd>
                </div>
                <div>
                  <dt>Runtime samples</dt>
                  <dd>{selected.runtime.length > 0 ? `${selected.runtime.length}` : 'not observed'}</dd>
                </div>
                <div>
                  <dt>CST node</dt>
                  <dd>
                    {(() => {
                      const chain = chains.get(selected.tacId);
                      if (!chain?.cstId) return 'no CST span recorded';
                      return (
                        <code>
                          {chain.cstId} · {chain.cstRule} · {chain.cstSpan?.line}:{chain.cstSpan?.col}
                        </code>
                      );
                    })()}
                  </dd>
                </div>
                <div>
                  <dt>Tokens</dt>
                  <dd>
                    {(() => {
                      const tokens = chains.get(selected.tacId)?.tokens ?? [];
                      return tokens.length > 0
                        ? tokens.map((token) => `${token.id}:${token.lexeme}`).join(' ')
                        : 'no token inside this span';
                    })()}
                  </dd>
                </div>
              </dl>
              {selected.removedBy ? (
                <div className="diagnostic-card">
                  <strong>Removed by optimization</strong>
                  <p>{selected.removedBy}</p>
                  <p className="muted">No surviving PC is invented for this instruction.</p>
                </div>
              ) : null}
              <h3>Source chain</h3>
              {(() => {
                const chain = chains.get(selected.tacId);
                if (!chain?.cstId) {
                  return (
                    <p className="muted">
                      No CST node contains this TAC span, so no token link is drawn. The row is kept
                      visible rather than guessed.
                    </p>
                  );
                }
                return (
                  <p className="muted" data-testid="origin-source-chain">
                    tokens [{chain.tokens.map((token) => token.id).join(', ')}] → CST{' '}
                    <code>{chain.cstId}</code> ({chain.cstRule}) → AST [{selected.originIds.join(', ') || 'none'}] →
                    TAC <code>{selected.tacId}</code> → assembly [
                    {selected.assembly.map((link) => `${link.functionName}:${link.pc}`).join(', ') || 'none'}] → JS
                    debug [{selected.js.map((entry) => entry.jsStartLine).join(', ') || 'none'}].
                  </p>
                );
              })()}
              <h3>Assembly text</h3>
              {selected.assembly.length > 0 ? (
                <pre className="log-block">{selected.assembly.map((link) => `${link.functionName}:${link.pc}  ${link.text}`).join('\n')}</pre>
              ) : (
                <p className="muted">No assembly rows reference this TAC ID.</p>
              )}
              <h3>Runtime sample</h3>
              {selected.runtime.length > 0 ? (
                <pre className="log-block">
                  {selected.runtime
                    .slice(-3)
                    .map(
                      (event) =>
                        `f${event.frame} t=${event.time.toFixed(3)} ${event.functionName}:${event.pc} ${event.opcode}\n  R=[${event.registers.map((value) => (value === null ? '·' : String(value))).join(', ')}]`,
                    )
                    .join('\n')}
                </pre>
              ) : (
                <p className="muted">Run the program to collect sampled runtime PCs.</p>
              )}
            </>
          ) : (
            <p className="muted">Select a TAC row.</p>
          )}
        </section>
      </div>
    </div>
  );
}
