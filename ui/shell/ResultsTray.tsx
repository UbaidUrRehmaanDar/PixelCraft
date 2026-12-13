import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { LexResult, Token } from '../../core/lexer/tokens.ts';
import type { SemanticResult } from '../../core/semantic/model.ts';
import type { JsArtifact } from '../../core/target/jsgen.ts';
import type { ExecutionState } from '../runtime/useExecution.ts';
import { CanvasDock, SymbolDock, TokenDock } from '../views/Docks.tsx';
import { ChevronIcon, PanelBottomIcon } from './icons.tsx';
import { EASE } from './motion.ts';

export type ResultTab = 'tokens' | 'symbols' | 'canvas';

export interface ResultsTrayProps {
  lexResult: LexResult | null;
  semanticResult: SemanticResult | null;
  js: JsArtifact | null;
  stale: boolean;
  execution: ExecutionState;
  speed: number;
  onTokenClick: (token: Token) => void;
  onOpenSymbols: () => void;
  onRun: () => void;
  onPause: () => void;
  onResume: () => void;
  onStep: () => void;
  onStop: () => void;
  onRestart: () => void;
  onSpeed: (value: number) => void;
  maximized: boolean;
  onToggleMaximize: () => void;
}

/**
 * One bottom tray instead of a permanent three-column dock. It opens itself
 * when real output arrives, switches to Canvas when a run starts, and can be
 * collapsed back to a single quiet row.
 */
export function ResultsTray({
  lexResult,
  semanticResult,
  js,
  stale,
  execution,
  speed,
  onTokenClick,
  onOpenSymbols,
  onRun,
  onPause,
  onResume,
  onStep,
  onStop,
  onRestart,
  onSpeed,
  maximized,
  onToggleMaximize,
}: ResultsTrayProps) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<ResultTab>('tokens');
  const activeRef = useRef(false);

  const running = execution.status !== 'idle';
  const active =
    execution.status === 'starting' ||
    execution.status === 'running' ||
    execution.status === 'paused';

  /*
   * Keyed on the status itself rather than a derived "is it not idle" boolean:
   * a finished run settles at 'stopped', so that boolean would stay true and
   * the second Run would never re-open the tray or show the canvas again.
   */
  useEffect(() => {
    activeRef.current = active;
    if (!active) return;
    setOpen(true);
    setTab('canvas');
  }, [active]);

  useEffect(() => {
    if (!lexResult) return;
    setOpen(true);
    if (!activeRef.current) setTab('tokens');
  }, [lexResult]);

  useEffect(() => {
    if (!semanticResult || activeRef.current) return;
    setTab((current) => (current === 'canvas' ? 'symbols' : current));
  }, [semanticResult]);

  const panel =
    tab === 'canvas' ? (
      <CanvasDock
        stale={stale}
        js={js}
        execution={execution}
        speed={speed}
        onRun={onRun}
        onPause={onPause}
        onResume={onResume}
        onStep={onStep}
        onStop={onStop}
        onRestart={onRestart}
        onSpeed={onSpeed}
      />
    ) : tab === 'symbols' ? (
      <SymbolDock result={semanticResult} onOpen={onOpenSymbols} />
    ) : (
      <TokenDock result={lexResult} onTokenClick={onTokenClick} />
    );

  return (
    <section className={open ? 'results-tray' : 'results-tray collapsed'} aria-label="Results">
      <div className="results-tabs">
        <div className="results-tablist" role="tablist" aria-label="Result panes">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'tokens'}
          className={tab === 'tokens' ? 'results-tab active' : 'results-tab'}
          onClick={() => {
            setTab('tokens');
            setOpen(true);
          }}
        >
          Tokens
          <span className="results-tab-count">{lexResult ? lexResult.tokenCount : '—'}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'symbols'}
          className={tab === 'symbols' ? 'results-tab active' : 'results-tab'}
          onClick={() => {
            setTab('symbols');
            setOpen(true);
          }}
        >
          Symbols
          <span className="results-tab-count">{semanticResult ? semanticResult.stats.symbolCount : '—'}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'canvas'}
          className={tab === 'canvas' ? 'results-tab active' : 'results-tab'}
          onClick={() => {
            setTab('canvas');
            setOpen(true);
          }}
        >
          Canvas
          <span className={running ? `status-dot ${execution.status === 'error' ? 'error' : 'ok'}` : 'status-dot'} />
        </button>
        </div>

        <span className="results-spacer" />

        <button
          type="button"
          className="tray-maximize"
          aria-pressed={maximized}
          aria-label={maximized ? 'Restore results height' : 'Maximize results'}
          title={maximized ? 'Restore results height' : 'Maximize results'}
          onClick={() => {
            setOpen(true);
            onToggleMaximize();
          }}
        >
          <PanelBottomIcon />
        </button>

        <button
          type="button"
          className="tray-toggle"
          aria-expanded={open}
          aria-label={open ? 'Collapse results' : 'Expand results'}
          onClick={() => setOpen((current) => !current)}
        >
          <ChevronIcon />
        </button>
      </div>

      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            className="results-shell"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{
              height: { duration: 0.34, ease: EASE },
              opacity: { duration: 0.2, ease: EASE },
            }}
          >
            <div className="results-body" role="tabpanel" aria-label={`${tab} results`}>
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={tab}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18, ease: EASE }}
                >
                  {panel}
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}
