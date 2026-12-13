import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { App } from '../../ui/App.tsx';

vi.mock('../../ui/editor/CodeEditor.tsx', () => ({
  CodeEditor: ({ value }: { value: string }) => (
    <textarea aria-label="PixelCraft source editor" value={value} readOnly />
  ),
}));

describe('app shell', () => {
  it('skips the splash, shows the home screen, and navigates to all 37 words', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }));
    expect(screen.getByRole('heading', { name: 'PixelCraft Compiler Studio' })).toBeInTheDocument();
    expect(screen.getAllByText(/v0\.1\.0/).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: 'Reference' }));
    fireEvent.click(screen.getByRole('button', { name: /Reserved words/ }));
    expect(screen.getAllByTestId('keyword-card')).toHaveLength(37);
  });

  it('loads a demo into the editor and marks it loaded', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }));
    fireEvent.click(screen.getByRole('button', { name: /Source & run/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Demo' }));
    expect(
      (screen.getByLabelText('PixelCraft source editor') as HTMLTextAreaElement).value,
    ).toContain('draw_rect');
    expect(screen.getAllByText(/Loaded animation.pxl/).length).toBeGreaterThan(0);
  });

  it('runs lexer, parser, semantic analysis and TAC/CFG without claiming a target', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }));
    fireEvent.click(screen.getByRole('button', { name: /Source & run/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Compile' }));
    expect(screen.getAllByText(/Syntax OK:/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Semantic OK:/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/TAC OK:/).length).toBeGreaterThan(0);
    expect(screen.getByText(/scanned/)).toBeInTheDocument();
    expect(screen.getAllByText(/Semantic: ok/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/ICG: ok/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Optimize: ok/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Target: ok/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Assembly: ok/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/JS: ok/).length).toBeGreaterThan(0);
    expect(screen.queryByText(/Compiled successfully/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Assembly OK/)).not.toBeInTheDocument();
  });
});
