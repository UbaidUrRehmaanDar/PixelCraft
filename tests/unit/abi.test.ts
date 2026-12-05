import { readFileSync } from 'node:fs';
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
import { ALLOCATABLE_REGISTERS, RESERVED_REGISTER, RETURN_REGISTER } from '../../core/target/model.ts';
import { EXAMPLES } from '../../ui/editor/samples.ts';

/**
 * The approved ABI (doc/isa.md §1, ruling Q1): R0 carries return values and is
 * never a temp; R1–R3 are allocatable and callee-saved (per-frame bank); R4–R6
 * are scratch; R7 is the reserved frame pointer and never a data register.
 * These tests exist so the convention cannot drift back silently.
 */

function pipeline(source: string, registers: 1 | 2 | 3 = 3) {
  const parsed = parse(lex(source), source);
  const semantic = analyze(parsed.ast);
  expect(semantic.status, 'test source must be semantically valid').toBe('ok');
  const generation = generateTac(semantic);
  const optimized = optimize(generation.program);
  const target = analyzeTarget(optimized.optimized, { allocatableRegisters: registers });
  const emit = emitAssembly(optimized.optimized, target);
  const assembled = assemble(emit.text);
  return { target, emit, assembled };
}

function executeJs(module: string): string[] {
  const factory = new Function(`${module}; return globalThis.PixelCraftCreateProgram;`) as () => (
    host: unknown,
  ) => { run: (options?: { renderTicks?: number; maxSteps?: number }) => { output: string[] } };
  const output: string[] = [];
  const host = {
    invoke(name: string, args: Array<number | string | boolean>) {
      if (name === 'print') {
        output.push(String(args[0]));
        return undefined;
      }
      return undefined;
    },
    draw() {},
    event() {},
  };
  factory()(host).run({ renderTicks: 0, maxSteps: 50_000 });
  return output;
}

const CORPUS: Array<{ name: string; source: string }> = [
  ...EXAMPLES.map((example) => ({ name: example.id, source: example.source })),
  { name: 'fold-type', source: 'let x:int=10+5*2; let h:float=7/2; print(x); print(h);' },
  { name: 'six-params', source: 'fn sum6(a:int,b:int,c:int,d:int,e:int,f:int):int { return a+b+c+d+e+f; } let base:int=1; print(sum6(base,base+1,base+2,base+3,base+4,base+5));' },
  { name: 'strings', source: 'let s:string="a"+"b"; print(s);' },
  { name: 'bool', source: 'let b:bool=1<2; if (b) { print("yes"); }' },
];

describe('approved register convention', () => {
  it('allocates only R1–R3 and never R0 or R7', () => {
    expect(ALLOCATABLE_REGISTERS).toEqual(['R1', 'R2', 'R3']);
    expect(RETURN_REGISTER).toBe('R0');
    expect(RESERVED_REGISTER).toBe('R7');
    for (const entry of CORPUS) {
      const { target } = pipeline(entry.source);
      for (const allocation of target.allocations) {
        for (const location of Object.values(allocation.assignments)) {
          if (location.kind !== 'register') continue;
          expect(location.register, `${entry.name}: ${location.register} used as a temp`).not.toBe('R0');
          expect(location.register, `${entry.name}: reserved register used`).not.toBe('R7');
          expect(ALLOCATABLE_REGISTERS).toContain(location.register);
        }
      }
    }
  });

  it('materialises the return value in R0 and never writes R0 from a call', () => {
    for (const entry of CORPUS) {
      const { emit } = pipeline(entry.source);
      for (const line of emit.text.split('\n')) {
        const ret = /^\s+RET\s+(\S+)/.exec(line);
        if (ret) expect(ret[1], `${entry.name}: RET must name R0`).toBe('R0');
        const call = /^\s+CALL\s+(R\d+),/.exec(line);
        if (call) expect(call[1], `${entry.name}: CALL must not write R0`).not.toBe('R0');
        expect(line, `${entry.name}: R7 is reserved`).not.toMatch(/\bR7\b/);
      }
    }
  });

  it('keeps a live value across a call (callee-saved R1–R3)', () => {
    const source =
      'fn bump(n:int):int { return n+1; }\n' +
      'let a:int=2;\n' +
      'let b:int=a*3;\n' +
      'print(bump(4));\n' +
      'print(b);\n';
    const { assembled } = pipeline(source);
    expect(assembled.status).toBe('ok');
    expect(assembled.program).not.toBeNull();
    if (!assembled.program) return;
    // The caller's value survives the call, and the callee's result is correct.
    expect(runAssembly(assembled.program).output).toEqual(['5', '6']);
    const javascript = emitJavaScript(assembled.program);
    expect(javascript.status).toBe('ok');
    expect(executeJs(javascript.source)).toEqual(['5', '6']);
    // Structurally: every frame owns its register bank, which is what makes
    // R1–R3 callee-saved.
    expect(javascript.source).toMatch(/function makeFrame[\s\S]{0,300}r: new Array\(8\)/);
  });
});

