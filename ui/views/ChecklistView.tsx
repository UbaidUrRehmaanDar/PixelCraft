import { useMemo, useState } from 'react';
import type { ViewId } from '../navigation.ts';
import { REQUIREMENT_ROWS, STATUS_LABELS } from '../../evaluation/requirements.ts';
import type { CheckStatus } from '../../evaluation/requirements.ts';

const STATUS_ORDER: CheckStatus[] = [
  'passed',
  'partial',
  'not-tested',
  'pending-teacher',
  'owner-decided',
  'not-applicable',
];

export function ChecklistView({
  onNavigate,
}: {
  onNavigate: (view: ViewId) => void;
}) {
  const [filter, setFilter] = useState<'all' | CheckStatus>('all');
  const rows = useMemo(
    () => REQUIREMENT_ROWS.filter((row) => filter === 'all' || row.status === filter),
    [filter],
  );
  const counts = useMemo(() => {
    const result = Object.fromEntries(STATUS_ORDER.map((status) => [status, 0])) as Record<CheckStatus, number>;
    for (const row of REQUIREMENT_ROWS) result[row.status] += 1;
    return result;
  }, []);

  const exportMarkdown = () => {
    const text = [
      '# PixelCraft requirement checklist',
      '',
      '| ID | Topic | Route | Evidence | Fixture | Status | Note |',
      '|---|---|---|---|---|---|---|',
      ...REQUIREMENT_ROWS.map(
        (row) =>
          `| ${row.id} | ${row.topic} | ${row.route} | ${row.evidence} | ${row.fixture} | ${STATUS_LABELS[row.status]} | ${row.note.replace(/\|/g, '\\|')} |`,
      ),
      '',
      'Teacher approval is tracked separately from implementation/test status.',
    ].join('\n');
    download('pixelcraft-requirement-checklist.md', text, 'text/markdown');
  };
  const exportCsv = () => {
    const escape = (value: string) => `"${value.replace(/"/g, '""')}"`;
    const text = [
      ['id', 'topic', 'route', 'evidence', 'fixture', 'status', 'note'].join(','),
      ...REQUIREMENT_ROWS.map((row) =>
        [row.id, row.topic, row.route, row.evidence, row.fixture, STATUS_LABELS[row.status], row.note]
          .map(escape)
          .join(','),
      ),
    ].join('\n');
    download('pixelcraft-requirement-checklist.csv', text, 'text/csv');
  };

  return (
    <div className="phase-view" data-testid="checklist-view">
      <header className="phase-head">
        <div>
          <p className="eyebrow">Evaluate · requirements traceability</p>
          <h1>Requirement checklist</h1>
          <p className="phase-summary">
            Status here means implementation and repository evidence, not teacher acceptance. “Owner decision” rows are project decisions (ADR-021), not lecturer approval. Pending,
            partial and untested items stay visible.
          </p>
        </div>
        <div className="phase-actions">
          <button type="button" className="button small" onClick={exportCsv}>
            Export CSV
          </button>
          <button type="button" className="button small" onClick={exportMarkdown}>
            Export Markdown
          </button>
        </div>
      </header>

      <section className="metric-row">
        {STATUS_ORDER.map((status) => (
          <div className={`metric status-metric ${status}`} key={status}>
            <span>{STATUS_LABELS[status]}</span>
            <strong data-testid={`checklist-count-${status}`}>{counts[status]}</strong>
          </div>
        ))}
      </section>

      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Latest assembly condition</h2>
            <p>
              Assembler and verifier at G9, generated JS at G10, worker execution and offline export at
              G11. PCASM remains a virtual ISA pending teacher answer Q1.
            </p>
          </div>
          <label className="field">
            <span className="sr-only">Filter requirement status</span>
            <select value={filter} onChange={(event) => setFilter(event.target.value as typeof filter)}>
              <option value="all">All statuses</option>
              {STATUS_ORDER.map((status) => (
                <option value={status} key={status}>
                  {STATUS_LABELS[status]}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="table-wrap">
          <table id="checklist-table" data-testid="checklist-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Requirement</th>
                <th>Status</th>
                <th>Evidence / fixture</th>
                <th>Decision note</th>
                <th>Open</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>
                    <code>{row.id}</code>
                  </td>
                  <td>
                    <strong>{row.topic}</strong>
                  </td>
                  <td>
                    <span className={`badge requirement-${row.status}`}>{STATUS_LABELS[row.status]}</span>
                  </td>
                  <td>
                    <code>{row.evidence}</code>
                    <div className="muted">{row.fixture}</div>
                  </td>
                  <td className="muted">{row.note}</td>
                  <td>
                    <button type="button" className="button small" onClick={() => onNavigate(row.route)}>
                      Open
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {rows.length === 0 ? <p className="muted">No requirements with this status.</p> : null}
      </section>

      <section className="panel">
        <h2>Still pending teacher input</h2>
        <ul className="checklist-notes">
          <li>Q1: whether PCASM virtual assembly is acceptable, or a native/conventional ISA is required.</li>
          <li>Q2: “LLR” is read as LALR(1) by the recorded instructor ruling (simulated); the engine implements and names LALR(1) and claims no literary equivalence.</li>
          <li>Q3: supplied course materials and any required 30-item requirement list.</li>
        </ul>
        <p className="muted">
          These are not green. They must stay pending until the teacher answers; the app does not infer
          approval from its own test suite.
        </p>
      </section>
    </div>
  );
}

function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
}
