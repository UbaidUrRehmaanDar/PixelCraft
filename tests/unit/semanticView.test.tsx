import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { lex } from '../../core/lexer/lexer.ts';
import { parse } from '../../core/parsers/recursiveDescent.ts';
import { analyze, type SemanticResult } from '../../core/semantic/index.ts';
import { SemanticView } from '../../ui/views/SemanticView.tsx';
import { DEMO_SOURCE } from '../../ui/editor/samples.ts';

function analyzeSource(source: string): SemanticResult {
  const lexed = lex(source);
  const parsed = parse(lexed, source);
  return analyze(parsed.ast);
}

describe('semantic views', () => {
  it('says semantic analysis has not run instead of inventing data', () => {
    render(<SemanticView mode="symbol-table" result={null} onBack={vi.fn()} />);
    expect(screen.getByRole('heading', { name: 'Semantic analysis has not run' })).toBeVisible();
    expect(screen.getByText(/no typed AST, symbols or activation frames are invented/i)).toBeVisible();
  });

  it('renders the annotated tree with real type and symbol badges', () => {
    const result = analyzeSource(DEMO_SOURCE);
    render(<SemanticView mode="annotated-tree" result={result} onBack={vi.fn()} />);
    expect(screen.getByRole('heading', { name: 'Annotated AST' })).toBeVisible();
    expect(screen.getByText(/annotations over/)).toBeVisible();
    expect(document.querySelectorAll('.type-pill').length).toBeGreaterThan(0);
    expect(document.querySelectorAll('.ast-tree .tree-select').length).toBeGreaterThan(0);
  });

  it('shows scope history and resolved symbol entries', () => {
    const result = analyzeSource(DEMO_SOURCE);
    render(<SemanticView mode="symbol-table" result={result} onBack={vi.fn()} />);
    expect(screen.getByRole('heading', { name: 'Scope tree' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Symbol entries' })).toBeVisible();
    expect(screen.getAllByText('x').length).toBeGreaterThan(0);
    expect(screen.getAllByText('speed').length).toBeGreaterThan(0);
    expect(screen.getByText(/Scope tree/)).toBeVisible();
    expect(screen.getByText(/Lookup and declaration trace/)).toBeVisible();
  });

  it('computes the operator matrix and shows completion facts', () => {
    const result = analyzeSource(
      'fn f(x:int):int { if (x > 0) { return 1; } return 2; } print(f(1));',
    );
    render(<SemanticView mode="type-trace" result={result} onBack={vi.fn()} />);
    expect(screen.getByRole('heading', { name: 'Computed operator matrix' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Checked completion facts' })).toBeVisible();
    expect(document.body.textContent).toContain('return');
    fireEvent.change(screen.getByLabelText('Binary operator'), { target: { value: '/' } });
    expect(document.body.textContent).toContain('float');
  });

  it('renders conceptual activation frames without native offsets', () => {
    const result = analyzeSource('fn f(a:int):int { let b:int=a+1; return b; } print(f(2));');
    render(<SemanticView mode="activation" result={result} onBack={vi.fn()} />);
    expect(screen.getByRole('heading', { name: 'Conceptual activation frames' })).toBeVisible();
    expect(screen.getByText(/Slots are logical symbol IDs, not byte addresses/)).toBeVisible();
    expect(screen.getByText('a')).toBeVisible();
    expect(screen.getByText('b')).toBeVisible();
  });

  it('lists semantic errors and warnings with stable codes', () => {
    const result = analyzeSource('let c:color="#ff00"; fn f():int { } frame=3;');
    render(
      <SemanticView
        mode="semantic-errors"
        result={result}
        onBack={vi.fn()}
        onNavigate={vi.fn()}
      />,
    );
    expect(screen.getByRole('heading', { name: 'Semantic and type diagnostics' })).toBeVisible();
    expect(screen.getAllByText('TYP005').length).toBeGreaterThan(0);
    expect(screen.getAllByText('CTL001').length).toBeGreaterThan(0);
    expect(screen.getAllByText('SEM009').length).toBeGreaterThan(0);
  });

  it('runs the binary-to-decimal SDD lab from real input', () => {
    const result = analyzeSource('print(1);');
    render(<SemanticView mode="sdd" result={result} onBack={vi.fn()} />);
    expect(screen.getByRole('heading', { name: 'Binary-to-decimal SDD lab' })).toBeVisible();
    expect(screen.getAllByText('11').length).toBeGreaterThan(0);
    fireEvent.change(screen.getByDisplayValue('1011'), { target: { value: '102' } });
    expect(screen.getByText(/Only the characters 0 and 1/)).toBeVisible();
  });
});
