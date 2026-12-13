import type { ChangeEvent, RefObject } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BoltIcon,
  DownloadIcon,
  FolderIcon,
  PanelBottomIcon,
  PlayIcon,
  SaveIcon,
  SearchIcon,
  SparkIcon,
} from './icons.tsx';
import { EASE } from './motion.ts';

export interface TopBarProps {
  fileName: string;
  dirty: boolean;
  groupLabel: string;
  viewLabel: string;
  onSplash: () => void;
  onOpen: () => void;
  onSave: () => void;
  onLoadDemo: () => void;
  onCompile: () => void;
  onRun: () => void;
  onExportHtml: () => void;
  onOpenPalette: () => void;
  onToggleEditor: () => void;
  editorCollapsed: boolean;
  canRun: boolean;
  canExportHtml: boolean;
  fileInputRef: RefObject<HTMLInputElement | null>;
  onFileChosen: (event: ChangeEvent<HTMLInputElement>) => void;
  message: string;
  onDismissMessage: () => void;
  buildStatus: 'idle' | 'ready' | 'error';
}

export function TopBar({
  fileName,
  dirty,
  groupLabel,
  viewLabel,
  onSplash,
  onOpen,
  onSave,
  onLoadDemo,
  onCompile,
  onRun,
  onExportHtml,
  onOpenPalette,
  onToggleEditor,
  editorCollapsed,
  canRun,
  canExportHtml,
  fileInputRef,
  onFileChosen,
  message,
  onDismissMessage,
  buildStatus,
}: TopBarProps) {
  const tone = /error|failed|blocked|exceeds|only \.pxl|could not|not accepted/i.test(message)
    ? 'error'
    : /ok\b|ok\.|saved|loaded|verified|exported|execution/i.test(message)
      ? 'success'
      : 'info';

  return (
    <>
      <header className="topbar">
        <div className="topbar-left">
          <button
            type="button"
            className="brand"
            onClick={onSplash}
            aria-label="PixelCraft — replay start-up splash"
            title="Replay splash"
          >
            <span className="app-mark" aria-hidden="true">
              <span className="app-mark-grid">
                {Array.from({ length: 9 }, (_, index) => (
                  <i key={index} className={index === 2 || index === 5 || index === 7 ? 'on' : ''} />
                ))}
              </span>
            </span>
            <span className="brand-name">PixelCraft</span>
          </button>

          <span className="topbar-crumb" title={`${groupLabel} / ${viewLabel}`}>
            <span>{groupLabel}</span>
            <span className="crumb-sep">/</span>
            <strong>{viewLabel}</strong>
          </span>

          <span
            className={dirty ? 'file-chip dir' : 'file-chip'}
            title={dirty ? `${fileName} — unsaved changes` : fileName}
          >
            <span className="file-chip-dot" aria-hidden="true" />
            {fileName}
          </span>
        </div>

        <button
          type="button"
          className="command-trigger"
          onClick={onOpenPalette}
          aria-keyshortcuts="Control+K"
        >
          <SearchIcon />
          <span>Jump to…</span>
          <kbd aria-hidden="true">Ctrl K</kbd>
        </button>

        <div className="topbar-actions">
          <div className="topbar-group" role="group" aria-label="File">
            <input
              ref={fileInputRef}
              type="file"
              accept=".pxl,text/plain"
              className="sr-only"
              onChange={onFileChosen}
              aria-label="Open PixelCraft source file"
            />
            <button type="button" className="button ghost" onClick={onOpen} title="Open a .pxl file" aria-label="Open">
              <FolderIcon />
              <span className="button-label">Open</span>
            </button>
            <button type="button" className="button ghost" onClick={onSave} title="Save the source file" aria-label="Save">
              <SaveIcon />
              <span className="button-label">Save</span>
            </button>
            <button
              type="button"
              className="button ghost"
              onClick={onLoadDemo}
              title="Load the demo program"
              aria-label="Demo"
            >
              <SparkIcon />
              <span className="button-label">Demo</span>
            </button>
          </div>

          <span className="topbar-divider" aria-hidden="true" />

          <div className="topbar-group" role="group" aria-label="Build">
            <motion.span
              key={buildStatus}
              className={
                buildStatus === 'ready'
                  ? 'build-dot ready'
                  : buildStatus === 'error'
                    ? 'build-dot error'
                    : 'build-dot'
              }
              title={
                buildStatus === 'ready'
                  ? 'Build verified'
                  : buildStatus === 'error'
                    ? 'Build failed'
                    : 'No build yet'
              }
              aria-hidden="true"
              animate={buildStatus === 'idle' ? undefined : { scale: [1, 1.35, 1] }}
              transition={{ duration: 0.3, ease: EASE }}
            />
            <button
              type="button"
              className="button primary"
              onClick={onCompile}
              title="Compile all phases (Ctrl Enter)"
            >
              <BoltIcon />
              Compile
              <kbd className="shortcut" aria-hidden="true">
                Ctrl ↵
              </kbd>
            </button>
            <button
              type="button"
              className="button run"
              onClick={onRun}
              disabled={!canRun}
              data-testid="topbar-run"
              title="Compile, then execute the verified program in a worker"
            >
              <PlayIcon />
              Run
            </button>
            <button
              type="button"
              className="button ghost"
              onClick={onExportHtml}
              disabled={!canExportHtml}
              data-testid="topbar-export-html"
              title="Download a self-contained offline HTML program"
              aria-label="Export HTML"
            >
              <DownloadIcon />
            </button>
            <button
              type="button"
              className="button ghost"
              onClick={onToggleEditor}
              aria-pressed={!editorCollapsed}
              aria-label={editorCollapsed ? 'Show source editor' : 'Hide source editor'}
              title={editorCollapsed ? 'Show source editor' : 'Hide source editor'}
            >
              <PanelBottomIcon />
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence initial={false}>
        {message ? (
          <motion.p
            className={`topbar-message ${tone}`}
            role="status"
            title={message}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2, ease: EASE }}
          >
            <button
              type="button"
              className="topbar-message-tag"
              onClick={onDismissMessage}
              aria-label={`${tone === 'error' ? 'error' : tone === 'success' ? 'ok' : 'log'} — dismiss message`}
              title="Dismiss message"
            >
              {tone === 'error' ? 'error' : tone === 'success' ? 'ok' : 'log'}
            </button>
            <span className="topbar-message-text">{message}</span>
          </motion.p>
        ) : null}
      </AnimatePresence>
    </>
  );
}
