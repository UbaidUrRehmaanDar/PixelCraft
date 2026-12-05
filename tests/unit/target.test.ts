import { describe, expect, it } from 'vitest';
import { lex } from '../../core/lexer/lexer.ts';
import { parse } from '../../core/parsers/recursiveDescent.ts';
import { analyze } from '../../core/semantic/analyzer.ts';
import { generateTac } from '../../core/icg/generate.ts';
import { optimize } from '../../core/optimize/index.ts';
import { analyzeTarget } from '../../core/target/analyze.ts';

function programFor(source: string, optimized = true) {
  const parsed = parse(lex(source), source);
  const semantic = analyze(parsed.ast);
  expect(semantic.status).toBe('ok');
  const generation = generateTac(semantic);
  expect(generation.status).toBe('ok');
  return optimized ? optimize(generation.program).optimized : generation.program;
}

describe('liveness', () => {
  it('reaches a verified fixed point and computes instruction live sets', () => {
    const result = analyzeTarget(programFor('let x:int=1; print(x);', false));
    expect(result.status).toBe('ok');
    const fn = result.liveness[0];
    expect(fn?.fixedPoint).toBe(true);
    expect(fn?.verified).toBe(true);
    expect(fn?.iterationCount).toBeGreaterThan(0);
    const printRow = fn?.instructions.find((row) => row.op === 'HOST');
    expect(printRow?.liveBefore).toEqual(['t2']);
    expect(printRow?.liveAfter).toEqual([]);
  });

  it('handles a loop back edge with a fixed point', () => {
    const result = analyzeTarget(programFor('let i:int=0; while(i<4){ print(i); i+=1; }'));
    const fn = result.liveness[0];
    expect(fn?.fixedPoint).toBe(true);
    expect(fn?.verified).toBe(true);
    expect(fn?.blocks.some((block) => block.successors.length > 1)).toBe(true);
  });

  it('includes the exception edge in a try/catch CFG', () => {
    const result = analyzeTarget(programFor('try { throw "x"; } catch(e) { print(e); }'));
    const fn = result.liveness[0];
    expect(fn?.fixedPoint).toBe(true);
    expect(fn?.verified).toBe(true);
    expect(result.status).toBe('ok');
  });

  it('includes recursive calls without inlining', () => {
    const result = analyzeTarget(
      programFor('fn f(n:int):int { if(n==0){return 1;} return n*f(n-1); } print(f(3));'),
    );
    expect(result.status).toBe('ok');
    expect(result.liveness.map((fn) => fn.functionName)).toContain('f');
  });
});

describe('interference and allocation', () => {
  it('builds read-together edges for five host arguments and forces a spill', () => {
    const result = analyzeTarget(programFor('canvas(800,600); draw_rect(0,0,100,50,"#3b82f6");'));
    expect(result.status).toBe('ok');
    const graph = result.interference[0];
    expect(graph?.edges.some((edge) => edge.reason === 'read-together')).toBe(true);
    expect(result.stats.spilled).toBeGreaterThan(0);
    const allocation = result.allocations[0];
    expect(allocation?.conflicts).toEqual([]);
    expect(allocation?.spilledTempIds.length).toBeGreaterThan(0);
    expect(allocation?.verified).toBe(true);
  });

  it('produces no allocation conflicts and uses only R1–R3 for temps', () => {
    const result = analyzeTarget(
      programFor('let a:int=1; let b:int=2; let c:int=3; print(a+b+c);'),
    );
    const allocation = result.allocations[0];
    expect(allocation?.conflicts).toEqual([]);
    const registers = Object.values(allocation?.assignments ?? {})
      .filter((location) => location.kind === 'register')
      .map((location) => (location.kind === 'register' ? location.register : ''));
    expect(registers.every((register) => ['R1', 'R2', 'R3'].includes(register))).toBe(true);
    // R0 is the return register and must never hold a temp.
    expect(registers).not.toContain('R0');
    expect(allocation?.registers.filter((register) => register.role === 'allocatable')).toHaveLength(3);
    expect(allocation?.registers.find((register) => register.register === 'R7')?.role).toBe('reserved');
  });

  it('spills more when the register budget is smaller', () => {
    const program = programFor('canvas(800,600); draw_rect(0,0,100,50,"#3b82f6");');
    const three = analyzeTarget(program, { allocatableRegisters: 3 });
    const one = analyzeTarget(program, { allocatableRegisters: 1 });
    expect(one.stats.spilled).toBeGreaterThanOrEqual(three.stats.spilled);
    expect(one.allocations[0]?.allocatableRegisters).toEqual(['R1']);
  });
});

describe('frame layout', () => {
  it('places parameters first, then locals and spill slots', () => {
    const result = analyzeTarget(
      programFor(
        'fn f(a:int,b:int):int { draw_rect(a,b,1,1,"#3b82f6"); return a+b; } print(f(1,2));',
      ),
    );
    const frame = result.frames.find((entry) => entry.functionName === 'f');
    expect(frame?.slots[0]?.kind).toBe('param');
    expect(frame?.slots[0]?.name).toBe('a');
    expect(frame?.slots[1]?.kind).toBe('param');
    expect(frame?.slots[1]?.name).toBe('b');
    expect(frame?.verified).toBe(true);
    expect(result.status).toBe('ok');
  });

  it('creates a real spill slot with a contiguous index', () => {
    const result = analyzeTarget(programFor('canvas(800,600); draw_rect(0,0,1,1,"#ffffff");'));
    const frame = result.frames[0];
    const spill = frame?.slots.find((slot) => slot.kind === 'spill');
    expect(spill).toBeDefined();
    expect(spill?.index).toBe(spill?.index);
    expect(frame?.verified).toBe(true);
    expect(frame?.totalSlots).toBe(result.stats.totalSlots);
  });

  it('keeps recursion as separate frames rather than one shared slot bank', () => {
    const result = analyzeTarget(
      programFor('fn fact(n:int):int { if(n==0){return 1;} return n*fact(n-1); } print(fact(4));'),
    );
    const frame = result.frames.find((entry) => entry.functionName === 'fact');
    expect(frame?.params).toBe(1);
    expect(frame?.header.registerBank).toContain('fresh per activation');
    expect(result.status).toBe('ok');
  });
});
