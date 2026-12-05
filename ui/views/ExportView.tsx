import type { JsArtifact } from '../../core/target/jsgen.ts';

export function ExportView({
  js,
  artifactReady,
  onExport,
  onBack,
}: {
  js: JsArtifact | null;
  artifactReady: boolean;
  onExport: () => void;
  onBack: () => void;
}) {
  return (
    <div className="phase-view" data-testid="export-view">
      <header className="phase-head">
        <div>
          <p className="eyebrow">Execution · offline artifact</p>
          <h1>Export HTML</h1>
          <p className="phase-summary">
            A self-contained offline page with only the generated assembly-derived JavaScript, fixed
            worker runtime, canvas, controls and bounded console.
          </p>
        </div>
        <button type="button" className="button small" onClick={onBack}>
          Back
        </button>
      </header>

      {js && artifactReady ? (
        <>
          <section className="metric-row">
            <div className="metric">
              <span>Backend</span>
              <strong>{js.metadata.backend}</strong>
            </div>
            <div className="metric">
              <span>Canvas</span>
              <strong>
                {js.metadata.canvas.width} × {js.metadata.canvas.height}
              </strong>
            </div>
            <div className="metric">
              <span>Mapped cases</span>
              <strong>{js.metadata.instructionCount}</strong>
            </div>
            <div className="metric">
              <span>Render loop</span>
              <strong>{js.metadata.render ? 'present' : 'none'}</strong>
            </div>
          </section>

          <section className="panel">
            <h2>What is embedded</h2>
            <ul className="checklist-notes">
              <li>Generated JavaScript dispatcher from verified PCASM.</li>
              <li>Fixed worker host with bounded console, draw commands and instruction budgets.</li>
              <li>Canvas renderer, Run/Pause/Step/Stop/Restart and speed controls.</li>
              <li>Provenance hashes; no source text, AST, network URL or remote asset.</li>
            </ul>
            <p className="muted">
              Assembly hash <code>{js.metadata.assemblyTextHash.slice(0, 20)}…</code> · JS hash{' '}
              <code>{js.metadata.sourceHash.slice(0, 20)}…</code>
            </p>
            <button type="button" className="button primary" onClick={onExport} data-testid="export-html-button">
              Download standalone .html
            </button>
          </section>

          <section className="panel">
            <h2>Verified limits</h2>
            <p>
              The export was tested from <code>file://</code> in Chrome with no network. It requires
              Blob-worker support. Safari and Firefox <code>file://</code> behavior is not claimed.
              If a worker cannot start, the page reports <code>RUN006</code>; it does not switch to a
              hidden AST backend.
            </p>
          </section>
        </>
      ) : (
        <section className="panel" data-testid="export-not-ready">
          <h2>No verified artifact</h2>
          <p>
            Compile a valid program first. Export is blocked unless assembly, verifier and JavaScript
            generation all succeed; no HTML placeholder is produced.
          </p>
        </section>
      )}
    </div>
  );
}
