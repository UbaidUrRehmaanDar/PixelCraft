import { findNavItem, getPhasePlan } from '../navigation.ts';
import type { ViewId } from '../navigation.ts';

export interface PhaseViewProps {
  view: ViewId;
  onBack: () => void;
}

/**
 * Honest placeholder for a destination whose algorithm is not implemented.
 * It states the planned gate and the real availability, and fabricates nothing.
 */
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

      <section className="panel">
        <h2>Not implemented yet</h2>
        <p>
          This route is real, but its algorithm has not been implemented. Nothing on this page is
          fabricated: when a result is available it comes from the compiler run above.
        </p>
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
            <p className="honest-note">Availability begins at {plan.notBefore}.</p>
          </>
        ) : (
          <p className="honest-note">
            This evaluation surface is planned for the final gates and will be populated from real
            compilation evidence, never from static sample answers.
          </p>
        )}
      </section>
    </div>
  );
}
