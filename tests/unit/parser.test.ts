import { describe, expect, it } from 'vitest';
import { lex } from '../../core/lexer/lexer.ts';
import { parse } from '../../core/parsers/recursiveDescent.ts';
import { collectTokenIds } from '../../core/parsers/cst.ts';
import { DEMO_SOURCE, EXAMPLES } from '../../ui/editor/samples.ts';
import type { Expression, Program, VarDecl } from '../../core/ast/nodes.ts';

function parseSource(source: string) {
  const lexed = lex(source);
  return { lexed, parsed: parse(lexed, source) };
}

function firstVar(program: Program): VarDecl {
  const item = program.items.find((candidate) => candidate.kind === 'VarDecl');
  if (!item || item.kind !== 'VarDecl') throw new Error('no VarDecl in program');
  return item;
}

function expressionOf(program: Program): Expression {
  return firstVar(program).init;
}

function tokensConsumedExactlyOnce(source: string): void {
  const { lexed, parsed } = parseSource(source);
  const ids = collectTokenIds(parsed.cst);
  expect(new Set(ids).size).toBe(ids.length);
  expect(ids.sort()).toEqual(lexed.tokens.map((token) => token.id).sort());
  expect(parsed.tokensConsumed).toBe(lexed.tokens.length);
}

describe('recursive-descent parser — valid programs', () => {
  it('parses every demo program and consumes every token exactly once', () => {
    for (const example of EXAMPLES) {
      const { parsed } = parseSource(example.source);
      expect({ id: example.id, diagnostics: parsed.diagnostics }).toEqual({
        id: example.id,
        diagnostics: [],
      });
      expect(parsed.status).toBe('ok');
      tokensConsumedExactlyOnce(example.source);
    }
  });

  it('parses functions, if/else-if, loops, switch and try/catch', () => {
    const source = `fn add(a : int, b : int) : int {
  if (a > b) { return a; } else if (a == b) { return 0; } else { return b; }
}
let i : int = 0;
while (i < 3) { i += 1; if (i == 2) { continue; } }
for (let k : int = 0; k < 4; k += 1) { print(k); }
switch (i) {
  case 1: { print("one"); }
  case -2: { print("minus two"); }
  default: { print("other"); }
}
try { throw "boom"; } catch (err) { print(err); }
`;
    const { parsed } = parseSource(source);
    expect(parsed.diagnostics).toEqual([]);
    expect(parsed.status).toBe('ok');
    expect(parsed.ast.items.map((item) => item.kind)).toEqual([
      'FunctionDecl', 'VarDecl', 'While', 'For', 'Switch', 'TryCatch',
    ]);
    const fn = parsed.ast.items[0];
    expect(fn.kind).toBe('FunctionDecl');
    if (fn.kind === 'FunctionDecl') {
      expect(fn.params).toHaveLength(2);
      expect(fn.returnType).toBe('int');
      expect(fn.body.statements[0].kind).toBe('If');
    }
    tokensConsumedExactlyOnce(source);
  });

  it('builds left-associative additive trees (10 - 5 - 2)', () => {
    const { parsed } = parseSource('let a : int = 10 - 5 - 2;');
    const expression = expressionOf(parsed.ast);
    expect(expression.kind).toBe('Binary');
    if (expression.kind === 'Binary') {
      expect(expression.op).toBe('-');
      expect(expression.left.kind).toBe('Binary');
      expect(expression.right).toMatchObject({ kind: 'Literal', value: 2 });
      if (expression.left.kind === 'Binary') {
        expect(expression.left.left).toMatchObject({ kind: 'Literal', value: 10 });
        expect(expression.left.right).toMatchObject({ kind: 'Literal', value: 5 });
      }
    }
  });

  it('gives multiplication higher precedence (1 + 2 * 3)', () => {
    const { parsed } = parseSource('let a : int = 1 + 2 * 3;');
    const expression = expressionOf(parsed.ast);
    expect(expression.kind).toBe('Binary');
    if (expression.kind === 'Binary') {
      expect(expression.op).toBe('+');
      expect(expression.right.kind).toBe('Binary');
      if (expression.right.kind === 'Binary') {
        expect(expression.right.op).toBe('*');
      }
    }
  });

  it('parses calls, color functions and readonly assignment', () => {
    const source = `let c : color = rgba(255, 120, 0, 0.5);
print(c);
draw_rect(1, 2, 3, 4, rgb(0, 0, 0));
frame += 1;
`;
    const { parsed } = parseSource(source);
    expect(parsed.diagnostics).toEqual([]);
    const items = parsed.ast.items;
    expect(items.map((item) => item.kind)).toEqual([
      'VarDecl', 'CallStmt', 'CallStmt', 'Assign',
    ]);
  });

  it('accepts an empty program and an empty block', () => {
    expect(parseSource('').parsed.status).toBe('ok');
    expect(parseSource('on_render { }').parsed.status).toBe('ok');
    expect(parseSource('fn f() { }').parsed.status).toBe('ok');
  });

  it('keeps CST and AST distinct', () => {
    const { parsed } = parseSource(DEMO_SOURCE);
    expect(parsed.cst.rule).toBe('Program');
    expect(parsed.cstNodeCount).toBeGreaterThan(parsed.astNodeCount);
    expect(parsed.ast.kind).toBe('Program');
  });
});

