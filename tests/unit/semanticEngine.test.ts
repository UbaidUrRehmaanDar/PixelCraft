import { describe, expect, it } from 'vitest';
import { lex } from '../../core/lexer/lexer.ts';
import { parse } from '../../core/parsers/recursiveDescent.ts';
import { analyze } from '../../core/semantic/analyzer.ts';
import { evaluateBinarySdd } from '../../core/semantic/binarySdd.ts';
import { binaryResult, type SemanticType } from '../../core/semantic/types.ts';
import { DEMO_SOURCE } from '../../ui/editor/samples.ts';

function run(source: string) {
  const lexed = lex(source);
  const parsed = parse(lexed, source);
  expect(parsed.diagnostics.filter((diagnostic) => diagnostic.severity === 'error')).toEqual([]);
  return analyze(parsed.ast);
}

function codes(source: string): string[] {
  return run(source).diagnostics.map((diagnostic) => diagnostic.code);
}

describe('semantic analyzer: valid programs and evidence', () => {
  it('annotates every AST node and resolves every reference for D5', () => {
    const result = run(DEMO_SOURCE);
    expect(result.status).toBe('ok');
    expect(result.stats.nodeCount).toBe(result.stats.annotationCount);
    expect(result.sdd).toHaveLength(result.stats.nodeCount);
    expect(result.typedAst.kind).toBe('Program');
    expect(result.symbols.map((symbol) => symbol.name).sort()).toEqual(['speed', 'x']);
    expect(result.frames).toHaveLength(1);
    expect(result.frames[0].kind).toBe('render');
    expect(result.frames[0].globals.map((slot) => slot.name).sort()).toEqual(['speed', 'x']);
    expect(result.frames[0].note).toMatch(/fresh render frame/);
    for (const binding of result.bindings) {
      expect(binding.symbolId).toMatch(/^sym:/);
    }
  });

  it('resolves a shadowing initializer to the outer symbol and keeps two IDs', () => {
    const result = run('let x:int=7; { let x:int=x+1; print(x); } print(x);');
    expect(result.status).toBe('ok');
    const [outer, inner] = result.symbols;
    expect(outer.id).not.toBe(inner.id);
    expect(outer.scopeId).not.toBe(inner.scopeId);
    const initUse = result.bindings.find(
      (binding) => binding.kind === 'use' && binding.name === 'x' && binding.span.start === 25,
    );
    expect(initUse?.symbolId).toBe(outer.id);
    const innerUse = result.bindings.find(
      (binding) => binding.kind === 'use' && binding.name === 'x' && binding.span.start === 36,
    );
    expect(innerUse?.symbolId).toBe(inner.id);
  });

  it('supports direct recursion and a complete return path', () => {
    const result = run(
      'fn fact(n:int):int { if(n==0){return 1;} return n*fact(n-1); } print(fact(5));',
    );
    expect(result.status).toBe('ok');
    expect(result.completion[0]).toMatchObject({
      name: 'fact',
      missingReturn: false,
      returnType: 'int',
    });
    const frame = result.frames[0];
    expect(frame.params.map((param) => param.name)).toEqual(['n']);
    expect(frame.freshPerCall).toBe(true);
  });

  it('normalizes a valid color literal and records the SDD value', () => {
    const result = run('let c:color="#F00"; draw_rect(1,2,3,4,c); print(2+3);');
    expect(result.status).toBe('ok');
    const color = [...result.annotations.values()].find(
      (annotation) => annotation.normalizedColor !== undefined,
    );
    expect(color?.normalizedColor).toBe('#ff0000');
    const sum = [...result.annotations.values()].find(
      (annotation) => annotation.nodeKind === 'Binary' && annotation.constantValue === 5,
    );
    expect(sum?.sdd.synthesized.value).toBe('5');
    expect(sum?.sdd.synthesized.place).toBe('literal');
  });

  it('accepts every built-in signature with valid arguments', () => {
    const result = run(`canvas(800, 600);
draw_rect(1, 2, 3, 4, "#fff");
draw_circle(1, 2, 3, "#ffffff");
draw_line(1, 2, 3, 4, "#ffffffff");
draw_pixel(1, 2, "#f00");
draw_text("hi", 1, 2, "#f00");
clear();
print(3.5);
let a:color=rgb(1,2,3);
let b:color=rgba(1,2,3,0.5);
print(a); print(b);`);
    expect(result.status).toBe('ok');
    expect(result.diagnostics).toEqual([]);
  });

  it('leaves every identifier annotation with a resolved symbol ID', () => {
    const result = run(DEMO_SOURCE);
    for (const annotation of result.annotations.values()) {
      if (annotation.nodeKind === 'Identifier') {
        expect(annotation.symbolId).toMatch(/^sym:/);
        expect(annotation.type).not.toBe('error');
      }
    }
  });

  it('links activation frames to lexical scopes but not to offsets', () => {
    const result = run('fn f(a:int):int { let b:int=a+1; return b; } print(f(2));');
    const frame = result.frames[0];
    expect(frame.params.map((slot) => slot.name)).toEqual(['a']);
    expect(frame.locals.map((slot) => slot.name)).toEqual(['b']);
    expect(result.activation.note).toMatch(/slot offsets.*finalized/i);
    expect(result.activation.note).toMatch(/Static conceptual layout/);
  });
});

