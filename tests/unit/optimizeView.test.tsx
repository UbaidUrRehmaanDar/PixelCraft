import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { lex } from '../../core/lexer/lexer.ts';
import { parse } from '../../core/parsers/recursiveDescent.ts';
import { analyze } from '../../core/semantic/analyzer.ts';
import { generateTac } from '../../core/icg/generate.ts';
import { optimize, resolveEnabled } from '../../core/optimize/index.ts';
import { OptimizeView } from '../../ui/views/OptimizeView.tsx';

function resultFor(source: string) {
  const parsed = parse(lex(source), source);
  const semantic = analyze(parsed.ast);
  const generation = generateTac(semantic);
  return optimize(generation.program);
}

function renderView(mode: Parameters<typeof OptimizeView>[0]['mode'], source: string) {
  const result = resultFor(source);
  return render(
    <OptimizeView
      mode={mode}
      result={result}
      enabled={resolveEnabled(undefined)}
      onToggle={vi.fn()}
      onSetEnabled={vi.fn()}
      onReset={vi.fn()}
    />,
  );
}

describe('optimization views', () => {
  it('shows fold records and real equivalence evidence', () => {
    renderView('constant-folding', 'let x:int=10+5*2; print(x);');
    expect(screen.getByRole('heading', { name: 'Constant folding' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Fold records' })).toBeVisible();
    expect(document.body.textContent).toContain('const 20');
    expect(screen.getByText(/TAC interpreter:/)).toBeVisible();
  });

  it('runs the pass checklist callbacks', () => {
    const onToggle = vi.fn();
    const onReset = vi.fn();
    const result = resultFor('let x:int=1; print(x);');
    render(
      <OptimizeView
        mode="opt-stats"
        result={result}
        enabled={resolveEnabled(undefined)}
        onToggle={onToggle}
        onSetEnabled={vi.fn()}
        onReset={onReset}
      />,
    );
    fireEvent.click(screen.getByRole('checkbox', { name: 'cse' }));
    expect(onToggle).toHaveBeenCalledWith('cse');
    fireEvent.click(screen.getByRole('button', { name: 'Reset defaults' }));
    expect(onReset).toHaveBeenCalled();
  });

  it('renders the DAG panel with a real node table', () => {
    renderView('dag', 'let x:int=3; let y:int=(x*2)+(x*2); print(y);');
    expect(screen.getByRole('heading', { name: 'Block DAG' })).toBeVisible();
    expect(screen.getByRole('columnheader', { name: 'DAG node' })).toBeVisible();
    expect(document.body.textContent).toContain('shared');
  });

  it('shows loop eligibility and can execute the unroll lab', () => {
    renderView('loop-labs', 'let i:int=0; while(i<4){ print(i); i+=1; }');
    expect(screen.getByRole('heading', { name: 'Detected natural loops' })).toBeVisible();
    expect(screen.getByText(/Preheader:/)).toBeVisible();
    fireEvent.change(screen.getByLabelText('Lab'), { target: { value: 'unroll' } });
    expect(screen.getByText(/change\(s\)/)).toBeVisible();
    expect(screen.getByText(/Lab equivalence:/)).toBeVisible();
  });

  it('shows target idiom classification without claiming an assembly rewrite', () => {
    renderView('machine-idioms', 'let x:int=1; while(x<3){ x=x*2; } print(x);');
    expect(screen.getByRole('heading', { name: 'Target idiom candidates' })).toBeVisible();
    expect(document.body.textContent).toContain('strength reduction to shift');
    expect(screen.getByText(/does not perform a target rewrite/)).toBeVisible();
  });

  it('shows all safe passes with before/after counts', () => {
    renderView('opt-stats', 'let x:int=10+5*2; print(x);');
    expect(screen.getByRole('heading', { name: 'Pass order and counts' })).toBeVisible();
    expect(screen.getAllByText('constant-folding').length).toBeGreaterThan(0);
    expect(screen.getByRole('heading', { name: 'Equivalence evidence' })).toBeVisible();
  });
});
