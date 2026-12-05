import { describe, expect, it } from 'vitest';
import { lex } from '../../core/lexer/lexer.ts';
import { parse } from '../../core/parsers/recursiveDescent.ts';
import { analyze } from '../../core/semantic/analyzer.ts';
import { generateTac } from '../../core/icg/generate.ts';
import { optimize } from '../../core/optimize/index.ts';
import { analyzeTarget } from '../../core/target/analyze.ts';
import { emitAssembly } from '../../core/target/asm.ts';
import { assemble } from '../../core/target/assembler.ts';
import { runAssembly } from '../../core/target/vm.ts';
import { sha256 } from '../../core/target/hash.ts';
import { runTac } from '../../core/icg/interpreter.ts';
import { DEMO_SOURCE, EXAMPLES } from '../../ui/editor/samples.ts';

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

function vmFor(source: string, registers: 1 | 2 | 3 | 4 = 4) {
  const { optimized, assembled } = pipeline(source, registers);
  expect(assembled.status).toBe('ok');
  expect(assembled.program).not.toBeNull();
  if (!assembled.program) throw new Error('assembly failed');
  return {
    vm: runAssembly(assembled.program, { renderTicks: 3, maxSteps: 20_000 }),
    tac: runTac(optimized.optimized, { renderTicks: 3, maxSteps: 20_000 }),
    assembled,
  };
}

