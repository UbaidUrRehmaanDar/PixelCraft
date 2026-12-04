import { findNavItem, getPhasePlan } from '../navigation.ts';
import type { ViewId } from '../navigation.ts';

export interface PhaseViewProps {
  view: ViewId;
  onBack: () => void;
}

export function PhaseView({ view, onBack }: PhaseViewProps) {
  const found = findNavItem(view);
  const plan = getPhasePlan(view);
  const label = found?.item.label ?? view;
  const group = found?.group.label ?? 'Studio';

  return (
    <div className="phase-view">
      <div className="phase-head">
        <div>
          <p className="eyebrow">{group}</p>
          <h1>{label}</h1>
        </div>
        <button type="button" className="button small" onClick={onBack}>
          Back to overview
        </button>
      </div>

      <section className="panel how-card">
        <h2>How it works</h2>
        {plan ? (
          <>
            <p>
              <strong>Planned gate:</strong> {plan.gate}
              {plan.phase ? ` · Phase ${plan.phase}` : ''}
            </p>
            <ol>
              {plan.how.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <p className="honest-note">
              This panel is wired to the real route but the algorithm is not implemented yet.
              Availability begins at {plan.notBefore}. No tables, counts or traces are fabricated.
            </p>
          </>
        ) : (
          <>
            <p>
              This evaluation surface is planned for the final gates. It will be populated from
              real compilation evidence and test runs, never from static sample answers.
            </p>
            <p className="honest-note">
              Current build: P1 foundation. This page intentionally has no fake data.
            </p>
          </>
        )}
      </section>

      <section className="panel">
        <h2>Status</h2>
        <dl className="status-grid">
          <div>
            <dt>Route</dt>
            <dd>
              <code>{view}</code>
            </dd>
          </div>
          <div>
            <dt>Algorithm</dt>
            <dd>
              <span className="badge warning">not implemented</span>
            </dd>
          </div>
          <div>
            <dt>Test evidence</dt>
            <dd>
              <span className="badge warning">not run</span>
            </dd>
          </div>
          <div>
            <dt>Teacher approval</dt>
            <dd>
              <span className="badge warning">pending where applicable</span>
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
