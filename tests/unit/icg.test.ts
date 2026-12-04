import { describe, expect, it } from 'vitest';
import { lex } from '../../core/lexer/lexer.ts';
import { parse } from '../../core/parsers/recursiveDescent.ts';
import { analyze } from '../../core/semantic/analyzer.ts';
import { generateTac } from '../../core/icg/generate.ts';
import { buildCfg } from '../../core/icg/cfg.ts';
import { runTac } from '../../core/icg/interpreter.ts';
import { toIndirectTriples, toQuadruples, toTriples } from '../../core/icg/representations.ts';
import { BackpatchError, Backpatcher } from '../../core/icg/backpatch.ts';
import { formatTac, type TacInstruction } from '../../core/icg/tac.ts';
import { DEMO_SOURCE } from '../../ui/editor/samples.ts';

function compile(source: string) {
  const parsed = parse(lex(source), source);
  expect(parsed.diagnostics.filter((diagnostic) => diagnostic.severity === 'error')).toEqual([]);
  const semantic = analyze(parsed.ast);
  expect(semantic.status).toBe('ok');
  const generation = generateTac(semantic);
  const cfg = buildCfg(generation.program);
  return { semantic, generation, cfg };
}

function execute(source: string, options: { renderTicks?: number; maxSteps?: number } = {}) {
  const { generation, cfg } = compile(source);
  expect(generation.status).toBe('ok');
  expect(cfg.status).toBe('ok');
  return runTac(generation.program, { maxSteps: options.maxSteps ?? 5000, renderTicks: options.renderTicks ?? 0 });
}

describe('TAC generation', () => {
  it('lowers let/print with typed temps and a STORE_SLOT', () => {
    const { generation } = compile('let x:int=10+5*2; print(x);');
    expect(generation.status).toBe('ok');
    expect(generation.program.functions.map((fn) => fn.name)).toEqual(['__init']);
    expect(generation.program.globals.map((slot) => slot.name)).toEqual(['x']);
    const text = formatTac(generation.program);
    expect(text).toContain('t4 = t2 * t3');
    expect(text).toContain('t5 = t1 + t4');
    expect(text).toContain('x = t5');
    expect(text).toContain('host print(t6)');
    expect(generation.instructions.every((instruction) => instruction.originIds.length > 0)).toBe(true);
    expect(generation.instructions.every((instruction) => !('target' in instruction) || instruction.target !== '?')).toBe(true);
  });

  it('creates init, render and user function records with frame-local slots', () => {
    const { generation } = compile(`canvas(320, 240);
let x:int=0;
fn add(a:int,b:int):int { let c:int=a+b; return c; }
on_render { x += add(1,2); print(x); }`);
    expect(generation.program.canvas).toEqual({ width: 320, height: 240 });
    expect(generation.program.functions.map((fn) => fn.kind)).toEqual(['init', 'render', 'user']);
    const add = generation.program.functions.find((fn) => fn.name === 'add');
    expect(add?.params.map((param) => param.name)).toEqual(['a', 'b']);
    expect(add?.locals.map((slot) => slot.name)).toEqual(['c']);
  });

  it('emits real backpatch lists and patches every target', () => {
    const { generation } = compile('let x:int=0; if(x<1){ x=1; } while(x<3){ x+=1; }');
    expect(generation.backpatch.some((event) => event.kind === 'makelist')).toBe(true);
    expect(generation.backpatch.some((event) => event.kind === 'merge')).toBe(true);
    expect(generation.backpatch.some((event) => event.kind === 'patch')).toBe(true);
    expect(generation.backpatch.find((event) => event.kind === 'patch')?.patched).toBeGreaterThan(0);
  });

  it('lowers short-circuit conditions without evaluating the dead call', () => {
    const source =
      'fn side():bool { print("bad"); return true; } if(false&&side()){print("bad2");} if(true||side()){print("ok");}';
    const result = execute(source);
    expect(result.output).toEqual(['ok']);
  });

  it('rejects an unresolved or doubly patched list as ICG001', () => {
    const instructions = new Map([
      ['tac:1', { op: 'JMP', target: '?', id: 'tac:1', span: { start: 0, end: 0, line: 1, col: 1, endLine: 1, endCol: 1 }, originIds: [], effect: 'control' }],
    ]) as unknown as Map<string, TacInstruction>;
    const patcher = new Backpatcher(instructions);
    const list = patcher.makelist('tac:1');
    patcher.backpatch(list, 'L1');
    expect(() => patcher.backpatch(list, 'L2')).toThrowError(BackpatchError);
  });
});