describe('verifier enforces the convention', () => {
  const header = [
    '.pcasm 1',
    '.canvas 10 10',
    '.globals 0',
    '.entry main',
    '.render none',
    '.const c0 int 1',
    '',
    '.func main params=0 slots=0 ret=void',
  ];
  const footer = ['  RETV', '.end', ''];

  const verify = (body: string[]) => assemble([...header, ...body, ...footer].join('\n'));

  it('rejects R7 as a data register', () => {
    const result = verify(['  LDI R7, c0', '  HOSTV print, [R7]']);
    expect(result.status).toBe('error');
    expect(result.diagnostics.map((entry) => entry.code)).toContain('ASM008');
    expect(result.diagnostics.some((entry) => /R7 is the reserved frame pointer/.test(entry.message))).toBe(true);
  });

  it('rejects a RET that does not name R0', () => {
    const result = assemble(
      [
        '.pcasm 1',
        '.canvas 10 10',
        '.globals 0',
        '.entry main',
        '.render none',
        '.const c0 int 1',
        '',
        '.func main params=0 slots=0 ret=int',
        '  LDI R1, c0',
        '  RET R1',
        '.end',
        '',
      ].join('\n'),
    );
    expect(result.status).toBe('error');
    expect(result.diagnostics.some((entry) => /RET must name R0/.test(entry.message))).toBe(true);
  });

  it('rejects a call that writes R0', () => {
    const result = assemble(
      [
        '.pcasm 1',
        '.canvas 10 10',
        '.globals 0',
        '.entry main',
        '.render none',
        '.const c0 int 1',
        '',
        '.func main params=0 slots=0 ret=void',
        '  LDI R1, c0',
        '  CALL R0, helper, [R1]',
        '  RETV',
        '.end',
        '',
        '.func helper params=1 slots=1 ret=int',
        '  .param 0 int',
        '  LDS R1, S0',
        '  MOV R0, R1',
        '  RET R0',
        '.end',
        '',
      ].join('\n'),
    );
    expect(result.status).toBe('error');
    expect(result.diagnostics.some((entry) => /must not write R0/.test(entry.message))).toBe(true);
  });
});

describe('assembly-only JavaScript backend', () => {
  it('imports nothing from the AST, TAC or semantic layers', () => {
    const source = readFileSync('core/target/jsgen.ts', 'utf8');
    const specifiers = [...source.matchAll(/from\s+'([^']+)'/g)].map((match) => match[1]);
    expect(specifiers.length).toBeGreaterThan(0);
    for (const specifier of specifiers) {
      expect(specifier, `jsgen must not import ${specifier}`).not.toMatch(
        /(^|\/)\.\.\/(ast|icg|semantic)\//,
      );
      expect(specifier).not.toMatch(/recursiveDescent|tac\.ts|generate\.ts|analyzer\.ts/);
    }
    // The one data input is the assembled program.
    expect(specifiers).toContain('./asmModel.ts');
  });
});

describe('generated JavaScript is readable, not minified', () => {
  it('carries a provenance header, one statement per line, and no very long line', () => {
    const { assembled } = pipeline('let x:int=1+2; print(x);');
    expect(assembled.program).not.toBeNull();
    if (!assembled.program) return;
    const javascript = emitJavaScript(assembled.program);
    expect(javascript.status).toBe('ok');
    const lines = javascript.source.split('\n');

    expect(javascript.source.startsWith('// PixelCraft generated program')).toBe(true);
    expect(lines.length).toBeGreaterThan(100);
    const longest = Math.max(...lines.map((line) => line.length));
    expect(longest, 'a single minified line would exceed this').toBeLessThanOrEqual(200);

    // Real structure survives: a dispatcher per instruction and named helpers.
    for (const marker of ['switch (f.fn', 'function makeFrame', 'function pushFrame', 'function fault']) {
      expect(javascript.source).toContain(marker);
    }
    expect(javascript.metadata.assemblyTextHash).toBe(assembled.program.textHash);
  });
});
