import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { lex } from '../../core/lexer/lexer.ts';
import { parse } from '../../core/parsers/recursiveDescent.ts';
import { analyze } from '../../core/semantic/analyzer.ts';
import { generateTac } from '../../core/icg/generate.ts';
import { optimize } from '../../core/optimize/index.ts';
import { analyzeTarget } from '../../core/target/analyze.ts';
import { assemble, emitAssembly, emitJavaScript } from '../../core/target/index.ts';
import { JsView } from '../../ui/views/JsView.tsx';

function artifacts(source: string) {
  const parsed = parse(lex(source), source);
  const semantic = analyze(parsed.ast);
  const generation = generateTac(semantic);
  const optimized = optimize(generation.program);
  const target = analyzeTarget(optimized.optimized);
  const emit = emitAssembly(optimized.optimized, target);
  const assembled = assemble(emit.text);
  if (!assembled.program) throw new Error('assembly failed');
  return { js: emitJavaScript(assembled.program), program: assembled.program };
}

describe('JavaScript views', () => {
  it('shows assembly-to-JS mappings and synchronized line panes', () => {
    const data = artifacts('print(2+3);');
    render(<JsView mode="asm-js-map" js={data.js} program={data.program} />);
    expect(screen.getByRole('heading', { name: 'Assembly → JavaScript map' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Instruction mapping' })).toBeVisible();
    expect(screen.getByRole('columnheader', { name: 'JS lines' })).toBeVisible();
    expect(document.body.textContent).toContain('PCASM → JS');
    const rows = screen.getAllByRole('row').filter((row) => row.textContent?.includes('HOSTV'));
    expect(rows.length).toBeGreaterThan(0);
    fireEvent.click(rows[0] as HTMLElement);
    expect(document.querySelectorAll('.selected-row').length).toBeGreaterThan(0);
  });

  it('shows the generated module and export control', () => {
    const data = artifacts('print(2+3);');
    render(<JsView mode="generated-js" js={data.js} program={data.program} />);
    expect(screen.getByRole('heading', { name: 'Generated JavaScript' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Generated module' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Download .js' })).toBeVisible();
    expect(document.body.textContent).toContain('switch (f.fn');
    expect(document.body.textContent).toContain(data.js.metadata.sourceHash.slice(0, 12));
  });
});
