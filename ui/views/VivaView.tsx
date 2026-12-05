import { useMemo, useState } from 'react';
import type { ViewId } from '../navigation.ts';
import { VIVA_QUESTIONS } from '../../evaluation/viva.ts';

const PHASES = ['all', ...Array.from(new Set(VIVA_QUESTIONS.map((question) => question.phase)))];

export function VivaView({ onNavigate }: { onNavigate: (view: ViewId) => void }) {
  const [query, setQuery] = useState('');
  const [phase, setPhase] = useState('all');
  const [difficulty, setDifficulty] = useState('all');
  const [selectedId, setSelectedId] = useState(VIVA_QUESTIONS[0].id);
  const filtered = useMemo(() => {
    const text = query.trim().toLowerCase();
    return VIVA_QUESTIONS.filter(
      (question) =>
        (phase === 'all' || question.phase === phase) &&
        (difficulty === 'all' || question.difficulty === difficulty) &&
        (text === '' ||
          question.question.toLowerCase().includes(text) ||
          question.answer.toLowerCase().includes(text)),
    );
  }, [difficulty, phase, query]);
  const selected = VIVA_QUESTIONS.find((question) => question.id === selectedId) ?? filtered[0];
  const answered = new Set(VIVA_QUESTIONS.map((question) => question.id)).size;

  return (
    <div className="phase-view" data-testid="viva-view">
      <header className="phase-head">
        <div>
          <p className="eyebrow">Evaluate · viva preparation</p>
          <h1>Viva question bank</h1>
          <p className="phase-summary">
            {answered} unique questions across every phase. Answers were checked against the current
            engines, not generated from a model at runtime.
          </p>
        </div>
        <span className="badge ok">{VIVA_QUESTIONS.length} questions</span>
      </header>

      <section className="metric-row">
        <div className="metric">
          <span>Questions</span>
          <strong>{VIVA_QUESTIONS.length}</strong>
        </div>
        <div className="metric">
          <span>Phases</span>
          <strong>{PHASES.length - 1}</strong>
        </div>
        <div className="metric">
          <span>Matching now</span>
          <strong>{filtered.length}</strong>
        </div>
        <div className="metric">
          <span>Wrong-answer links</span>
          <strong>Every question</strong>
        </div>
      </section>

      <section className="panel">
        <div className="viva-controls">
          <label className="field">
            <span>Search</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="DFA, liveness, RUN001, spill…"
              aria-label="Search viva questions"
            />
          </label>
          <label className="field">
            <span>Phase</span>
            <select value={phase} onChange={(event) => setPhase(event.target.value)}>
              {PHASES.map((value) => (
                <option value={value} key={value}>
                  {value === 'all' ? 'All phases' : value}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Difficulty</span>
            <select value={difficulty} onChange={(event) => setDifficulty(event.target.value)}>
              <option value="all">All</option>
              <option value="basic">Basic</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </label>
        </div>

        <div className="viva-layout">
          <ol className="viva-list" aria-label="Viva questions">
            {filtered.map((question) => (
              <li key={question.id}>
                <button
                  type="button"
                  className={question.id === selected?.id ? 'viva-row active' : 'viva-row'}
                  onClick={() => setSelectedId(question.id)}
                >
                  <span className="viva-id">{question.id}</span>
                  <span>{question.question}</span>
                  <small>
                    {question.phase} · {question.difficulty}
                  </small>
                </button>
              </li>
            ))}
          </ol>

          <article className="viva-answer" aria-live="polite">
            {selected ? (
              <>
                <p className="eyebrow">
                  {selected.id} · {selected.phase} · {selected.difficulty}
                </p>
                <h2>{selected.question}</h2>
                <p>{selected.answer}</p>
                <p className="viva-followup">
                  <strong>Follow-up:</strong> {selected.followUp}
                </p>
                <button type="button" className="button primary" onClick={() => onNavigate(selected.route)}>
                  Show in app
                </button>
              </>
            ) : (
              <p className="muted">No question matches the current filters.</p>
            )}
          </article>
        </div>
      </section>
    </div>
  );
}
