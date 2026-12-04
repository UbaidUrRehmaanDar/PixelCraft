import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Splash } from '../../ui/shell/Splash.tsx';

describe('splash', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('can be skipped by click without waiting for the timer', () => {
    const onDone = vi.fn();
    render(<Splash onDone={onDone} onDontShowAgain={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }));
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('finishes on its own after the real boot steps', async () => {
    const onDone = vi.fn();
    render(<Splash onDone={onDone} onDontShowAgain={vi.fn()} />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000);
    });
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('records the do-not-show-again choice', () => {
    const onDontShowAgain = vi.fn();
    render(<Splash onDone={vi.fn()} onDontShowAgain={onDontShowAgain} />);
    fireEvent.click(screen.getByLabelText(/Don't show again/));
    expect(onDontShowAgain).toHaveBeenCalledTimes(1);
  });
});
