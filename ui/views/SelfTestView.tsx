import { useState } from 'react';
import type { ViewId } from '../navigation.ts';
import { SELF_TEST_QUESTIONS } from '../../evaluation/selfTest.ts';

export function SelfTestView({ onNavigate }: { onNavigate: (view: ViewId) => void }) {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [checked, setChecked] = useState(false);
  const score = SELF_TEST_QUESTIONS.filter((question) => answers[question.id] === question.correct).length;
  const wrong = SELF_TEST_QUESTIONS.filter(
    (question) => answers[question.id] !== undefined && answers[question.id] !== question.correct,
  );
  const unanswered = SELF_TEST_QUESTIONS.filter((question) => answers[question.id] === undefined).length;

  return (
    <div className="phase-view" data-testid="self-test-view">
      <header className="phase-head">
        <div>
          <p className="eyebrow">Evaluate · self-test</p>
          <h1>Self-test</h1>
          <p className="phase-summary">
            Twelve deterministic questions. Answers stay hidden until Check answers; wrong answers
            explain the rule and link to the exact phase page.
          </p>
        </div>
        <div className="phase-actions">
          <button
            type="button"
            className="button small"
            onClick={() => {
              setAnswers({});
              setChecked(false);
            }}
          >
            Reset
          </button>
          <button type="button" className="button primary" onClick={() => setChecked(true)}>
            Check answers
          </button>
        </div>
      </header>

      {checked ? (
        <section className="panel test-result" data-testid="self-test-result">
          <h2>
            Score {score} / {SELF_TEST_QUESTIONS.length}
          </h2>
          <p className={wrong.length === 0 && unanswered === 0 ? 'ok-text' : 'muted'}>
            {unanswered > 0
              ? `${unanswered} question(s) still unanswered.${wrong.length > 0 ? ` ${wrong.length} answered incorrectly.` : ''}`
              : wrong.length === 0
                ? 'All answers correct. Open the checklist for the remaining teacher-pending items.'
                : `${wrong.length} answer(s) to review. Each rationale below links to the relevant phase.`}
          </p>
        </section>
      ) : null}

      <ol className="self-test-list">
        {SELF_TEST_QUESTIONS.map((question, index) => {
          const chosen = answers[question.id];
          const isWrong = checked && chosen !== undefined && chosen !== question.correct;
          return (
            <li className={isWrong ? 'self-test-question wrong' : 'self-test-question'} key={question.id}>
              <section className="panel">
                <p className="eyebrow">
                  {index + 1} · {question.topic} · {question.id}
                </p>
                <h2>{question.question}</h2>
                <fieldset className="self-test-options">
                  <legend className="sr-only">Choose one answer</legend>
                  {question.options.map((option, optionIndex) => (
                    <label
                      className={
                        checked && optionIndex === question.correct
                          ? 'self-test-option correct'
                          : checked && optionIndex === chosen
                            ? 'self-test-option incorrect'
                            : 'self-test-option'
                      }
                      key={option}
                    >
                      <input
                        type="radio"
                        name={question.id}
                        checked={chosen === optionIndex}
                        onChange={() => setAnswers((current) => ({ ...current, [question.id]: optionIndex }))}
                      />
                      <span>{option}</span>
                    </label>
                  ))}
                </fieldset>
                {checked ? (
                  <div className="self-test-rationale">
                    <p>
                      <strong>
                        {chosen === undefined ? 'No answer selected.' : chosen === question.correct ? 'Correct.' : 'Not quite.'}
                      </strong>{' '}
                      {question.rationale}
                    </p>
                    <button type="button" className="button small" onClick={() => onNavigate(question.route)}>
                      Review this phase
                    </button>
                  </div>
                ) : null}
              </section>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
