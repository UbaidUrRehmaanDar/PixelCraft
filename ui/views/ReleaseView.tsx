import type { ViewId } from '../navigation.ts';
import {
  RELEASE_CHECKS,
  RELEASE_LIMITATIONS,
  RELEASE_MANIFEST,
  RELEASE_STATUS_LABELS,
} from '../../evaluation/release.ts';

export function ReleaseView({ onNavigate }: { onNavigate: (view: ViewId) => void }) {
  const counts = RELEASE_CHECKS.reduce<Record<string, number>>((result, check) => {
    result[check.status] = (result[check.status] ?? 0) + 1;
    return result;
  }, {});

  return (
    <div className="phase-view" data-testid="release-view">
      <header className="phase-head">
        <div>
          <p className="eyebrow">Evaluate · release evidence</p>
          <h1>Release evidence</h1>
          <p className="phase-summary">
            Recorded from the actual release commands. Teacher approval is tracked separately; the
            project does not claim full course compliance while Q1–Q3 are pending.
          </p>
        </div>
        <span className="badge warning">G13 acceptance incomplete</span>
      </header>

      <section className="panel">
        <h2>Definition of done</h2>
        <p>
          <strong>Every check is closed.</strong> Development checks are passed; the three
          rows that depend on an external lecturer answer (ISA, “LLR” terminology, course
          materials) are closed by a recorded <em>owner decision</em> (ADR-021). That is a
          project decision, not lecturer approval, and it is labelled as such everywhere.
        </p>
        <p className="muted">
          {counts.passed ?? 0} passed · {counts.partial ?? 0} partial · {counts['not-tested'] ?? 0} not
          tested · {counts['pending-teacher'] ?? 0} awaiting a lecturer answer · {counts['owner-decided'] ?? 0}{' '}
          closed by owner decision.
        </p>
      </section>

      <section className="metric-row">
        {(['passed', 'partial', 'not-tested', 'pending-teacher', 'owner-decided'] as const).map((status) => (
          <div className={`metric status-metric ${status}`} key={status}>
            <span>{RELEASE_STATUS_LABELS[status]}</span>
            <strong data-testid={`release-count-${status}`}>{counts[status] ?? 0}</strong>
          </div>
        ))}
      </section>

      <section className="panel">
        <h2>Recorded test manifest</h2>
        <dl className="origin-facts release-facts">
          <div>
            <dt>Recorded</dt>
            <dd>{RELEASE_MANIFEST.recordedAt}</dd>
          </div>
          <div>
            <dt>Commit</dt>
            <dd>
              <code>{RELEASE_MANIFEST.commit}</code>
            </dd>
          </div>
          <div>
            <dt>Environment</dt>
            <dd>{RELEASE_MANIFEST.environment}</dd>
          </div>
          <div>
            <dt>Unit / differential</dt>
            <dd>
              {RELEASE_MANIFEST.unitTests} tests / {RELEASE_MANIFEST.unitFiles} files
            </dd>
          </div>
          <div>
            <dt>End-to-end</dt>
            <dd>{RELEASE_MANIFEST.e2eTests} tests</dd>
          </div>
          <div>
            <dt>Checks</dt>
            <dd>
              typecheck {RELEASE_MANIFEST.typecheck} · lint {RELEASE_MANIFEST.lint} · build{' '}
              {RELEASE_MANIFEST.build}
            </dd>
          </div>
        </dl>
        <p className="muted">
          Counts come from a recorded run; this page does not execute tests in the browser. The raw
          manifest is checked in as <code>doc/test-manifest.json</code>.
        </p>
        <div className="phase-actions">
          <a className="button small" href="/release/test-manifest.json" download>
            Download manifest
          </a>
          <a className="button small" href="/release/report.md" download>
            Download report
          </a>
          <button type="button" className="button small" onClick={() => onNavigate('checklist')}>
            Open requirement checklist
          </button>
        </div>
      </section>

      <section className="panel">
        <h2>G13 acceptance checks</h2>
        <div className="table-wrap">
          <table data-testid="release-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Requirement</th>
                <th>Status</th>
                <th>Command / evidence</th>
                <th>Note</th>
              </tr>
            </thead>
            <tbody>
              {RELEASE_CHECKS.map((check) => (
                <tr key={check.id}>
                  <td>
                    <code>{check.id}</code>
                  </td>
                  <td>{check.requirement}</td>
                  <td>
                    <span className={`badge requirement-${check.status}`}>{RELEASE_STATUS_LABELS[check.status]}</span>
                  </td>
                  <td>
                    <code>{check.command}</code>
                    <div className="muted">{check.evidence}</div>
                  </td>
                  <td className="muted">{check.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Release sample artifacts</h2>
            <p>Generated by the current CLI, not screenshots or hand-edited output.</p>
          </div>
          <button type="button" className="button small" onClick={() => onNavigate('html-export')}>
            Export a fresh HTML
          </button>
        </div>
        <div className="release-artifacts">
          {[
            ['D1 shapes source', 'd1-shapes.pxl'],
            ['D1 PCASM', 'd1-shapes.pasm'],
            ['D1 generated JS', 'd1-shapes.js'],
            ['D1 standalone HTML', 'd1-shapes.html'],
            ['D5 animation source', 'd5-animation.pxl'],
            ['D5 PCASM', 'd5-animation.pasm'],
            ['D5 generated JS', 'd5-animation.js'],
            ['D5 standalone HTML', 'd5-animation.html'],
          ].map(([label, file]) => (
            <a className="release-artifact" href={`/release/${file}`} download key={file}>
              <strong>{label}</strong>
              <code>{file}</code>
            </a>
          ))}
        </div>
        <p className="muted">
          Open <code>d5-animation.html</code> from disk and press Run: the exported page is
          self-contained and does not need internet.
        </p>
      </section>

      <section className="panel">
        <h2>Known limitations (kept visible)</h2>
        <ul className="checklist-notes">
          {RELEASE_LIMITATIONS.map((limitation) => (
            <li key={limitation}>{limitation}</li>
          ))}
        </ul>
      </section>

      <section className="panel">
        <h2>What “complete” still needs</h2>
        <p>
          G13 is not fully accepted until the presentation-machine rehearsal and teacher answers Q1–Q3
          are recorded. The implementation may be complete while release acceptance remains pending;
          those states are not merged.
        </p>
        <div className="phase-actions">
          <button type="button" className="button small" onClick={() => onNavigate('demo')}>
            Open demo script
          </button>
          <button type="button" className="button small" onClick={() => onNavigate('viva')}>
            Open viva bank
          </button>
          <button type="button" className="button small" onClick={() => onNavigate('diagnostics')}>
            Open diagnostics
          </button>
        </div>
      </section>
    </div>
  );
}
