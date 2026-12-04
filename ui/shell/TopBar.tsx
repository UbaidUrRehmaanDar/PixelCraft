import type { ChangeEvent, RefObject } from 'react';

export interface TopBarProps {
  fileName: string;
  dirty: boolean;
  onOpen: () => void;
  onSave: () => void;
  onLoadDemo: () => void;
  onCompile: () => void;
  onRun: () => void;
  onExportHtml: () => void;
  canRun: boolean;
  canExportHtml: boolean;
  fileInputRef: RefObject<HTMLInputElement | null>;
  onFileChosen: (event: ChangeEvent<HTMLInputElement>) => void;
  message: string;
}

export function TopBar({
  fileName,
  dirty,
  onOpen,
  onSave,
  onLoadDemo,
  onCompile,
  onRun,
  onExportHtml,
  canRun,
  canExportHtml,
  fileInputRef,
  onFileChosen,
  message,
}: TopBarProps) {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <span className="topbar-logo" aria-hidden="true">
          ▦
        </span>
        <strong className="topbar-title">PixelCraft Studio</strong>
        <span className="file-chip" title={fileName}>
          {fileName}
          {dirty ? ' •' : ''}
        </span>
      </div>
      <div className="topbar-actions">
        <input
          ref={fileInputRef}
          type="file"
          accept=".pxl,text/plain"
          className="sr-only"
          onChange={onFileChosen}
          aria-label="Open PixelCraft source file"
        />
        <button type="button" className="button" onClick={onOpen}>
          Open
        </button>
        <button type="button" className="button" onClick={onSave}>
          Save
        </button>
        <button type="button" className="button" onClick={onLoadDemo}>
          Demo
        </button>
        <button
          type="button"
          className="button primary"
          onClick={onCompile}
          title="Compilation starts at Phase 2; no phase results are fabricated"
        >
          Compile
        </button>
        <button
          type="button"
          className="button"
          onClick={onRun}
          disabled={!canRun}
          data-testid="topbar-run"
          title="Compile, then execute verified assembly-derived JavaScript in an isolated worker"
        >
          Run
        </button>
        <button
          type="button"
          className="button"
          onClick={onExportHtml}
          disabled={!canExportHtml}
          data-testid="topbar-export-html"
          title="Download a self-contained offline HTML program"
        >
          Export HTML
        </button>
      </div>
      {message ? (
        <p className="topbar-message" role="status">
          {message}
        </p>
      ) : null}
    </header>
  );
}
