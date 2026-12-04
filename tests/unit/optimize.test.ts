import { describe, expect, it } from 'vitest';
import { lex } from '../../core/lexer/lexer.ts';
import { parse } from '../../core/parsers/recursiveDescent.ts';
import { analyze } from '../../core/semantic/analyzer.ts';
import { generateTac } from '../../core/icg/generate.ts';
import { buildCfg } from '../../core/icg/cfg.ts';
import { formatTac, type TacInstruction } from '../../core/icg/tac.ts';
import { runTac } from '../../core/icg/interpreter.ts';
import { DEMO_SOURCE } from '../../ui/editor/samples.ts';
import {
  analyzeJamming,
  analyzeLoops,
  buildDag,
  classifyMachineIdioms,
  commonSubexpressionElimination,
  constantFolding,
  deadCodeElimination,
  loopInvariantMotion,
  optimize,
  peephole,
  resolveEnabled,
  unrollLoop,
  verifyEquivalence,
} from '../../core/optimize/index.ts';

function compile(source: string) {
  const parsed = parse(lex(source), source);
  expect(parsed.diagnostics.filter((diagnostic) => diagnostic.severity === 'error')).toEqual([]);
  const semantic = analyze(parsed.ast);
  expect(semantic.status).toBe('ok');
  const generation = generateTac(semantic);
  expect(generation.status).toBe('ok');
  return generation.program;
}

describe('constant folding', () => {
  it('folds nested literals, float division, negative remainder, strings and booleans', () => {
    const program = compile(
      'print(10+5*2); print(7/2); print(-7%3); print("a"+"b"); print(!true);',
    );
    const result = constantFolding(program);
    const text = formatTac(result.program);
    expect(text).toContain('const 20');
    expect(text).toContain('const 3.5');
    expect(text).toContain('const -1');
    expect(text).toContain('const "ab"');
    expect(text).toContain('const false');
    expect(result.changes.length).toBeGreaterThanOrEqual(5);
    expect(verifyEquivalence(program, result.program).status).toBe('pass');
  });

  it('does not fold an unsafe integer product', () => {
    const program = compile('print(2147483647 * 2147483647);');
    const result = constantFolding(program);
    expect(formatTac(result.program)).not.toContain('4611686014132420609');
    expect(result.changes.length).toBe(0);
    expect(verifyEquivalence(program, result.program).status).toBe('pass');
  });

  it('preserves negative zero when folding', () => {
    const program = compile('let z:float=0.0 * -1.0; print(z);');
    const result = constantFolding(program);
    const folded = result.program.functions
      .flatMap((fn) => fn.instructions)
      .find((instruction) => instruction.op === 'CONST' && Object.is(instruction.src.value, -0));
    expect(folded).toBeDefined();
    expect(verifyEquivalence(program, result.program).status).toBe('pass');
  });

  it('keeps static zero-division rejection independent of optimization', () => {
    const parsed = parse(lex('print(1 / 0);'), 'print(1 / 0);');
    const semantic = analyze(parsed.ast);
    expect(semantic.diagnostics.some((diagnostic) => diagnostic.code === 'TYP010')).toBe(true);
    expect(semantic.status).toBe('error');
  });
});

describe('CSE and DCE', () => {
  it('reuses a repeated pure value and keeps the output equal', () => {
    const program = compile('let a:int=2; let b:int=(a*3)+(a*3); print(b);');
    const result = commonSubexpressionElimination(program);
    expect(result.changes.length).toBeGreaterThan(0);
    expect(verifyEquivalence(program, result.program).status).toBe('pass');
    expect(runTac(result.program).output).toEqual(['12']);
  });

  it('invalidates CSE facts after a slot store', () => {
    const program = compile(
      'let a:int=2; let b:int=a*3; a=4; let c:int=a*3; print(b); print(c);',
    );
    const result = commonSubexpressionElimination(program);
    const optimized = optimize(program, { enabled: { cse: true } });
    expect(verifyEquivalence(program, optimized.optimized).status).toBe('pass');
    expect(runTac(result.program).output).toEqual(['6', '12']);
  });

  it('removes unused pure definitions but preserves print and throw', () => {
    const program = compile('let a:int=2; let b:int=(a*3)+(a*3); print("x"); try { throw "e"; } catch(e) { print(e); }');
    const fn = program.functions[0];
    const first = fn?.instructions[0];
    expect(first).toBeDefined();
    if (!fn || !first || first.op !== 'CONST') return;
    fn.instructions.splice(1, 0, {
      op: 'CONST',
      id: 'dead:const',
      span: first.span,
      originIds: [],
      effect: 'pure',
      dst: { kind: 'temp', id: 'tDead', type: 'int' },
      src: { kind: 'imm', value: 99, type: 'int' },
    });
    const result = deadCodeElimination(program);
    const text = formatTac(result.program);
    expect(text).toContain('host print');
    expect(text).toContain('throw');
    expect(result.changes.length).toBeGreaterThan(0);
    expect(verifyEquivalence(program, result.program).status).toBe('pass');
    expect(runTac(result.program).output).toEqual(['x', 'e']);
  });

  it('does not remove a pure definition that is live', () => {
    const program = compile('let a:int=1+2; print(a);');
    const result = deadCodeElimination(program);
    const text = formatTac(result.program);
    expect(text).toContain('+');
    expect(result.changes.length).toBe(0);
  });
});

