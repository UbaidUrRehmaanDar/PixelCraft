import { useId, useState } from 'react';
import type { ReactNode } from 'react';
import type { LexResult, Token } from '../../core/lexer/tokens.ts';
import type { SemanticResult } from '../../core/semantic/model.ts';
import type { JsArtifact } from '../../core/target/jsgen.ts';
import { CanvasSurface } from '../runtime/CanvasSurface.tsx';
import type { ExecutionState } from '../runtime/useExecution.ts';
import { ChevronIcon, PanelIcon } from '../shell/icons.tsx';

type PhaseStatus = 'not-run' | 'ok' | 'error';

function Dock({
  title,
  badge,
  children,
  defaultOpen = true,
  testId,
}: {
  title: string;
  badge: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
  testId?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const bodyId = useId();
  return (
    <section className="dock" data-testid={testId}>
      <header className="dock-head">
        <h2>{title}</h2>
        <div className="dock-head-right">
          {badge}
          <button
            type="button"
            className={open ? 'dock-collapse open' : 'dock-collapse'}
            aria-expanded={open}
            aria-controls={bodyId}
            aria-label={open ? `Collapse ${title} panel` : `Expand ${title} panel`}
            onClick={() => setOpen((current) => !current)}
          >
            <ChevronIcon />
          </button>
        </div>
      </header>
      <div className="dock-body" id={bodyId} hidden={!open}>
        {children}
      </div>
    </section>
  );
}

export function TokenDock({
  result,
  onTokenClick,
}: {
  result: LexResult | null;
  onTokenClick: (token: Token) => void;
}) {
  return (
    <Dock
      title="Tokens"
      badge={
        <span
          className={
            result ? (result.diagnostics.length > 0 ? 'badge warning' : 'badge ok') : 'badge warning'
          }
        >
          {result ? `${result.tokenCount} scanned` : 'not run'}
        </span>
      }
    >
      {!result ? (
        <>
          <p className="dock-empty">
            Press Compile to run the real Phase 2 scanner. No placeholder tokens are generated.
          </p>
          <p className="dock-hint">
            Tip: <kbd>Ctrl</kbd> <kbd>Enter</kbd> compiles from anywhere.
          </p>
        </>
      ) : (
        <ul className="token-preview">
          {result.tokens
            .filter((token) => token.kind !== 'EOF')
            .slice(0, 8)
            .map((token) => (
              <li key={token.id}>
                <button type="button" className="token-preview-row" onClick={() => onTokenClick(token)}>
                  <code>{token.kind}</code>
                  <span>{JSON.stringify(token.lexeme)}</span>
                  <small>
                    {token.span.line}:{token.span.col}
                  </small>
                </button>
              </li>
            ))}
          {result.tokenCount === 0 ? <li className="dock-empty">No tokens.</li> : null}
        </ul>
      )}
    </Dock>
  );
}

export function SymbolDock({
  result,
  onOpen,
}: {
  result: SemanticResult | null;
  onOpen: () => void;
}) {
  const globals = result?.symbols.filter((symbol) => symbol.storageClass === 'global') ?? [];
  const functions = result?.symbols.filter((symbol) => symbol.kind === 'function') ?? [];
  return (
    <Dock
      title="Symbols"
      badge={
        <span className={result ? (result.status === 'ok' ? 'badge ok' : 'badge warning') : 'badge warning'}>
          {result ? `${result.stats.symbolCount} resolved` : 'not run'}
        </span>
      }
    >
      {!result ? (
        <p className="dock-empty">Semantic analysis has not run. No symbol rows are invented.</p>
      ) : (
        <>
          <p className="dock-empty">
            {result.stats.scopeCount} scopes · {result.stats.frameCount} frame(s) ·{' '}
            {result.stats.errorCount} error(s)
          </p>
          <ul className="token-preview">
            {[...functions, ...globals].slice(0, 4).map((symbol) => (
              <li key={symbol.id}>
                <button type="button" className="token-preview-row" onClick={onOpen}>
                  <code>{symbol.name}</code>
                  <span>{symbol.type}</span>
                  <small>{symbol.scopeId}</small>
                </button>
              </li>
            ))}
            {result.symbols.length === 0 ? <li className="dock-empty">No user symbols.</li> : null}
          </ul>
          <button type="button" className="button small" onClick={onOpen}>
            Open symbol table
          </button>
        </>
      )}
    </Dock>
  );
}

export function CanvasDock({
  stale,
  js,
  execution,
  speed,
  onRun,
  onPause,
  onResume,
  onStep,
  onStop,
  onRestart,
  onSpeed,
}: {
  stale: boolean;
  js: JsArtifact | null;
  execution: ExecutionState;
  speed: number;
  onRun: () => void;
  onPause: () => void;
  onResume: () => void;
  onStep: () => void;
  onStop: () => void;
  onRestart: () => void;
  onSpeed: (value: number) => void;
}) {
  const active =
    execution.status === 'running' ||
    execution.status === 'paused' ||
    execution.status === 'starting' ||
    execution.status === 'error' ||
    execution.status === 'stopped';
  return (
    <Dock
      title="Canvas"
      testId="canvas-dock"
      badge={
        <span
          className={
            stale
              ? 'badge warning'
              : execution.status === 'error'
                ? 'badge error'
                : active
                  ? 'badge ok'
                  : 'badge'
          }
        >
          {stale ? 'stale' : execution.status === 'idle' ? 'not run' : execution.status}
        </span>
      }
    >
      {js && active && execution.engine ? (
        <CanvasSurface
          width={js.metadata.canvas.width}
          height={js.metadata.canvas.height}
          draws={execution.draws}
          stale={stale}
        />
      ) : (
        <div className="canvas-placeholder">
          <PanelIcon />
          <span>Canvas output appears after a verified compile → assembly → JS run.</span>
        </div>
      )}
      <div className="dock-controls">
        <button type="button" className="button small primary" onClick={onRun} data-testid="canvas-run">
          Run
        </button>
        <button
          type="button"
          className="button small"
          onClick={execution.status === 'paused' ? onResume : onPause}
          disabled={execution.status !== 'running' && execution.status !== 'paused'}
        >
          {execution.status === 'paused' ? 'Resume' : 'Pause'}
        </button>
        <button
          type="button"
          className="button small"
          onClick={onStep}
          disabled={!js || execution.status === 'idle'}
          data-testid="canvas-step"
        >
          Step
        </button>
        <button
          type="button"
          className="button small"
          onClick={onStop}
          disabled={execution.status === 'idle' || execution.status === 'stopped'}
          data-testid="canvas-stop"
        >
          Stop
        </button>
      </div>
      <div className="dock-controls">
        <label className="dock-inline">
          Speed{' '}
          <select
            aria-label="Playback speed"
            value={speed}
            onChange={(event) => onSpeed(Number(event.target.value))}
          >
            <option value={1}>1×</option>
            <option value={2}>2×</option>
            <option value={4}>4×</option>
          </select>
        </label>
        <button
          type="button"
          className="button small"
          onClick={onRestart}
          disabled={!js}
          data-testid="canvas-restart"
        >
          Restart
        </button>
      </div>
      {active ? (
        <p className="dock-metadata" data-testid="canvas-status">
          run {execution.runId ?? '—'} · frame {execution.frame} · t {execution.time.toFixed(3)} s ·{' '}
          {execution.instructions} instr · {execution.draws.length} draw(s)
        </p>
      ) : null}
      {execution.output.length > 0 ? (
        <pre className="dock-log" data-testid="canvas-log">
          {execution.output.slice(-6).join(String.fromCharCode(10))}
        </pre>
      ) : null}
      {execution.error ? (
        <p className="dock-error">
          {execution.error.code}: {execution.error.message}
        </p>
      ) : null}
    </Dock>
  );
}

function statusDot(status: PhaseStatus): string {
  return status === 'not-run' ? 'status-dot not-run' : status === 'ok' ? 'status-dot ok' : 'status-dot error';
}

function statusLabel(status: PhaseStatus): string {
  return status === 'not-run' ? 'not run' : status === 'ok' ? 'ok' : 'errors';
}

const PHASES: Array<{ key: string; label: string; short: string }> = [
  { key: 'lexical', label: 'Lexical', short: 'LEX' },
  { key: 'syntax', label: 'Syntax', short: 'SYN' },
  { key: 'semantic', label: 'Semantic', short: 'SEM' },
  { key: 'icg', label: 'ICG', short: 'ICG' },
  { key: 'optimize', label: 'Optimize', short: 'OPT' },
  { key: 'target', label: 'Target', short: 'TGT' },
  { key: 'assembly', label: 'Assembly', short: 'ASM' },
  { key: 'js', label: 'JS', short: 'JS' },
  { key: 'execution', label: 'Execution', short: 'RUN' },
];

export function StatusBar({
  fileName,
  dirty,
  lexicalStatus,
  syntaxStatus,
  semanticStatus,
  icgStatus,
  optimizeStatus,
  targetStatus,
  assemblyStatus,
  jsStatus,
  executionStatus,
  errorCount,
  symbolCount,
  onOpenErrors,
  onOpenSymbols,
}: {
  fileName: string;
  dirty: boolean;
  lexicalStatus: PhaseStatus;
  syntaxStatus: PhaseStatus;
  semanticStatus: PhaseStatus;
  icgStatus: PhaseStatus;
  optimizeStatus: PhaseStatus;
  targetStatus: PhaseStatus;
  assemblyStatus: PhaseStatus;
  jsStatus: PhaseStatus;
  executionStatus: PhaseStatus;
  errorCount: number;
  symbolCount: number;
  onOpenErrors: () => void;
  onOpenSymbols: () => void;
}) {
  const values: Record<string, PhaseStatus> = {
    lexical: lexicalStatus,
    syntax: syntaxStatus,
    semantic: semanticStatus,
    icg: icgStatus,
    optimize: optimizeStatus,
    target: targetStatus,
    assembly: assemblyStatus,
    js: jsStatus,
    execution: executionStatus,
  };
  const passed = PHASES.filter((phase) => values[phase.key] === 'ok').length;

  return (
    <footer className="statusbar">
      <div className="status-phases" role="group" aria-label="Phase status">
        {PHASES.map((phase) => (
          <span
            key={phase.key}
            className="status-phase"
            title={`${phase.label}: ${statusLabel(values[phase.key])}`}
          >
            <i className={`status-segment ${values[phase.key]}`} aria-hidden="true" />
            <b aria-hidden="true">{phase.short}</b>
            <span className="sr-only">
              {phase.label}: {statusLabel(values[phase.key])}
            </span>
          </span>
        ))}
      </div>
      <span className="status-progress" title="Phases that ran and passed">
        {passed} of {PHASES.length} passed
      </span>
      <div className="status-right">
        <span className="status-file">
          {fileName}
          {dirty ? ' • unsaved' : ''}
        </span>
        <button type="button" className="link-button" onClick={onOpenErrors}>
          Errors ({errorCount})
        </button>
        <button type="button" className="link-button" onClick={onOpenSymbols}>
          Symbols ({symbolCount})
        </button>
        <details className="status-details">
          <summary>Phases</summary>
          <div className="status-details-body">
            {PHASES.map((phase) => {
              const status = values[phase.key];
              return (
                <div className="status-details-row" key={`detail-${phase.key}`}>
                  <span>
                    <span className={statusDot(status)} aria-hidden="true" />
                    {phase.label}
                  </span>
                  <span>{statusLabel(status)}</span>
                </div>
              );
            })}
          </div>
        </details>
      </div>
    </footer>
  );
}
