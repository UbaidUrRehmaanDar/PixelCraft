import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { prefersReducedMotion } from './motion.ts';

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
  const cardRef = useRef<HTMLDivElement | null>(null);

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

  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    if (prefersReducedMotion()) return;

    const context = gsap.context(() => {
      const timeline = gsap.timeline({ defaults: { ease: 'power2.out' } });
      timeline
        .from(card, { opacity: 0, y: 14, scale: 0.985, duration: 0.4 })
        .from('.splash-logo .pixel', { opacity: 0, scale: 0.4, stagger: 0.012, duration: 0.28 }, '-=0.22')
        .from('.splash-title', { opacity: 0, y: 6, duration: 0.3 }, '-=0.16')
        .from(
          '.splash-subtitle, .splash-caption',
          { opacity: 0, y: 4, duration: 0.3, stagger: 0.04 },
          '-=0.16',
        )
        .from(
          '.splash-progress, .splash-steps, .splash-actions',
          { opacity: 0, y: 6, duration: 0.3, stagger: 0.05 },
          '-=0.1',
        );
    }, card);

    return () => context.revert();
  }, []);

  const progress = Math.min(step, BOOT_STEPS.length) / BOOT_STEPS.length;

  return (
    <div
      className="splash"
      role="dialog"
      aria-modal="true"
      aria-label="PixelCraft Studio start-up"
      onClick={finish}
    >
      <div className="splash-card" ref={cardRef} onClick={(event) => event.stopPropagation()}>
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
          A domain-specific language compiler for 2D graphics — every stage inspectable.
        </p>

        <div className="splash-progress" aria-hidden="true">
          <span style={{ transform: `scaleX(${progress})` }} />
        </div>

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
        <p className="splash-hint">
          Press any key to enter <kbd aria-hidden="true">esc</kbd>
        </p>
      </div>
    </div>
  );
}