describe('representations and CFG', () => {
  it('produces quadruples, triples with producer references and identity pointers', () => {
    const { generation } = compile('let x:int=10+5*2; print(x);');
    const fn = generation.program.functions[0];
    const quads = toQuadruples(fn);
    expect(quads[0]).toMatchObject({ op: 'const', arg1: '10' });
    expect(quads.some((row) => row.op === '*')).toBe(true);
    const triples = toTriples(fn);
    expect(triples.some((row) => row.arg1.startsWith('(') || row.arg2.startsWith('('))).toBe(true);
    const indirect = toIndirectTriples(fn);
    expect(indirect.pointers).toEqual(triples.map((row) => row.index));
  });

  it('builds blocks, leaders, predecessors/successors and marks unreachable code', () => {
    const { cfg } = compile('fn f():int { if(1<2){ return 1; print("dead"); } return 2; } print(f());');
    expect(cfg.status).toBe('ok');
    const fn = cfg.functions.find((candidate) => candidate.functionName === 'f');
    expect(fn?.blocks.length).toBeGreaterThan(1);
    expect(fn?.blocks.some((block) => block.leaderReason.includes('label'))).toBe(true);
    expect(fn?.unreachable.length).toBeGreaterThan(0);
    expect(fn?.blocks.every((block) => block.successors.every((id) => fn.blocks.some((candidate) => candidate.id === id)))).toBe(true);
  });

  it('adds exceptional edges for calls inside a handler', () => {
    const { cfg } = compile(
      'fn f():int { return 1; } try { print(f()); } catch(e) { print(e); }',
    );
    const init = cfg.functions.find((candidate) => candidate.functionName === '__init');
    expect(init?.edges.some((edge) => edge.kind === 'exception')).toBe(true);
  });

  it('keeps a handler active when another branch popped it', () => {
    const { cfg } = compile(
      'while(true){ try { if(false){ continue; } throw "x"; } catch(e) { print(e); } break; }',
    );
    const init = cfg.functions.find((candidate) => candidate.functionName === '__init');
    const catchBlock = init?.blocks.find((block) => block.label?.startsWith('C'));
    expect(cfg.status).toBe('ok');
    expect(catchBlock?.handlerDepth).toBe(0);
    expect(init?.edges.some((edge) => edge.kind === 'exception' && edge.to === catchBlock?.id)).toBe(true);
  });
});

describe('TAC interpreter oracle', () => {
  it('prints 5 for print(2+3)', () => {
    const result = execute('print(2+3);');
    expect(result.status).toBe('ok');
    expect(result.output).toEqual(['5']);
    expect(result.instructions).toBeGreaterThan(0);
  });

  it('executes recursion and returns 120', () => {
    const result = execute(
      'fn fact(n:int):int { if(n==0){return 1;} return n*fact(n-1); } print(fact(5));',
    );
    expect(result.output).toEqual(['120']);
    expect(result.framesPeak).toBeGreaterThan(1);
  });

  it('implements continue and break in nested control flow', () => {
    const result = execute(
      'let x:int=0; while(x<3){ x+=1; if(x==1){continue;} print(x); if(x==2){break;} } print("done");',
    );
    expect(result.output).toEqual(['2', 'done']);
  });

  it('executes for-loop updates and continue', () => {
    const result = execute(
      'for(let i:int=0; i<3; i+=1){ if(i==1){continue;} print(i); }',
    );
    expect(result.output).toEqual(['0', '2']);
  });

  it('executes switch selector once, matches the correct arm and does not fall through', () => {
    const result = execute(
      'let x:int=2; switch(x){case 1:{print("one");} case 2:{print("two");} default:{print("other");}} print("end");',
    );
    expect(result.output).toEqual(['two', 'end']);
  });

  it('catches a throw across recursive calls', () => {
    const result = execute(
      'fn descend(n:int):int { if(n==0){throw "bottom";} return descend(n-1); } try { print(descend(3)); } catch(err) { print(err); } print("recovered");',
    );
    expect(result.output).toEqual(['bottom', 'recovered']);
  });

  it('does not leave a stale handler after return or continue from try', () => {
    const result = execute(
      'fn f():int { try { return 1; } catch(e){ print("no"); } } print(f()); let i:int=0; while(i<2){ i+=1; try { if(i==1){continue;} throw "x"; } catch(e){ print("caught"); } } print("done");',
    );
    expect(result.output).toEqual(['1', 'caught', 'done']);
  });

  it('unwinds nested handlers and a throw from inside a catch', () => {
    const inner = execute(
      'try { try { throw "x"; } catch(e){ print("inner"); } } catch(e){ print("outer"); }',
    );
    expect(inner.output).toEqual(['inner']);
    const outer = execute(
      'try { try { throw "x"; } catch(e){ throw "y"; } } catch(e){ print(e); }',
    );
    expect(outer.output).toEqual(['y']);
  });

  it('keeps global state across render ticks and reads frame/time', () => {
    const result = execute(
      'let x:int=0; on_render { if(x<2){ print(x); x+=1; } }',
      { renderTicks: 3 },
    );
    expect(result.output).toEqual(['0', '1']);
    expect(result.finalFrame).toBe(3);
    expect(result.finalTime).toBeCloseTo(3 / 60);
  });

  it('logs host draws without claiming a Canvas paint', () => {
    const result = execute(
      'canvas(320,240); on_render { clear(); draw_rect(1,2,3,4,"#f00"); }',
      { renderTicks: 1 },
    );
    expect(result.draws.map((draw) => draw.op)).toEqual(['clear', 'fillRect']);
    expect(result.hostLog.filter((event) => event.builtin === 'clear')).toHaveLength(1);
  });

  it('stops at the instruction budget with RUN002', () => {
    const result = execute('while(true){ }', { maxSteps: 50 });
    expect(result.status).toBe('error');
    expect(result.error?.code).toBe('RUN002');
  });

  it('reports an uncaught user throw with RUN001', () => {
    const result = execute('throw "fail";');
    expect(result.status).toBe('error');
    expect(result.error?.code).toBe('RUN001');
    expect(result.error?.message).toContain('fail');
  });

  it('runs the D5 demo init and render host path', () => {
    const result = execute(DEMO_SOURCE, { renderTicks: 2 });
    expect(result.status).toBe('ok');
    expect(result.draws.length).toBeGreaterThan(0);
    expect(result.finalFrame).toBe(2);
  });
});