describe('semantic diagnostics', () => {
  it.each([
    ['SEM001', 'print(x);'],
    ['SEM002', 'missing();'],
    ['SEM003', 'let x:int=1; let x:int=2;'],
    ['SEM004', 'fn f():void{} fn f():void{}'],
    ['SEM005', 'fn f(a:int,a:int):int{return a;}'],
    ['SEM006', 'let f:int=1; f();'],
    ['SEM007', 'fn f():void{} let x:int=f;'],
    ['SEM008', 'const x:int=1; x=2;'],
    ['SEM009', 'frame=3;'],
    ['SEM010', 'fn f():void{} f=3;'],
    ['SEM011', 'fn f(a:int):int{return a;} f(1,2);'],
    ['SEM012', 'fn f(a:int):int{return a;} f(1.5);'],
    ['SEM013', 'let w:int=800; canvas(w,600);'],
    ['SEM014', 'let c:color=rgb(300,0,0); print(c);'],
    ['SEM015', 'let c:color=rgba(0,0,0,2); print(c);'],
    ['SEM016', 'print(x); let x:int=1;'],
  ])('reports %s', (code, source) => {
    expect(codes(source)).toContain(code);
  });

  it.each([
    ['TYP001', 'let x:int="no";'],
    ['TYP002', 'let x:int=1+"a";'],
    ['TYP003', 'let x:bool=-true;'],
    ['TYP004', 'if(1){print(1);}'],
    ['TYP005', 'let c:color="#ff00";'],
    ['TYP006', 'fn f():int{return "x";}'],
    ['TYP007', 'fn f():void{} let x:int=f();'],
    ['TYP008', 'fn f():void{} print(f());'],
    ['TYP009', 'let x:int=5/2;'],
    ['TYP010', 'let x:float=5/(2-2);'],
  ])('reports %s', (code, source) => {
    expect(codes(source)).toContain(code);
  });

  it.each([
    ['CTL001', 'fn f():int{ }'],
    ['CTL002', 'return;'],
    ['CTL003', 'on_render { return; }'],
    ['CTL004', 'fn f():int{return;}'],
    ['CTL005', 'fn f():void{return 1;}'],
    ['CTL006', 'break;'],
    ['CTL007', 'continue;'],
    ['CTL008', 'on_render{} on_render{}'],
    ['CTL009', 'fn f():void{canvas(800,600);} f();'],
    ['CTL011', 'switch(1){case 1:{print(1);} case 1:{print(2);}}'],
    ['CTL012', 'switch(1){case "x":{print(1);}}'],
    ['CTL013', 'throw 2;'],
    ['CTL014', 'switch(1){}'],
  ])('reports %s', (code, source) => {
    expect(codes(source)).toContain(code);
  });

  it('reports CTL010 as a warning and still checks the unreachable code', () => {
    const result = run('fn f():int { return 1; print("bad"); }');
    expect(result.status).toBe('ok');
    const warning = result.diagnostics.find((diagnostic) => diagnostic.code === 'CTL010');
    expect(warning?.severity).toBe('warning');
    const printCall = [...result.annotations.values()].find(
      (annotation) => annotation.nodeKind === 'Call' && annotation.rule === 'Call',
    );
    expect(printCall).toBeDefined();
  });

  it('does not require a return after a try that always returns without a call', () => {
    const result = run('fn f():int { try { return 1; } catch (e) { print(e); } }');
    expect(result.diagnostics.map((diagnostic) => diagnostic.code)).not.toContain('CTL001');
  });

  it('keeps catch bindings in the catch body only', () => {
    const result = run('try { throw "x"; } catch (err) { print(err); } print(err);');
    expect(result.diagnostics.map((diagnostic) => diagnostic.code)).toContain('SEM001');
    expect(result.bindings.some((binding) => binding.name === 'err')).toBe(true);
  });

  it('checks duplicate switch labels after decoding 0 and -0', () => {
    const result = run('switch(0){case 0:{print(1);} case -0:{print(2);}}');
    expect(result.diagnostics.map((diagnostic) => diagnostic.code)).toContain('CTL011');
  });

  it('reports the static-zero divisor even in unreachable code', () => {
    const result = run('fn f():int { return 1; let x:float=5/(2-2); return 2; }');
    expect(result.diagnostics.map((diagnostic) => diagnostic.code)).toContain('TYP010');
  });

  it('does not propagate user const values during literal-only zero checking', () => {
    const result = run('const k:int=0; let v:float=5/k;');
    expect(result.diagnostics.map((diagnostic) => diagnostic.code)).not.toContain('TYP010');
  });
});

