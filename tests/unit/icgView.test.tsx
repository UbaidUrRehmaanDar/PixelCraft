import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { lex } from '../../core/lexer/lexer.ts';
import { parse } from '../../core/parsers/recursiveDescent.ts';
import { analyze } from '../../core/semantic/analyzer.ts';
import { generateTac } from '../../core/icg/generate.ts';
import { buildCfg } from '../../core/icg/cfg.ts';
import type { IcgArtifacts } from '../../ui/views/IcgView.tsx';
import { IcgView } from '../../ui/views/IcgView.tsx';

function artifacts(source: string): IcgArtifacts {
  const parsed = parse(lex(source), source);
  const semantic = analyze(parsed.ast);
  const generation = generateTac(semantic);
  return { generation, cfg: buildCfg(generation.program) };
}

describe('ICG views', () => {
  it('says no intermediate code exists before compilation', () => {
    render(<IcgView mode="tac" artifacts={null} onBack={vi.fn()} />);
    expect(screen.getByRole('heading', { name: 'No intermediate code yet' })).toBeVisible();
    expect(screen.getByText(/No TAC, quadruples or CFG are invented/)).toBeVisible();
  });

  it('renders real TAC instructions and effects', () => {
    const data = artifacts('let x:int=10+5*2; print(x);');
    render(<IcgView mode="tac" artifacts={data} onBack={vi.fn()} />);
    expect(screen.getByRole('heading', { name: 'TAC listing' })).toBeVisible();
    expect(document.body.textContent).toContain('t4 = t2 * t3');
    expect(document.body.textContent).toContain('host print');
    expect(screen.getAllByText('STORE_SLOT').length).toBeGreaterThan(0);
  });

  it('shows quadruples, triples and indirect pointers', () => {
    const data = artifacts('let x:int=10+5*2; print(x);');
    const { rerender } = render(<IcgView mode="quadruples" artifacts={data} onBack={vi.fn()} />);
    expect(screen.getAllByRole('heading', { name: 'Quadruples' }).length).toBeGreaterThan(0);
    expect(screen.getByRole('columnheader', { name: 'arg1' })).toBeVisible();
    rerender(<IcgView mode="triples" artifacts={data} onBack={vi.fn()} />);
    expect(screen.getAllByRole('heading', { name: 'Triples' }).length).toBeGreaterThan(0);
    rerender(<IcgView mode="indirect-triples" artifacts={data} onBack={vi.fn()} />);
    expect(screen.getAllByRole('heading', { name: 'Indirect triples' }).length).toBeGreaterThan(0);
    expect(screen.getByText(/pointer order is the identity order/)).toBeVisible();
  });

  it('shows the real patch log and basic blocks', () => {
    const data = artifacts('let x:int=0; if(x<1){x=1;} while(x<3){x+=1;}');
    const { rerender } = render(<IcgView mode="backpatching" artifacts={data} onBack={vi.fn()} />);
    expect(screen.getByRole('heading', { name: 'Actual patch log' })).toBeVisible();
    expect(screen.getAllByText('patch').length).toBeGreaterThan(0);
    rerender(<IcgView mode="basic-blocks" artifacts={data} onBack={vi.fn()} />);
    expect(screen.getAllByRole('heading', { name: 'Basic blocks' }).length).toBeGreaterThan(0);
    expect(screen.getByRole('columnheader', { name: 'Leader reason' })).toBeVisible();
    expect(screen.getAllByText('function entry').length).toBeGreaterThan(0);
  });

  it('renders the CFG and its exception/normal edge table', () => {
    const data = artifacts('try { throw "x"; } catch(e){ print(e); }');
    render(<IcgView mode="cfg" artifacts={data} onBack={vi.fn()} />);
    expect(screen.getByRole('heading', { name: /control-flow graph/ })).toBeVisible();
    expect(screen.getByRole('columnheader', { name: 'Kind' })).toBeVisible();
    expect(screen.getAllByText('exception').length).toBeGreaterThan(0);
  });

  it('runs the TAC interpreter only when asked', () => {
    const data = artifacts('let x:int=2+3; print(x);');
    render(<IcgView mode="tac-interpreter" artifacts={data} onBack={vi.fn()} />);
    expect(screen.getByText(/Not run\. Press/)).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Run TAC' }));
    expect(screen.getByText('Console output')).toBeVisible();
    expect(document.body.textContent).toContain('5');
    expect(screen.getByText('Instruction trace')).toBeVisible();
  });
});
