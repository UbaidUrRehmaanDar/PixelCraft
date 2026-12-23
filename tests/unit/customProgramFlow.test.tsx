import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../ui/App.tsx';

vi.mock('../../ui/editor/CodeEditor.tsx', () => ({
  CodeEditor: ({ value }: { value: string }) => (
    <textarea aria-label="PixelCraft source editor" value={value} readOnly />
  ),
}));

describe('custom program flow', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('restores the written program and feeds its tokens to the grammar pages', () => {
    window.localStorage.setItem('pixelcraft.source', 'print(41 + 1);');
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }));
    fireEvent.click(screen.getByRole('button', { name: /Source & run/ }));

    expect(
      (screen.getByLabelText('PixelCraft source editor') as HTMLTextAreaElement).value,
    ).toBe('print(41 + 1);');

    fireEvent.click(screen.getByRole('button', { name: 'Compile' }));
    fireEvent.click(screen.getByRole('button', { name: 'Syntax' }));
    fireEvent.click(screen.getByRole('button', { name: /FIRST & FOLLOW/ }));

    expect(
      screen.getAllByRole('heading', { name: 'Nullable, FIRST and FOLLOW' }).length,
    ).toBeGreaterThan(0);
    expect(
      (screen.getByLabelText('Grammar test input') as HTMLTextAreaElement).value,
    ).toBe('print ( INT + INT ) ;');
    expect(
      (screen.getByLabelText('Grammar preset') as HTMLSelectElement).value,
    ).toBe('pixelcraft-language');
  });

  it('compiles color variables through assembly', () => {
    window.localStorage.setItem(
      'pixelcraft.source',
      'canvas(800, 600);\nlet c : color = "#22c55e";\non_render { clear(); c = "#F00"; draw_circle(100, 100, 40, c); }\n',
    );
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }));
    fireEvent.click(screen.getByRole('button', { name: /Source & run/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Compile' }));

    expect(screen.getAllByText(/JS: ok/).length).toBeGreaterThan(0);
  });
});
