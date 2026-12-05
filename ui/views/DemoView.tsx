import { useState } from 'react';
import type { ViewId } from '../navigation.ts';
import { DEMO_STEPS } from '../../evaluation/demo.ts';

export function DemoView({ onNavigate }: { onNavigate: (view: ViewId) => void }) {
  const [index, setIndex] = useState(0);
  const step = DEMO_STEPS[index];
  const progress = ((index + 1) / DEMO_STEPS.length) * 100;

  return (
    <div className="phase-view" data-testid="demo-view">
      <header className="phase-head">
        <div>
          <p className="eyebrow">Evaluate · guided demonstration</p>
          <h1>Demo walkthrough</h1>
          <p className="phase-summary">
            Twelve ordered steps from source to runtime. Navigation never overwrites the editor; load a
            named example yourself if needed.
          </p>
        </div>
        <span className="badge ok">
          Step {index + 1} / {DEMO_STEPS.length}
        </span>
      </header>

      <div className="demo-progress" aria-hidden="true">
        <span style={{ width: `${progress}%` }} />
      </div>

      <section className="panel demo-step" data-testid="demo-step">
        <p className="eyebrow">
          {step.id} · {step.title}
        </p>
        <h2>{step.title}</h2>
        <p>{step.action}</p>
        <div className="demo-grid">
          <div>
            <span className="eyebrow">Expected evidence</span>
            <p>{step.expected}</p>
          </div>
          <div>
            <span className="eyebrow">Speaking cue</span>
            <p>{step.cue}</p>
          </div>
        </div>
        <div className="phase-actions">
          <button
            type="button"
            className="button"
            disabled={index === 0}
            onClick={() => setIndex((current) => Math.max(0, current - 1))}
          >
            Previous
          </button>
          <button type="button" className="button primary" onClick={() => onNavigate(step.route)} data-testid="demo-open">
            Open {step.route}
          </button>
          <button
            type="button"
            className="button"
            disabled={index === DEMO_STEPS.length - 1}
            onClick={() => setIndex((current) => Math.min(DEMO_STEPS.length - 1, current + 1))}
          >
            Next
          </button>
        </div>
      </section>

      <ol className="demo-list">
        {DEMO_STEPS.map((entry, entryIndex) => (
          <li key={entry.id}>
            <button
              type="button"
              className={entryIndex === index ? 'demo-list-row active' : 'demo-list-row'}
              onClick={() => setIndex(entryIndex)}
            >
              <span>{entry.id}</span>
              <strong>{entry.title}</strong>
              <small>{entry.route}</small>
            </button>
          </li>
        ))}
      </ol>

      <section className="panel">
        <h2>Using this during a viva</h2>
        <ul className="checklist-notes">
          <li>The current editor may be unsaved; this page will not replace it.</li>
          <li>If an artifact is missing, compile once before opening a phase page.</li>
          <li>End with the checklist: pending teacher decisions are deliberately not green.</li>
        </ul>
      </section>
    </div>
  );
}
