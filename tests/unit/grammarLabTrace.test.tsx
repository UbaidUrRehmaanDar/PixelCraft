import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { GrammarLabView } from '../../ui/views/GrammarLabView.tsx';

describe('grammar lab trace highlighting', () => {
  it('steps through the LL(1) driver and highlights the consulted cell', () => {
    render(
      <GrammarLabView
        onBack={() => {}}
        initialAnalysis="ll1"
        initialPreset="ll-expression"
        initialInput="id + id * id"
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Analyze grammar' }));
    expect(screen.getByRole('heading', { name: 'LL(1) driver' })).toBeInTheDocument();
    expect(document.querySelectorAll('.cell-active').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: 'Next step' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next step' }));
    expect(screen.getByText(/Step 3 of/)).toBeInTheDocument();
    expect(document.querySelectorAll('tr.selected-row').length).toBeGreaterThan(0);
    const inspect = screen.getByRole('button', { name: 'Inspect LL(1) step 1' });
    fireEvent.click(inspect);
    expect(screen.getByText(/Step 1 of/)).toBeInTheDocument();
  });

  it('steps through the LR driver with automaton and table highlighting', () => {
    render(
      <GrammarLabView
        onBack={() => {}}
        initialAnalysis="slr"
        initialPreset="ll-expression"
        initialInput="id + id * id"
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Analyze grammar' }));
    expect(screen.getByRole('heading', { name: 'LR driver' })).toBeInTheDocument();
    expect(document.querySelectorAll('.cell-active').length).toBeGreaterThan(0);
    expect(screen.getByText(/accepted/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Next step' }));
    expect(screen.getByText(/Step 2 of/)).toBeInTheDocument();
    expect(document.querySelectorAll('tr.selected-row').length).toBeGreaterThan(0);
  });
});
