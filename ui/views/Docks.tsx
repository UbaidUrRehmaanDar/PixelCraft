import type { LexResult, Token } from '../../core/lexer/tokens.ts';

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

export function CanvasDock({ stale }: { stale: boolean }) {
  return (
    <section className="dock" aria-label="Canvas output">
      <header className="dock-head">
        <h2>Canvas</h2>
        <span className={stale ? 'badge warning' : 'badge'}>
          {stale ? 'stale' : 'not run'}
        </span>
      </header>
      <div className="canvas-placeholder">
        <span>Canvas output appears after a verified compile → assembly → JS run.</span>
      </div>
      <div className="dock-controls">
        <button type="button" className="button small" disabled>
          Run
        </button>
        <button type="button" className="button small" disabled>
          Step
        </button>
        <button type="button" className="button small" disabled>
          Stop
        </button>
      </div>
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
}: {
  fileName: string;
  dirty: boolean;
  message: string;
  lexicalStatus: 'not-run' | 'ok' | 'error';
  syntaxStatus: 'not-run' | 'ok' | 'error';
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
          <span className="status-dot not-run" aria-hidden="true" />
          Semantic: not run
        </span>
        <span className="status-item">
          <span className="status-dot not-run" aria-hidden="true" />
          Target: not run
        </span>
      </div>
      <div className="status-right">
        <span>{fileName}{dirty ? ' • unsaved' : ''}</span>
        <span className="status-message">{message || 'P1 foundation'}</span>
        <button type="button" className="link-button" disabled>
          Errors (0)
        </button>
        <button type="button" className="link-button" disabled>
          Symbol table
        </button>
      </div>
    </footer>
  );
}