describe('type operator matrix', () => {
  const types: SemanticType[] = ['int', 'float', 'string', 'bool', 'color'];
  const operators = ['+', '-', '*', '/', '%', '==', '!=', '<', '<=', '>', '>=', '&&', '||'];
  it('returns a defined type or error for every operand pair', () => {
    for (const op of operators) {
      for (const left of types) {
        for (const right of types) {
          expect(['int', 'float', 'string', 'bool', 'color', 'error']).toContain(
            binaryResult(op, left, right),
          );
        }
      }
    }
  });

  it('matches the language matrix on representative pairs', () => {
    expect(binaryResult('+', 'int', 'int')).toBe('int');
    expect(binaryResult('+', 'int', 'float')).toBe('float');
    expect(binaryResult('+', 'string', 'string')).toBe('string');
    expect(binaryResult('/', 'int', 'int')).toBe('float');
    expect(binaryResult('%', 'int', 'int')).toBe('int');
    expect(binaryResult('%', 'float', 'int')).toBe('error');
    expect(binaryResult('==', 'color', 'color')).toBe('error');
    expect(binaryResult('==', 'bool', 'bool')).toBe('bool');
    expect(binaryResult('&&', 'int', 'int')).toBe('error');
  });
});

describe('binary-to-decimal SDD lab', () => {
  it('computes 1011 -> 11 with intermediate values', () => {
    const result = evaluateBinarySdd('1011');
    expect(result.status).toBe('ok');
    expect(result.decimal).toBe('11');
    expect(result.steps.map((step) => step.value)).toEqual(['1', '2', '5', '11']);
  });

  it('rejects non-binary input and keeps output exact for a long value', () => {
    expect(evaluateBinarySdd('102').status).toBe('error');
    const result = evaluateBinarySdd('1'.repeat(80));
    expect(result.status).toBe('ok');
    expect(result.decimal).toBe((BigInt(2) ** BigInt(80) - BigInt(1)).toString());
  });
});
