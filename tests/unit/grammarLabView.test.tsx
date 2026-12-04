import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { GrammarLabView } from '../../ui/views/GrammarLabView.tsx';

function selectPreset(label: string) {
  const preset = screen.getByLabelText('Grammar preset') as HTMLSelectElement;
  const option = [...preset.options].find((candidate) => candidate.text === label);
  if (!option) throw new Error(`Missing preset ${label}`);
  fireEvent.change(preset, { target: { value: option.value } });
}

describe('grammar lab', () => {
  it('computes FIRST/FOLLOW and a real LL(1) table from the text', () => {
    render(<GrammarLabView onBack={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Analyze grammar' }));

    expect(screen.getByRole('heading', { name: 'Nullable, FIRST and FOLLOW' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'LL(1) table' })).toBeVisible();
    expect(screen.getByText(/Conflict-free table/)).toBeVisible();
    expect(screen.getByText(/accepted/)).toBeVisible();
    expect(document.querySelectorAll('.table-wrap table').length).toBeGreaterThanOrEqual(2);
  });

  it('shows LALR(1) merge conflicts and the merged state count', () => {
    render(<GrammarLabView onBack={vi.fn()} />);
    selectPreset('CLR(1) but not LALR(1)');
    fireEvent.change(screen.getByLabelText('Analysis'), { target: { value: 'lalr' } });
    fireEvent.click(screen.getByRole('button', { name: 'Analyze grammar' }));

    expect(screen.getByRole('heading', { name: 'LALR(1)' })).toBeVisible();
    expect(screen.getByText(/Canonical LR\(1\) had/)).toBeVisible();
    expect(screen.getAllByText(/reduce\/reduce/).length).toBeGreaterThan(0);
  });

  it('runs the operator-precedence parser and reports acceptance', () => {
    render(<GrammarLabView onBack={vi.fn()} />);
    selectPreset('Operator grammar');
    fireEvent.change(screen.getByLabelText('Analysis'), { target: { value: 'operator' } });
    fireEvent.change(screen.getByLabelText('Grammar test input'), {
      target: { value: 'id + id * id' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Analyze grammar' }));

    expect(screen.getByRole('heading', { name: 'Operator precedence' })).toBeVisible();
    expect(screen.getByText(/relation cells/)).toBeVisible();
    expect(screen.getByText('accepted')).toBeVisible();
  });

  it('applies left factoring and shows the transformed grammar', () => {
    render(<GrammarLabView onBack={vi.fn()} />);
    selectPreset('Left factoring');
    fireEvent.click(screen.getByRole('button', { name: 'Left factor' }));

    expect(screen.getByRole('heading', { name: /Transformation: left factoring/ })).toBeVisible();
    expect(document.body.textContent).toContain("S' -> 'b' | 'c'");
  });

  it('reports a bounded ambiguity witness without claiming a proof', () => {
    render(<GrammarLabView onBack={vi.fn()} />);
    selectPreset('Ambiguous expression');
    fireEvent.change(screen.getByLabelText('Analysis'), { target: { value: 'ambiguity' } });
    fireEvent.click(screen.getByRole('button', { name: 'Analyze grammar' }));

    expect(screen.getByRole('heading', { name: 'Bounded ambiguity witness' })).toBeVisible();
    expect(screen.getByText(/not proof of unambiguity/)).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Derivation 1' })).toBeVisible();
  });
});
