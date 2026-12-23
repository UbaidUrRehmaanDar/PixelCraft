import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from '../../ui/App.tsx';

describe('theme toggle', () => {
  afterEach(() => {
    delete document.documentElement.dataset.theme;
  });

  it('switches to dark, persists the preference, and returns to light', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }));
    const toggle = screen.getByTestId('topbar-theme');
    expect(document.documentElement.dataset.theme).toBe('light');
    fireEvent.click(toggle);
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(window.localStorage.getItem('pixelcraft.theme')).toBe('dark');
    fireEvent.click(screen.getByTestId('topbar-theme'));
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(window.localStorage.getItem('pixelcraft.theme')).toBe('light');
  });
});