describe('assembly emitter', () => {
  it('emits versioned PCASM with directives, constants and source comments', () => {
    const { emit, assembled } = pipeline(DEMO_SOURCE);
    expect(emit.status).toBe('ok');
    expect(emit.text.startsWith('.pcasm 1\n.canvas 800 600\n')).toBe(true);
    expect(emit.text).toContain('.entry __init');
    expect(emit.text).toContain('.render __render');
    expect(emit.text).toContain('.const c');
    expect(emit.text).toContain('; tac:');
    expect(assembled.status).toBe('ok');
    expect(assembled.program?.debugMap.some((entry) => entry.tacId !== null)).toBe(true);
  });

  it('emits real STS/LDS spill accesses with a one-register budget', () => {
    const { emit, target } = pipeline('let a:int=1; let b:int=2; let c:int=3; let d:int=4; let e:int=5; print(a+b+c+d+e);', 1);
    expect(target.stats.spilled).toBeGreaterThan(0);
    expect(emit.text).toContain('STS S');
    expect(emit.text).toContain('LDS R');
    expect(emit.text).toContain('.slot');
  });

  it('computes a real SHA-256 text fingerprint', () => {
    expect(sha256('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    const { assembled } = pipeline('print(2+3);');
    expect(assembled.program?.textHash).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe('assembler and verifier', () => {
  it('resolves labels and verifies all twelve rules', () => {
    const { assembled } = pipeline(DEMO_SOURCE);
    expect(assembled.status).toBe('ok');
    expect(assembled.program?.functions.find((fn) => fn.name === '__render')?.labels.L2).toBeDefined();
    expect(assembled.verifier.checks).toHaveLength(12);
    expect(assembled.verifier.checks.every((check) => check.status === 'pass')).toBe(true);
  });

  it('rejects an unknown opcode and produces no program', () => {
    const { assembled } = pipeline('print(2+3);');
    const text = (assembled.program?.text ?? '').replace('RETV', 'BOGUS');
    const broken = assemble(text);
    expect(broken.status).toBe('error');
    expect(broken.program).toBeNull();
    expect(broken.diagnostics.some((diagnostic) => diagnostic.code === 'ASM002')).toBe(true);
  });

  it('rejects an unresolved label', () => {
    const text = [
      '.pcasm 1', '.canvas 10 10', '.globals 0', '.entry __init', '.render none',
      '.func __init params=0 slots=0 ret=void', '  JMP nowhere', '.end', '',
    ].join('\n');
    const result = assemble(text);
    expect(result.status).toBe('error');
    expect(result.diagnostics.some((diagnostic) => diagnostic.code === 'ASM004')).toBe(true);
  });

  it('rejects a register read before a definite definition', () => {
    const text = [
      '.pcasm 1', '.canvas 10 10', '.globals 0', '.entry __init', '.render none',
      '.const c0 int 1',
      '.func __init params=0 slots=0 ret=void', '  LDI R0, c0', '  ADD.i R1, R0, R2', '  RETV', '.end', '',
    ].join('\n');
    const result = assemble(text);
    expect(result.status).toBe('error');
    expect(result.diagnostics.some((diagnostic) => diagnostic.code === 'ASM007')).toBe(true);
  });

  it('rejects a handler underflow and a reachable fallthrough', () => {
    const underflow = assemble([
      '.pcasm 1', '.canvas 10 10', '.globals 0', '.entry __init', '.render none',
      '.func __init params=0 slots=0 ret=void', '  POP_H', '  RETV', '.end', '',
    ].join('\n'));
    expect(underflow.diagnostics.some((diagnostic) => diagnostic.code === 'ASM006')).toBe(true);
    const fallthrough = assemble([
      '.pcasm 1', '.canvas 10 10', '.globals 0', '.entry __init', '.render none',
      '.func __init params=0 slots=0 ret=void', '  LDI R0, c0', '.end', '',
      '.const c0 int 1',
    ].join('\n'));
    expect(fallthrough.status).toBe('error');
  });
});

describe('reference VM', () => {
  it('matches the TAC oracle on the demo, switch and recursion programs', () => {
    const sources = [
      DEMO_SOURCE,
      EXAMPLES.find((example) => example.id === 'switch')?.source ?? '',
      EXAMPLES.find((example) => example.id === 'recursion')?.source ?? '',
      EXAMPLES.find((example) => example.id === 'hello')?.source ?? '',
    ];
    for (const source of sources) {
      const { vm, tac } = vmFor(source);
      expect(vm.status).toBe('ok');
      expect(vm.output).toEqual(tac.output);
      expect(vm.draws).toEqual(tac.draws);
    }
  });

  it('matches the TAC oracle under forced spills', () => {
    const { vm, tac, assembled } = vmFor('canvas(800,600); draw_rect(0,0,100,50,"#3b82f6");', 1);
    expect(assembled.program?.functions[0]?.instructions.some((instruction) => instruction.opcode === 'STS')).toBe(true);
    expect(vm.draws).toEqual(tac.draws);
  });

  it('executes recursion with real frames', () => {
    const { vm } = vmFor('fn fact(n:int):int { if(n==0){return 1;} return n*fact(n-1); } print(fact(5));');
    expect(vm.output).toEqual(['120']);
    expect(vm.framesPeak).toBeGreaterThan(1);
  });

  it('unwinds through a catch and preserves the exception value', () => {
    const { vm } = vmFor('try { throw "boom"; } catch(e) { print(e); } print("after");');
    expect(vm.output).toEqual(['boom', 'after']);
  });


  it('accepts computed arguments to a user function (regression: every MOV into a fresh register was rejected)', () => {
    const { emit, assembled } = pipeline(
      'fn sum4(a:int,b:int,c:int,d:int):int { return a+b+c+d; } let base:int=1; print(sum4(base,base+1,base+2,base+3));',
    );
    expect(emit.status).toBe('ok');
    expect(emit.text).toContain('CALL');
    expect(assembled.status).toBe('ok');
    expect(assembled.diagnostics).toEqual([]);
    expect(assembled.program).not.toBeNull();
    if (!assembled.program) return;
    expect(runAssembly(assembled.program).output).toEqual(['10']);
  });

  it('keeps a MOV tag conflict a real error when the destination is already typed', () => {
    const text = [
      '.pcasm 1',
      '.canvas 10 10',
      '.globals 0',
      '.entry main',
      '.render none',
      '.const c0 int 1',
      '.const c1 float 1.5',
      '',
      '.func main params=0 slots=0 ret=void',
      '  LDI R0, c1',
      '  LDI R1, c0',
      '  MOV R0, R1',
      '  HOSTV print, [R0]',
      '  RETV',
      '.end',
      '',
    ].join('\n');
    const assembled = assemble(text);
    expect(assembled.status).toBe('error');
    expect(assembled.diagnostics.map((entry) => entry.code)).toContain('ASM008');
  });

  it('drops unreachable code after a return inside a switch arm (regression: trailing label pointed outside the function)', () => {
    const { emit, assembled } = pipeline(
      'fn pick(n:int):int { switch (n) { case 1: { return 3; } default: { return 2; } } } print(pick(1)); print(pick(9));',
    );
    expect(assembled.status).toBe('ok');
    expect(assembled.diagnostics).toEqual([]);
    expect(assembled.program).not.toBeNull();
    if (!assembled.program) return;
    expect(runAssembly(assembled.program).output).toEqual(['3', '2']);
    // A label at the very end of a function resolves to instructions.length,
    // which the verifier rejects, so no emitted function may end in a label.
    for (const block of emit.text.split('.func ').slice(1)) {
      const lines = block.split('\n').filter((line) => line.trim().length > 0);
      expect(lines[lines.length - 1]?.trim()).toBe('.end');
      expect(lines[lines.length - 2]?.trim() ?? '').not.toMatch(/^L\d+:$/);
    }
  });

  it('mutation proof: changing a legal constant changes observable output', () => {
    const { assembled } = pipeline('print(2+3);');
    const original = assembled.program;
    expect(original).not.toBeNull();
    if (!original) return;
    const before = runAssembly(original);
    expect(before.output).toEqual(['5']);
    const mutatedText = original.text.replace(/\.const c0 int \d+/, '.const c0 int 7');
    const mutated = assemble(mutatedText);
    expect(mutated.status).toBe('ok');
    if (!mutated.program) return;
    const after = runAssembly(mutated.program);
    expect(after.output).toEqual(['7']);
  });
});