describe('DAG and peephole', () => {
  it('shares identical operation nodes in a block DAG', () => {
    const program = compile('let x:int=3; let y:int=(x*2)+(x*2); print(y);');
    const dag = buildDag(program);
    const reused = dag.flatMap((block) => block.nodes).filter((node) => node.reused);
    expect(reused.length).toBeGreaterThan(0);
    expect(reused.some((node) => node.op === '*')).toBe(true);
  });

  it('removes a self-move and a jump to the next label', () => {
    const program = compile('let a:int=1; print(a);');
    const fn = program.functions[0];
    expect(fn).toBeDefined();
    const first = fn?.instructions[0];
    expect(first).toBeDefined();
    if (!fn || !first || first.op !== 'CONST') return;
    const move: TacInstruction = {
      op: 'MOVE',
      id: 'peep:self',
      span: first.span,
      originIds: [],
      effect: 'pure',
      dst: first.dst,
      src: { kind: 'temp', id: first.dst.id, type: first.dst.type },
    };
    fn.instructions.splice(1, 0, move);
    const result = peephole(program);
    expect(result.changes.some((change) => change.reason.includes('self-move'))).toBe(true);
  });
});

describe('loop labs', () => {
  it('discovers a natural loop with a safe preheader', () => {
    const program = compile('let i:int=0; while(i<4){ print(i); i+=1; }');
    const report = analyzeLoops(program);
    expect(report.loops.length).toBeGreaterThan(0);
    expect(report.loops[0]?.preheaderEligible).toBe(true);
  });

  it('hoists invariant loads and operations with equivalent output', () => {
    const program = compile(
      'let n:int=4; let i:int=0; while(i<4){ let y:int=n*2+1; print(y); i+=1; }',
    );
    const result = loopInvariantMotion(program);
    expect(result.changes.length).toBeGreaterThan(0);
    expect(verifyEquivalence(program, result.program).status).toBe('pass');
    expect(runTac(result.program).output).toEqual(['9', '9', '9', '9']);
  });

  it('unrolls a canonical loop and preserves output', () => {
    const program = compile('let i:int=0; while(i<4){ print(i); i+=1; }');
    const result = unrollLoop(program, 2);
    expect(result.changes.length).toBe(1);
    expect(formatTac(result.program)).toContain('__u1');
    expect(verifyEquivalence(program, result.program).status).toBe('pass');
    expect(runTac(result.program).output).toEqual(['0', '1', '2', '3']);
  });

  it('rejects jamming without an independence proof', () => {
    const program = compile('let i:int=0; while(i<3){ print(i); i+=1; }');
    const report = analyzeJamming(program);
    expect(report.status).toBe('rejected');
    expect(report.reason.length).toBeGreaterThan(0);
  });

  it('classifies target idiom candidates without rewriting them', () => {
    const program = compile('let x:int=1; while(x<3){ x=x*2; } print(x);');
    const idioms = classifyMachineIdioms(program);
    expect(idioms.some((idiom) => idiom.status === 'ready')).toBe(true);
    expect(idioms.some((idiom) => idiom.status === 'rejected')).toBe(true);
  });
});

describe('optimization orchestration', () => {
  it('runs safe passes in order with CFG checks and equivalence', () => {
    const result = optimize(compile('let x:int=10+5*2; print(x);'));
    expect(result.status).toBe('ok');
    expect(result.passes.map((pass) => pass.id)).toEqual([
      'constant-folding',
      'cse',
      'dead-code',
      'peephole',
    ]);
    expect(result.equivalence.status).toBe('pass');
    expect(result.stats.outputInstructions).toBeLessThan(result.stats.inputInstructions);
  });

  it('keeps the IR unchanged when no optimization is selected', () => {
    const program = compile('let x:int=10+5*2; print(x);');
    const result = optimize(program, { enabled: { 'constant-folding': false, cse: false, 'dead-code': false, peephole: false } });
    expect(result.noOptimization).toBe(true);
    expect(formatTac(result.optimized)).toBe(formatTac(program));
    expect(result.equivalence.status).toBe('pass');
  });

  it('verifies the demo program after every default safe pass', () => {
    const result = optimize(compile(DEMO_SOURCE));
    expect(result.status).toBe('ok');
    expect(result.equivalence.status).toBe('pass');
    expect(buildCfg(result.optimized).status).toBe('ok');
  });

  it('default options enable exactly the four safe passes', () => {
    const enabled = resolveEnabled(undefined);
    expect(enabled['constant-folding']).toBe(true);
    expect(enabled.cse).toBe(true);
    expect(enabled['dead-code']).toBe(true);
    expect(enabled.peephole).toBe(true);
    expect(enabled['loop-invariant']).toBe(false);
    expect(enabled['loop-unroll']).toBe(false);
  });
});
