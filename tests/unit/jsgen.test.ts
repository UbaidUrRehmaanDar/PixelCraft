import { describe, expect, it } from 'vitest';
import { lex } from '../../core/lexer/lexer.ts';
import { parse } from '../../core/parsers/recursiveDescent.ts';
import { analyze } from '../../core/semantic/analyzer.ts';
import { generateTac } from '../../core/icg/generate.ts';
import { optimize } from '../../core/optimize/index.ts';
import { analyzeTarget } from '../../core/target/analyze.ts';
import { emitAssembly } from '../../core/target/asm.ts';
import { assemble } from '../../core/target/assembler.ts';
import { emitJavaScript } from '../../core/target/jsgen.ts';
import { runAssembly } from '../../core/target/vm.ts';
import { runTac } from '../../core/icg/interpreter.ts';
import { DEMO_SOURCE, EXAMPLES } from '../../ui/editor/samples.ts';
import type { TacDrawCommand } from '../../core/icg/interpreter.ts';

function pipeline(source: string, registers: 1 | 2 | 3 | 4 = 4) {
  const parsed = parse(lex(source), source);
  const semantic = analyze(parsed.ast);
  expect(semantic.status).toBe('ok');
  const generation = generateTac(semantic);
  const optimized = optimize(generation.program);
  const target = analyzeTarget(optimized.optimized, { allocatableRegisters: registers });
  const emit = emitAssembly(optimized.optimized, target);
  const assembled = assemble(emit.text);
  return { optimized, target, emit, assembled };
}

function executeJs(source: string, renderTicks = 0) {
  const factory = new Function(
    `${source}; return globalThis.PixelCraftCreateProgram;`,
  ) as () => (host: unknown) => { run: (options?: { renderTicks?: number; maxSteps?: number }) => Record<string, unknown> };
  const output: string[] = [];
  const draws: TacDrawCommand[] = [];
  const host = {
    invoke(name: string, args: Array<number | string | boolean>): number | string | boolean | undefined {
      const number = (index: number) => {
        const value = Number(args[index]);
        if (!Number.isFinite(value)) throw new Error('not finite');
        return value;
      };
      const color = (index: number) => {
        if (typeof args[index] !== 'string') throw new Error('not a color');
        return args[index] as string;
      };
      if (name === 'print') {
        output.push(String(args[0]));
        return undefined;
      }
      if (name === 'rgb') {
        const hex = (value: number) => Math.max(0, Math.min(255, Math.trunc(value))).toString(16).padStart(2, '0');
        return `#${hex(number(0))}${hex(number(1))}${hex(number(2))}`;
      }
      if (name === 'rgba') {
        const hex = (value: number) => Math.max(0, Math.min(255, Math.trunc(value))).toString(16).padStart(2, '0');
        const alpha = Math.max(0, Math.min(1, number(3)));
        return `#${hex(number(0))}${hex(number(1))}${hex(number(2))}${hex(Math.round(alpha * 255))}`;
      }
      if (name === 'clear') {
        draws.push({ op: 'clear' });
        return undefined;
      }
      if (name === 'draw_rect') {
        draws.push({ op: 'fillRect', x: number(0), y: number(1), w: number(2), h: number(3), color: color(4) });
        return undefined;
      }
      if (name === 'draw_circle') {
        draws.push({ op: 'arc', x: number(0), y: number(1), r: number(2), color: color(3) });
        return undefined;
      }
      if (name === 'draw_line') {
        draws.push({ op: 'line', x1: number(0), y1: number(1), x2: number(2), y2: number(3), color: color(4) });
        return undefined;
      }
      if (name === 'draw_pixel') {
        draws.push({ op: 'pixel', x: number(0), y: number(1), color: color(2) });
        return undefined;
      }
      if (name === 'draw_text') {
        draws.push({ op: 'text', text: String(args[0]), x: number(1), y: number(2), color: color(3) });
        return undefined;
      }
      throw new Error(`unknown host ${name}`);
    },
  };
  const program = factory()(host);
  const result = program.run({ renderTicks });
  return { result, output, draws };
}

