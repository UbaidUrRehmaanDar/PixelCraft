import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { lex } from '../../core/lexer/lexer.ts';
import { parse } from '../../core/parsers/recursiveDescent.ts';
import { analyze } from '../../core/semantic/analyzer.ts';
import { generateTac } from '../../core/icg/generate.ts';
import { optimize } from '../../core/optimize/index.ts';
import { analyzeTarget } from '../../core/target/analyze.ts';
import { assemble, emitAssembly, runAssembly } from '../../core/target/index.ts';
import { AssemblyView } from '../../ui/views/AssemblyView.tsx';

function artifacts(source: string) {
  const parsed = parse(lex(source), source);
  const semantic = analyze(parsed.ast);
  const generation = generateTac(semantic);
  const optimized = optimize(generation.program);
  const target = analyzeTarget(optimized.optimized);
  const emit = emitAssembly(optimized.optimized, target);
  const assembled = assemble(emit.text);
  const vm = assembled.program ? runAssembly(assembled.program, { renderTicks: 2 }) : null;
  return { emit, assembled, vm };
}

describe('assembly views', () => {
  it('shows emitted PCASM, decoded instruction count and verifier status', () => {
    const data = artifacts('print(2+3);');
    render(<AssemblyView mode="assembly" {...data} />);
    expect(screen.getByRole('heading', { name: 'PCASM assembly' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Generated text' })).toBeVisible();
    expect(document.body.textContent).toContain('.pcasm 1');
    expect(document.body.textContent).toContain('HOSTV print');
    expect(screen.getByRole('heading', { name: 'Reference VM result' })).toBeVisible();
    expect(screen.getAllByText(/5/).length).toBeGreaterThan(0);
  });

  it('shows verifier rules, labels and decoded instructions', () => {
    const data = artifacts('print(2+3);');
    render(<AssemblyView mode="assembler" {...data} />);
    expect(screen.getByRole('heading', { name: 'Verifier results' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Label resolution' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Decoded instructions' })).toBeVisible();
    expect(document.body.textContent).toContain('SHA-256');
    expect(screen.getByRole('columnheader', { name: 'Decoded instruction' })).toBeVisible();
  });

  it('reassembles edited text and blocks the VM on an invalid opcode', async () => {
    const data = artifacts('print(2+3);');
    render(<AssemblyView mode="assembler" {...data} />);
    const editor = screen.getByLabelText('Editable assembly');
    fireEvent.change(editor, { target: { value: data.emit.text.replace('RETV', 'BOGUS') } });
    fireEvent.click(screen.getByRole('button', { name: 'Reassemble lab text' }));
    await waitFor(() => expect(screen.getAllByText(/ASM002/).length).toBeGreaterThan(0));
    expect(screen.getByText(/No program was produced/)).toBeVisible();
  });
});
