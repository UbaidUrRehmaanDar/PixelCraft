import type { LexResult, Token } from '../../core/lexer/tokens.ts';
import type { SemanticResult } from '../../core/semantic/model.ts';
import type { JsArtifact } from '../../core/target/jsgen.ts';
import { CanvasSurface } from '../runtime/CanvasSurface.tsx';
import type { ExecutionState } from '../runtime/useExecution.ts';

export function TokenDock({
  result,
  onTokenClick,
}: {
  result: LexResult | null;
  onTokenClick: (token: Token) => void;
}) {
  return (
    <section className="dock" aria-label="Token panel">
      <header className="dock-head">
        <h2>Tokens</h2>
        <span className={result ? (result.diagnostics.length > 0 ? 'badge warning' : 'badge ok') : 'badge warning'}>
          {result ? `${result.tokenCount} scanned` : 'not run'}
        </span>
      </header>
      {!result ? (
        <>
          <p className="dock-empty">
            Press Compile to run the real Phase 2 scanner. No placeholder tokens are generated.
          </p>
          <div className="dock-skeleton" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
        </>
      ) : (
        <ul className="token-preview">
          {result.tokens
            .filter((token) => token.kind !== 'EOF')
            .slice(0, 10)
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
    </section>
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
    <section className="dock" aria-label="Symbol table summary">
      <header className="dock-head">
        <h2>Symbols</h2>
        <span className={result ? (result.status === 'ok' ? 'badge ok' : 'badge warning') : 'badge warning'}>
          {result ? `${result.stats.symbolCount} resolved` : 'not run'}
        </span>
      </header>
      {!result ? (
        <p className="dock-empty">
          Semantic analysis has not run. No symbol rows are invented.
        </p>
      ) : (
        <>
          <p className="dock-empty">
            {result.stats.scopeCount} scopes · {result.stats.frameCount} frame(s) ·{' '}
            {result.stats.errorCount} error(s)
          </p>
          <ul className="token-preview">
            {[...functions, ...globals].slice(0, 6).map((symbol) => (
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
    </section>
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
    <section className="dock" aria-label="Canvas output" data-testid="canvas-dock">
      <header className="dock-head">
        <h2>Canvas</h2>
        <span className={stale ? 'badge warning' : execution.status === 'error' ? 'badge error' : active ? 'badge ok' : 'badge'}>
          {stale ? 'stale' : execution.status === 'idle' ? 'not run' : execution.status}
        </span>
      </header>
      {js && active && execution.engine ? (
        <CanvasSurface
          width={js.metadata.canvas.width}
          height={js.metadata.canvas.height}
          draws={execution.draws}
          stale={stale}
        />
      ) : (
        <div className="canvas-placeholder">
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
        <button type="button" className="button small" onClick={onStep} disabled={!js || execution.status === 'idle'} data-testid="canvas-step">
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
        <button type="button" className="button small" onClick={onRestart} disabled={!js} data-testid="canvas-restart">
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
    </section>
  );
}

function statusDot(status: 'not-run' | 'ok' | 'error'): string {
  return status === 'not-run' ? 'status-dot not-run' : status === 'ok' ? 'status-dot ok' : 'status-dot error';
}

function statusLabel(status: 'not-run' | 'ok' | 'error'): string {
  return status === 'not-run' ? 'not run' : status === 'ok' ? 'ok' : 'errors';
}

export function StatusBar({
  fileName,
  dirty,
  message,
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
  message: string;
  lexicalStatus: 'not-run' | 'ok' | 'error';
  syntaxStatus: 'not-run' | 'ok' | 'error';
  semanticStatus: 'not-run' | 'ok' | 'error';
  icgStatus: 'not-run' | 'ok' | 'error';
  optimizeStatus: 'not-run' | 'ok' | 'error';
  targetStatus: 'not-run' | 'ok' | 'error';
  assemblyStatus: 'not-run' | 'ok' | 'error';
  jsStatus: 'not-run' | 'ok' | 'error';
  executionStatus: 'not-run' | 'ok' | 'error';
  errorCount: number;
  symbolCount: number;
  onOpenErrors: () => void;
  onOpenSymbols: () => void;
}) {
  return (
    <footer className="statusbar">
      <div className="status-left">
        <span className="status-item">
          <span className={statusDot(lexicalStatus)} aria-hidden="true" />
          Lexical: {statusLabel(lexicalStatus)}
        </span>
        <span className="status-item">
          <span className={statusDot(syntaxStatus)} aria-hidden="true" />
          Syntax: {statusLabel(syntaxStatus)}
        </span>
        <span className="status-item">
          <span className={statusDot(semanticStatus)} aria-hidden="true" />
          Semantic: {statusLabel(semanticStatus)}
        </span>
        <span className="status-item">
          <span className={statusDot(icgStatus)} aria-hidden="true" />
          ICG: {statusLabel(icgStatus)}
        </span>
        <span className="status-item">
          <span className={statusDot(optimizeStatus)} aria-hidden="true" />
          Optimize: {statusLabel(optimizeStatus)}
        </span>
        <span className="status-item">
          <span className={statusDot(targetStatus)} aria-hidden="true" />
          Target: {statusLabel(targetStatus)}
        </span>
        <span className="status-item">
          <span className={statusDot(assemblyStatus)} aria-hidden="true" />
          Assembly: {statusLabel(assemblyStatus)}
        </span>
        <span className="status-item">
          <span className={statusDot(jsStatus)} aria-hidden="true" />
          JS: {statusLabel(jsStatus)}
        </span>
        <span className="status-item">
          <span className={statusDot(executionStatus)} aria-hidden="true" />
          Execution: {statusLabel(executionStatus)}
        </span>
      </div>
      <div className="status-right">
        <span>{fileName}{dirty ? ' • unsaved' : ''}</span>
        <span className="status-message">{message || 'P1 foundation'}</span>
        <button type="button" className="link-button" onClick={onOpenErrors}>
          Errors ({errorCount})
        </button>
        <button type="button" className="link-button" onClick={onOpenSymbols}>
          Symbols ({symbolCount})
        </button>
      </div>
    </footer>
  );
}
