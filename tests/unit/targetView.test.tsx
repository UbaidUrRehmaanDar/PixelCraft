import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { lex } from '../../core/lexer/lexer.ts';
import { parse } from '../../core/parsers/recursiveDescent.ts';
import { analyze } from '../../core/semantic/analyzer.ts';
import { generateTac } from '../../core/icg/generate.ts';
import { optimize } from '../../core/optimize/index.ts';
import { analyzeTarget } from '../../core/target/analyze.ts';
import { TargetView, type TargetMode } from '../../ui/views/TargetView.tsx';

function targetFor(source: string) {
  const parsed = parse(lex(source), source);
  const semantic = analyze(parsed.ast);
  const generation = generateTac(semantic);
  return analyzeTarget(optimize(generation.program).optimized);
}

function renderView(mode: TargetMode, source: string) {
  const result = targetFor(source);
  render(
    <TargetView
      mode={mode}
      result={result}
      allocatableCount={4}
      onAllocatableChange={vi.fn()}
    />,
  );
  return result;
}

describe('target views', () => {
  it('says no target analysis exists before optimization', () => {
    render(
      <TargetView mode="liveness" result={null} allocatableCount={4} onAllocatableChange={vi.fn()} />,
    );
    expect(screen.getByRole('heading', { name: 'No target analysis yet' })).toBeVisible();
    expect(screen.getByText(/never invented/)).toBeVisible();
  });

  it('shows USE, DEF, IN, OUT and instruction live sets', () => {
    renderView('liveness', 'let i:int=0; while(i<4){ print(i); i+=1; }');
    expect(screen.getByRole('heading', { name: 'Fixed-point result' })).toBeVisible();
    expect(screen.getAllByRole('columnheader', { name: 'USE' }).length).toBeGreaterThan(0);
    expect(screen.getByRole('columnheader', { name: 'Live before' })).toBeVisible();
    expect(screen.getAllByText(/Fixed point reached/).length).toBeGreaterThan(0);
  });

  it('draws the interference graph and lists spill markers', () => {
    renderView('interference', 'canvas(800,600); draw_rect(0,0,100,50,"#3b82f6");');
    expect(screen.getAllByRole('heading', { name: 'Interference graph' }).length).toBeGreaterThan(0);
    expect(screen.getByRole('columnheader', { name: 'Degree' })).toBeVisible();
    expect(screen.getByRole('columnheader', { name: 'Location' })).toBeVisible();
    expect(screen.getAllByText(/S0/).length).toBeGreaterThan(0);
  });

  it('shows greedy colouring, spills and register budget controls', () => {
    const onAllocatableChange = vi.fn();
    const result = targetFor('canvas(800,600); draw_rect(0,0,100,50,"#3b82f6");');
    render(
      <TargetView
        mode="regalloc"
        result={result}
        allocatableCount={4}
        onAllocatableChange={onAllocatableChange}
      />,
    );
    expect(screen.getByRole('heading', { name: 'Greedy colouring order' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Spills' })).toBeVisible();
    expect(screen.getAllByText(/LDS\/STS/).length).toBeGreaterThan(0);
    fireEvent.change(screen.getByLabelText('Allocatable registers'), { target: { value: '1' } });
    expect(onAllocatableChange).toHaveBeenCalledWith(1);
  });

  it('shows parameter, local and spill slots as indices', () => {
    renderView(
      'frame-layout',
      'fn f(a:int,b:int):int { draw_rect(a,b,1,1,"#3b82f6"); return a+b; } print(f(1,2));',
    );
    expect(screen.getByRole('heading', { name: /Activation frame/ })).toBeVisible();
    expect(screen.getByRole('columnheader', { name: 'Stable ID' })).toBeVisible();
    expect(screen.getByText(/no byte offsets are claimed/)).toBeVisible();
  });
});
