import { useEffect, useMemo, useRef, useState } from 'react';

const LOGO_PIXELS = new Set([0, 1, 2, 4, 6, 8, 9, 10, 12]);

const BOOT_STEPS = [
  'Loading keyword registry (37 words)',
  'Preparing editor and navigation',
  'Studio ready',
];

export interface SplashProps {
  onDone: () => void;
  onDontShowAgain: () => void;
}

export function Splash({ onDone, onDontShowAgain }: SplashProps) {
  const [step, setStep] = useState(0);
  const doneRef = useRef(false);

  const finish = useMemo(
    () => () => {
      if (doneRef.current) return;
      doneRef.current = true;
      onDone();
    },
    [onDone],
  );

  useEffect(() => {
    const interval = window.setInterval(() => {
      setStep((current) => Math.min(current + 1, BOOT_STEPS.length));
    }, 350);
    const autoFinish = window.setTimeout(finish, 1600);
    return () => {
      window.clearInterval(interval);
      window.clearTimeout(autoFinish);
    };
  }, [finish]);

  useEffect(() => {
    const onKey = () => finish();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [finish]);

  return (
    <div
      className="splash"
      role="dialog"
      aria-modal="true"
      aria-label="PixelCraft Studio start-up"
      onClick={finish}
    >
      <div className="splash-card">
        <div className="splash-logo" aria-hidden="true">
          {Array.from({ length: 16 }, (_, index) => (
            <span
              key={index}
              className={[
                'pixel',
                LOGO_PIXELS.has(index) ? 'pixel-blue' : '',
                index === 3 ? 'pixel-orange' : '',
              ]
                .filter(Boolean)
                .join(' ')}
            />
          ))}
        </div>
        <h1 className="splash-title">PixelCraft</h1>
        <p className="splash-subtitle">Compiler Studio</p>
        <p className="splash-caption">
          A domain-specific language compiler for 2D graphics
        </p>
        <ol className="splash-steps">
          {BOOT_STEPS.map((label, index) => (
            <li
              key={label}
              className={index < step ? 'step done' : index === step ? 'step active' : 'step'}
            >
              <span className="step-dot" aria-hidden="true" />
              {label}
            </li>
          ))}
        </ol>
        <div className="splash-actions">
          <button type="button" className="button primary" onClick={finish}>
            Skip
          </button>
          <label className="check">
            <input type="checkbox" onChange={onDontShowAgain} />
            Don&apos;t show again
          </label>
        </div>
        <p className="splash-hint">Press any key to skip</p>
      </div>
    </div>
  );
}