function jsFor(source: string, registers: 1 | 2 | 3 | 4 = 4) {
  const { optimized, assembled } = pipeline(source, registers);
  expect(assembled.status).toBe('ok');
  expect(assembled.program).not.toBeNull();
  if (!assembled.program) throw new Error('assembly failed');
  const js = emitJavaScript(assembled.program);
  expect(js.status).toBe('ok');
  return { js, assembled, optimized };
}

describe('assembly-to-JavaScript backend', () => {
  it('emits a dispatcher case for every assembly instruction with a line map', () => {
    const { js, assembled } = jsFor('print(2+3);');
    expect(js.metadata.backend).toBe('PCASM → JS');
    expect(js.metadata.assemblyTextHash).toBe(assembled.program?.textHash);
    expect(js.debugMap.length).toBe(assembled.program?.functions.reduce((sum, fn) => sum + fn.instructions.length, 0));
    expect(js.source).toContain('switch (f.fn + \':\' + f.pc)');
    expect(js.source).toContain("case '0:0':");
    expect(js.source).toContain('invoke("print"');
    expect(js.source).not.toContain('print(2+3)');
    expect(js.debugMap[0]?.jsStartLine).toBeGreaterThan(0);
  });

  it('executes print(2+3) through generated JS and matches TAC/VM', () => {
    const { js, assembled, optimized } = jsFor('print(2+3);');
    const { result, output } = executeJs(js.source);
    expect(result.status).toBe('ok');
    expect(output).toEqual(['5']);
    const vm = runAssembly(assembled.program as NonNullable<typeof assembled.program>);
    const tac = runTac(optimized.optimized);
    expect(output).toEqual(vm.output);
    expect(output).toEqual(tac.output);
  });

  it('matches reference VM draws and output on demos, switch and recursion', () => {
    const sources = [
      DEMO_SOURCE,
      EXAMPLES.find((example) => example.id === 'switch')?.source ?? '',
      EXAMPLES.find((example) => example.id === 'recursion')?.source ?? '',
    ];
    for (const source of sources) {
      const { js, assembled } = jsFor(source);
      const { output, draws } = executeJs(js.source, 3);
      const vm = runAssembly(assembled.program as NonNullable<typeof assembled.program>, { renderTicks: 3 });
      expect(output).toEqual(vm.output);
      expect(draws).toEqual(vm.draws);
    }
  });

  it('works under forced spills', () => {
    const { js, assembled } = jsFor('let a:int=1; let b:int=2; let c:int=3; let d:int=4; let e:int=5; print(a+b+c+d+e);', 1);
    const { output } = executeJs(js.source);
    expect(output).toEqual(['15']);
    const vm = runAssembly(assembled.program as NonNullable<typeof assembled.program>);
    expect(output).toEqual(vm.output);
  });

  it('handles caught throws and recursion', () => {
    const thrown = jsFor('try { throw "boom"; } catch(e) { print(e); } print("after");');
    expect(executeJs(thrown.js.source).output).toEqual(['boom', 'after']);
    const recursive = jsFor('fn fact(n:int):int { if(n==0){return 1;} return n*fact(n-1); } print(fact(5));');
    expect(executeJs(recursive.js.source).output).toEqual(['120']);
  });

  it('mutation proof: reassembling an edited constant changes generated JS output', () => {
    const { js, assembled } = jsFor('print(2+3);');
    expect(executeJs(js.source).output).toEqual(['5']);
    const original = assembled.program;
    expect(original).not.toBeNull();
    if (!original) return;
    const mutated = assemble(original.text.replace(/\.const c0 int \d+/, '.const c0 int 7'));
    expect(mutated.status).toBe('ok');
    if (!mutated.program) return;
    const mutatedJs = emitJavaScript(mutated.program);
    expect(mutatedJs.status).toBe('ok');
    expect(executeJs(mutatedJs.source).output).toEqual(['7']);
  });

  it('refuses to generate JavaScript when assembly is invalid', () => {
    const bad = assemble([
      '.pcasm 1', '.canvas 10 10', '.globals 0', '.entry __init', '.render none',
      '.func __init params=0 slots=0 ret=void', '  BOGUS', '.end', '',
    ].join('\n'));
    expect(bad.status).toBe('error');
    expect(bad.program).toBeNull();
  });
});