describe('recursive-descent parser — errors and recovery', () => {
  it('reports a missing semicolon but continues with the next statement', () => {
    const { parsed } = parseSource('let x : int = 1 print(x);');
    expect(parsed.diagnostics.map((d) => d.code)).toContain('SYN001');
    expect(parsed.ast.items.map((item) => item.kind)).toEqual(['VarDecl', 'CallStmt']);
    tokensConsumedExactlyOnce('let x : int = 1 print(x);');
  });

  it('reports missing ")" and still closes the block', () => {
    const { parsed } = parseSource('if (x > 1 { print(x); }');
    expect(parsed.diagnostics.map((d) => d.code)).toContain('SYN001');
    expect(parsed.status).toBe('error');
  });

  it('reports a missing closing brace at EOF', () => {
    const { parsed } = parseSource('on_render { clear();');
    expect(parsed.diagnostics.map((d) => d.code)).toContain('SYN001');
    expect(parsed.diagnostics[0].message).toMatch(/closing "}"/);
  });

  it('reports a bad type as a syntax error, not a type error', () => {
    const { parsed } = parseSource('let x : banana = 1;');
    expect(parsed.diagnostics.map((d) => d.code)).toEqual(['SYN002']);
    expect(parsed.diagnostics.every((d) => d.phase === 'syntax')).toBe(true);
  });

  it('rejects nested functions and nested on_render', () => {
    const nestedFn = parseSource('fn outer() { fn inner() { } }').parsed;
    expect(nestedFn.diagnostics.map((d) => d.code)).toContain('SYN004');
    const nestedRender = parseSource('fn outer() { on_render { } }').parsed;
    expect(nestedRender.diagnostics.map((d) => d.code)).toContain('SYN004');
  });

  it('rejects chained assignment', () => {
    const { parsed } = parseSource('x = y = 3;');
    expect(parsed.diagnostics.map((d) => d.code)).toContain('SYN003');
    expect(parsed.diagnostics[0].message).toMatch(/Chained assignment/);
  });

  it('reports a missing catch block', () => {
    const { parsed } = parseSource('try { print(1); }');
    expect(parsed.diagnostics.map((d) => d.code)).toContain('SYN006');
  });

  it('reports malformed switch labels', () => {
    const { parsed } = parseSource('switch (x) { case flag: { } }');
    expect(parsed.diagnostics.map((d) => d.code)).toContain('SYN006');
  });

  it('reports a missing expression after "="', () => {
    const { parsed } = parseSource('x = ;');
    expect(parsed.diagnostics.map((d) => d.code)).toContain('SYN002');
  });

  it('collects multiple independent errors and terminates', () => {
    const { parsed } = parseSource('let x : banana = ;\nif (1 { }\nfn f() { fn g() { } }\n');
    expect(parsed.diagnostics.length).toBeGreaterThanOrEqual(3);
    expect(parsed.diagnostics.every((d) => d.phase === 'syntax')).toBe(true);
    expect(parsed.tokensConsumed).toBe(lex('let x : banana = ;\nif (1 { }\nfn f() { fn g() { } }\n').tokens.length);
  });

  it('never reports a fake success when syntax errors exist', () => {
    const { parsed } = parseSource('let x : int = ;');
    expect(parsed.status).toBe('error');
    expect(parsed.diagnostics.length).toBeGreaterThan(0);
  });
});
