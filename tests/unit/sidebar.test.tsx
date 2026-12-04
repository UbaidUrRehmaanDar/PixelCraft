import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Sidebar } from '../../ui/shell/Sidebar.tsx';

describe('sidebar navigation', () => {
  it('shows groups and opens a drop-down', () => {
    const onSelect = vi.fn();
    render(<Sidebar activeView="home" onSelect={onSelect} />);
    const lexical = screen.getByRole('button', { name: /Lexical/ });
    expect(lexical).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(lexical);
    expect(lexical).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(screen.getByRole('button', { name: /Token table/ }));
    expect(onSelect).toHaveBeenCalledWith('tokens');
  });

  it('marks the current view with aria-current', () => {
    render(<Sidebar activeView="symbol-table" onSelect={vi.fn()} />);
    expect(screen.getByRole('button', { name: /Symbol table/ })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('never shows a green status for an unrun phase', () => {
    render(<Sidebar activeView="home" onSelect={vi.fn()} />);
    const dots = document.querySelectorAll('.status-dot.not-run');
    expect(dots.length).toBeGreaterThan(0);
    expect(document.querySelectorAll('.status-dot.ok')).toHaveLength(0);
  });
});
