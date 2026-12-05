#!/usr/bin/env tsx
/**
 * PixelCraft CLI — same core APIs as the browser Studio.
 *
 * Current gate: G12. The full pipeline through verified assembly-derived
 * JavaScript, deterministic Node execution (--run-ticks) and offline HTML
 * export is real. Browser execution uses the isolated worker runtime.
 */
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { DEFAULT_LIMITS } from '../core/common/limits.ts';
import type { Diagnostic } from '../core/common/diagnostic.ts';
import { lex } from '../core/lexer/lexer.ts';
import { parse } from '../core/parsers/recursiveDescent.ts';
import { analyze } from '../core/semantic/analyzer.ts';
import type { SemanticResult } from '../core/semantic/model.ts';
import { generateTac } from '../core/icg/generate.ts';
import { buildCfg } from '../core/icg/cfg.ts';
import { formatTac } from '../core/icg/tac.ts';
import { optimize } from '../core/optimize/index.ts';
import { analyzeTarget } from '../core/target/analyze.ts';
import { emitAssembly } from '../core/target/asm.ts';
import { assemble } from '../core/target/assembler.ts';
import { runAssembly } from '../core/target/vm.ts';
import { emitJavaScript } from '../core/target/jsgen.ts';
import { buildStandaloneHtml } from '../core/runtime/standalone.ts';
import { runGeneratedJavascript } from '../core/runtime/nodeRunner.ts';

const VERSION = '0.1.0';

interface Options {
  file: string | null;
  subTarget: string | null;
  output: string | null;
  noOpt: boolean;
  tokens: boolean;
  ast: boolean;
  symbols: boolean;
  tac: boolean;
  target: boolean;
  registers: number;
  asm: boolean;
  js: boolean;
  html: boolean;
  runTicks: number | null;
  trace: boolean;
  json: boolean;
  help: boolean;
  version: boolean;
}

const HELP = `PixelCraft Compiler Studio CLI ${VERSION}

Usage:
  npm run compile -- <file.pxl> [options]
  npm run compile -- assemble <file.pasm>
  npm run compile -- translate <file.pasm> [-o out.js]

Options:
  --tokens        print the token table
  --ast           print the AST as JSON
  --symbols       print the scoped symbol table
  --tac           print typed three-address code and CFG summary
  --target        print liveness/allocation/frame summary
  --registers N   allocatable target registers (1-4, default 4)
  --asm           print emitted PCASM assembly and assembler status
  --js            print generated JavaScript from verified assembly
  --html          write a self-contained offline HTML program (requires -o FILE)
  --run-ticks N   execute generated JavaScript deterministically for N render ticks
  --no-opt        disable optional optimizations; semantic validation still runs
  --trace         include algorithm step traces
  --json          structured JSON output
  -o, --out FILE  write TAC, PCASM with --asm, JavaScript with --js, or HTML with --html
  -h, --help      show this help
  -v, --version   show the version

Current gate: G12. Lexer, parser, semantics, TAC/CFG, optimization, target
analysis, PCASM assembly/verifier, reference VM, assembly-derived JavaScript,
deterministic execution and offline standalone HTML export run for real, with
the diagnostic/evidence dashboard in the Studio.`;

function parseArgs(argv: string[]): Options {
  const options: Options = {
    file: null,
    subTarget: null,
    output: null,
    noOpt: false,
    tokens: false,
    ast: false,
    symbols: false,
    tac: false,
    target: false,
    registers: 4,
    asm: false,
    js: false,
    html: false,
    runTicks: null,
    trace: false,
    json: false,
    help: false,
    version: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    switch (arg) {
      case '-h':
      case '--help':
        options.help = true;
        break;
      case '-v':
      case '--version':
        options.version = true;
        break;
      case '-o':
      case '--out':
        options.output = argv[i + 1] ?? null;
        i += 1;
        break;
      case '--no-opt':
        options.noOpt = true;
        break;
      case '--tokens':
        options.tokens = true;
        break;
      case '--ast':
        options.ast = true;
        break;
      case '--symbols':
        options.symbols = true;
        break;
      case '--tac':
        options.tac = true;
        break;
      case '--target':
        options.target = true;
        break;
      case '--registers': {
        const value = Number(argv[i + 1]);
        if (!Number.isInteger(value) || value < 1 || value > 3) {
          throw new Error('--registers expects an integer from 1 to 3 (R1–R3 are allocatable; R0 is the return register).');
        }
        options.registers = value;
        i += 1;
        break;
      }
      case '--asm':
        options.asm = true;
        break;
      case '--js':
        options.js = true;
        break;
      case '--html':
        options.html = true;
        break;
      case '--run-ticks': {
        const value = Number(argv[i + 1]);
        if (!Number.isInteger(value) || value < 0 || value > 10_000) {
          throw new Error('--run-ticks expects an integer from 0 to 10000.');
        }
        options.runTicks = value;
        i += 1;
        break;
      }
      case '--trace':
        options.trace = true;
        break;
      case '--json':
        options.json = true;
        break;
      default:
        if (arg.startsWith('-')) throw new Error(`Unknown option: ${arg}`);
        if (!options.file) {
          options.file = arg;
        } else if (options.file === 'assemble' || options.file === 'translate') {
          if (options.subTarget) throw new Error('Only one assembly file may be given.');
          options.subTarget = arg;
        } else {
          throw new Error('Only one source file may be compiled at a time.');
        }
        break;
    }
  }
  return options;
}

function printDiagnostics(diagnostics: readonly Diagnostic[]): void {
  for (const diagnostic of diagnostics) {
    const location = diagnostic.span
      ? `${diagnostic.span.line}:${diagnostic.span.col}`
      : '-';
    console.error(
      `${diagnostic.code} ${location} [${diagnostic.phase}/${diagnostic.severity}] ${diagnostic.message}`,
    );
    if (diagnostic.hint) console.error(`  hint: ${diagnostic.hint}`);
    for (const related of diagnostic.related ?? []) {
      console.error(`  related ${related.span.line}:${related.span.col}: ${related.message}`);
    }
  }
}

function printSymbols(semantic: SemanticResult): void {
  console.log('ID       NAME            KIND        TYPE     SCOPE      DEPTH MUT  USES DECLARED');
  for (const symbol of semantic.symbols) {
    console.log(
      [
        symbol.id.padEnd(8),
        symbol.name.padEnd(15),
        symbol.kind.padEnd(11),
        symbol.type.padEnd(8),
        symbol.scopeId.padEnd(10),
        String(symbol.depth).padEnd(5),
        (symbol.mutable ? 'yes' : 'no').padEnd(4),
        String(symbol.uses.length).padEnd(4),
        `${symbol.declSpan.line}:${symbol.declSpan.col}`,
      ].join(' '),
    );
  }
  console.log(`scopes: ${semantic.scopes.length}; frames: ${semantic.frames.length}`);
  for (const frame of semantic.frames) {
    console.log(
      `frame ${frame.name}: params=[${frame.params.map((slot) => `${slot.name}:${slot.type}`).join(', ')}] ` +
        `locals=[${frame.locals.map((slot) => `${slot.name}:${slot.type}`).join(', ')}] returns=${frame.returnType}`,
    );
  }
}


function runAssembleCommand(target: string, options: Options): number {
  const path = resolve(target);
  let text: string;
  try {
    const stats = statSync(path);
    if (!stats.isFile()) {
      console.error(`error: not a file: ${target}`);
      return 2;
    }
    if (stats.size > DEFAULT_LIMITS.sourceBytes) {
      console.error(`error: IOF003 assembly is ${stats.size} bytes; limit is ${DEFAULT_LIMITS.sourceBytes}.`);
      return 2;
    }
    text = readFileSync(path, 'utf8');
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    console.error(`error: IOF001 cannot read ${target}${code ? ` (${code})` : ''}`);
    return 2;
  }
  const assembled = assemble(text);
  printDiagnostics(assembled.diagnostics);
  console.error(
    `assemble: status=${assembled.status}, functions=${assembled.stats.functions}, instructions=${assembled.stats.instructions}, ` +
      `constants=${assembled.stats.constants}, labels=${assembled.stats.labels}, globals=${assembled.stats.globals}, verifier=${assembled.verifier.status}.`,
  );
  for (const check of assembled.verifier.checks) {
    console.error(`  rule ${check.rule} ${check.status}: ${check.title} — ${check.detail}`);
  }
  if (options.json) {
    console.log(JSON.stringify({ status: assembled.status, stats: assembled.stats, verifier: assembled.verifier, diagnostics: assembled.diagnostics }, null, 2));
  }
  if (assembled.status !== 'ok' || !assembled.program) return 1;
  if (options.trace) {
    for (const fn of assembled.program.functions) {
      for (const instruction of fn.instructions) {
        console.log(`${fn.name}:${instruction.pc} ${instruction.opcode}${instruction.targetPc !== null ? ` -> ${instruction.targetPc}` : ''} line ${instruction.line}`);
      }
    }
  }
  return 0;
}


function runTranslateCommand(target: string, options: Options): number {
  const path = resolve(target);
  let text: string;
  try {
    const stats = statSync(path);
    if (!stats.isFile()) {
      console.error(`error: not a file: ${target}`);
      return 2;
    }
    if (stats.size > DEFAULT_LIMITS.sourceBytes) {
      console.error(`error: IOF003 assembly is ${stats.size} bytes; limit is ${DEFAULT_LIMITS.sourceBytes}.`);
      return 2;
    }
    text = readFileSync(path, 'utf8');
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    console.error(`error: IOF001 cannot read ${target}${code ? ` (${code})` : ''}`);
    return 2;
  }
  const assembled = assemble(text);
  if (assembled.status !== 'ok' || !assembled.program) {
    printDiagnostics(assembled.diagnostics);
    console.error('assembly verification failed; no JavaScript was generated.');
    return 1;
  }
  const javascript = emitJavaScript(assembled.program);
  if (javascript.status !== 'ok') {
    printDiagnostics(javascript.diagnostics);
    console.error('JavaScript generation failed; no artifact was written.');
    return 1;
  }
  if (options.output) {
    try {
      writeFileSync(resolve(options.output), javascript.source, 'utf8');
      console.error(`wrote ${options.output} (${javascript.metadata.instructionCount} mapped instruction(s))`);
    } catch (error) {
      console.error(`error: IOF001 cannot write ${options.output} (${(error as Error).message}); no artifact was completed.`);
      return 2;
    }
  } else {
    console.log(javascript.source);
  }
  console.error(
    `translate: status=ok, backend=${javascript.metadata.backend}, instructions=${javascript.metadata.instructionCount}, ` +
      `assemblyHash=${javascript.metadata.assemblyTextHash.slice(0, 12)}…, jsHash=${javascript.metadata.sourceHash.slice(0, 12)}…`,
  );
  return 0;
}

function main(argv: string[]): number {
  let options: Options;
  try {
    options = parseArgs(argv);
  } catch (error) {
    console.error(`error: ${(error as Error).message}`);
    console.error('Run with --help for usage.');
    return 2;
  }

  if (options.help || (!options.file && !options.version)) {
    console.log(HELP);
    return options.help || options.version ? 0 : 2;
  }
  if (options.version) {
    console.log(`pixelcraft ${VERSION}`);
    return 0;
  }

  const input = options.file;
  const isAssembly = input === 'assemble' || input === 'translate';
  const target = isAssembly ? options.subTarget : input;
  if (!target) {
    console.error('error: missing input file.');
    return 2;
  }
  if (input === 'assemble') return runAssembleCommand(target, options);
  if (input === 'translate') return runTranslateCommand(target, options);
  const selectedOutputs = [options.asm, options.js, options.html].filter(Boolean).length;
  if (selectedOutputs > 1) {
    console.error('error: choose only one of --asm, --js or --html.');
    return 2;
  }
  if (options.html && !options.output) {
    console.error('error: --html requires -o FILE so no incomplete artifact is printed.');
    return 2;
  }

  const path = resolve(target);
  let source: string;
  try {
    const stats = statSync(path);
    if (!stats.isFile()) {
      console.error(`error: not a file: ${target}`);
      return 2;
    }
    if (stats.size > DEFAULT_LIMITS.sourceBytes) {
      console.error(
        `error: IOF003 source is ${stats.size} bytes; limit is ${DEFAULT_LIMITS.sourceBytes}.`,
      );
      return 2;
    }
    source = readFileSync(path, 'utf8');
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    console.error(`error: IOF001 cannot read ${target}${code ? ` (${code})` : ''}`);
    return 2;
  }

  const lexed = lex(source);
  if (lexed.diagnostics.length > 0) {
    printDiagnostics(lexed.diagnostics);
    console.error(`lexical analysis failed: ${lexed.diagnostics.length} diagnostic(s).`);
    return 1;
  }

  const parsed = parse(lexed, source);
  if (parsed.diagnostics.length > 0) {
    printDiagnostics(parsed.diagnostics);
    console.error(`syntax analysis failed: ${parsed.diagnostics.length} diagnostic(s).`);
    return 1;
  }

  const semantic = analyze(parsed.ast);
  if (options.tokens) {
    for (const token of lexed.tokens) {
      console.log(
        `${token.id} ${token.kind} ${JSON.stringify(token.lexeme)} ${token.span.line}:${token.span.col}`,
      );
    }
  }
  if (options.ast) {
    console.log(JSON.stringify(parsed.ast, null, 2));
  }
  if (options.symbols) {
    printSymbols(semantic);
  }
  if (options.trace) {
    for (const step of semantic.steps) {
      console.log(`${step.event} ${step.title} — ${step.detail}`);
    }
  }

  if (semantic.diagnostics.length > 0) printDiagnostics(semantic.diagnostics);
  if (semantic.status === 'error') {
    console.error(
      `semantic analysis failed: ${semantic.stats.errorCount} error(s), ${semantic.stats.warningCount} warning(s).`,
    );
    return 1;
  }

  const generation = generateTac(semantic);
  const cfg = buildCfg(generation.program);
  const optimization =
    generation.status === 'ok' && cfg.status === 'ok'
      ? optimize(generation.program, {
          enabled: options.noOpt
            ? { 'constant-folding': false, cse: false, 'dead-code': false, peephole: false }
            : undefined,
        })
      : null;
  const targetAnalysis =
    optimization && optimization.status === 'ok'
      ? analyzeTarget(optimization.optimized, {
          allocatableRegisters: options.registers as 1 | 2 | 3,
        })
      : null;
  const emittedAssembly =
    targetAnalysis && targetAnalysis.status === 'ok'
      ? emitAssembly(targetAnalysis.program, targetAnalysis)
      : null;
  const assembled =
    emittedAssembly && emittedAssembly.status === 'ok' ? assemble(emittedAssembly.text) : null;
  const vm =
    assembled?.program
      ? runAssembly(assembled.program, { renderTicks: 2, maxSteps: 20_000 })
      : null;
  const javascript =
    assembled?.program ? emitJavaScript(assembled.program) : null;
  const runtime =
    options.runTicks !== null && javascript && javascript.status === 'ok'
      ? runGeneratedJavascript(javascript, { ticks: options.runTicks, trace: options.trace })
      : null;
  if (runtime) {
    console.log(`runtime status=${runtime.status} frame=${runtime.frame} time=${runtime.time.toFixed(3)} instructions=${runtime.instructions}`);
    for (const line of runtime.output) console.log(`output: ${line}`);
    for (const draw of runtime.draws.slice(0, 50)) console.log(`draw: ${JSON.stringify(draw)}`);
    if (runtime.draws.length > 50) console.log(`draw: … ${runtime.draws.length - 50} more command(s)`);
    if (runtime.error) console.error(`runtime error ${runtime.error.code}: ${runtime.error.message}`);
  }
  if (options.js && javascript) {
    console.log(javascript.source);
    console.error(
      `JS: status=${javascript.status}, backend=${javascript.metadata.backend}, ` +
        `instructions=${javascript.metadata.instructionCount}, assemblyHash=${javascript.metadata.assemblyTextHash.slice(0, 12)}…, ` +
        `jsHash=${javascript.metadata.sourceHash.slice(0, 12)}…`,
    );
  }
  if (options.asm && emittedAssembly && assembled) {
    console.log(emittedAssembly.text);
    console.log(
      `ASSEMBLE: status=${assembled.status}, verifier=${assembled.verifier.status}, instructions=${assembled.stats.instructions}, ` +
        `labels=${assembled.stats.labels}, constants=${assembled.stats.constants}.`,
    );
    for (const check of assembled.verifier.checks) {
      console.log(`  rule ${check.rule} ${check.status}: ${check.title} — ${check.detail}`);
    }
    if (vm) {
      console.log(`REFERENCE VM: status=${vm.status}, instructions=${vm.instructions}, framesPeak=${vm.framesPeak}, output=${JSON.stringify(vm.output)}`);
      if (vm.error) console.log(`REFERENCE VM ERROR ${vm.error.code}: ${vm.error.message}`);
    }
  }
  if (options.target && targetAnalysis) {
    for (const fn of targetAnalysis.liveness) {
      console.log(
        `TARGET ${fn.functionName}: liveness ${fn.iterationCount} iteration(s), fixed=${fn.fixedPoint}, verified=${fn.verified}`,
      );
      for (const block of fn.blocks) {
        console.log(`  ${block.blockId} use={${block.use.join(',')}} def={${block.def.join(',')}} in={${block.liveIn.join(',')}} out={${block.liveOut.join(',')}}`);
      }
    }
    for (const allocation of targetAnalysis.allocations) {
      console.log(
        `ALLOC ${allocation.functionName}: registers=${Object.entries(allocation.assignments).filter(([, location]) => location.kind === 'register').length}, spills=${allocation.spilledTempIds.length}, conflicts=${allocation.conflicts.length}`,
      );
      for (const [tempId, location] of Object.entries(allocation.assignments).sort(([a], [b]) => a.localeCompare(b))) {
        console.log(`  ${tempId} -> ${location.kind === 'register' ? location.register : `S${location.slotIndex}`}`);
      }
    }
    for (const frame of targetAnalysis.frames) {
      console.log(
        `FRAME ${frame.functionName}: params=${frame.params} locals=${frame.locals} spills=${frame.spills} totalSlots=${frame.totalSlots} verified=${frame.verified}`,
      );
    }
    console.log(`TARGET STATS: ${JSON.stringify(targetAnalysis.stats)}`);
  }
  if (options.tac) {
    console.log('=== Unoptimized TAC ===');
    console.log(formatTac(generation.program));
    if (optimization) {
      console.log('=== Optimized TAC ===');
      console.log(formatTac(optimization.optimized));
      console.log(
        `Optimization: ${optimization.noOptimization ? 'disabled (--no-opt)' : optimization.passes.map((pass) => `${pass.id}=${pass.status}`).join(', ')}; ` +
          `${optimization.stats.inputInstructions} -> ${optimization.stats.outputInstructions} instructions; ` +
          `equivalence=${optimization.equivalence.status}.`,
      );
    }
    console.log(
      `CFG: ${cfg.functions.length} function(s), ${cfg.functions.reduce((sum, fn) => sum + fn.blocks.length, 0)} block(s), ` +
        `${cfg.functions.reduce((sum, fn) => sum + fn.edges.length, 0)} edge(s), status=${cfg.status}.`,
    );
  }
  if (options.trace) {
    for (const step of generation.steps) {
      console.log(`${step.event} ${step.title} — ${step.detail}`);
    }
    for (const event of generation.backpatch) {
      console.log(`tac.backpatch ${event.kind} L${event.listId} — ${event.detail}`);
    }
    if (optimization) {
      for (const pass of optimization.passes) {
        console.log(`opt.${pass.id} ${pass.status} — ${pass.reason}`);
      }
      for (const change of optimization.changes) {
        console.log(`opt.change ${change.pass} [${change.beforeIds.join(',')}] -> [${change.afterIds.join(',')}] — ${change.reason}`);
      }
    }
  }
  if (options.json) {
    console.log(
      JSON.stringify(
        {
          source: basename(path),
          tokens: lexed.tokens,
          ast: parsed.ast,
          semantic: {
            status: semantic.status,
            stats: semantic.stats,
            symbols: semantic.symbols,
            scopes: semantic.scopes,
            frames: semantic.frames,
            completion: semantic.completion,
            diagnostics: semantic.diagnostics,
            steps: semantic.steps,
          },
          tac: {
            status: generation.status,
            program: generation.program,
            backpatch: generation.backpatch,
            diagnostics: generation.diagnostics,
            steps: generation.steps,
          },
          cfg,
          assembly: emittedAssembly && assembled
            ? {
                emit: {
                  status: emittedAssembly.status,
                  instructions: emittedAssembly.instructions,
                  constants: emittedAssembly.constants,
                  labels: emittedAssembly.labels,
                  diagnostics: emittedAssembly.diagnostics,
                  text: emittedAssembly.text,
                },
                assembled: {
                  status: assembled.status,
                  stats: assembled.stats,
                  verifier: assembled.verifier,
                  diagnostics: assembled.diagnostics,
                  program: assembled.program,
                },
                js: javascript
                  ? {
                      status: javascript.status,
                      metadata: javascript.metadata,
                      diagnostics: javascript.diagnostics,
                      debugMap: javascript.debugMap,
                      source: javascript.source,
                    }
                  : null,
                runtime,
                vm: vm
                  ? {
                      status: vm.status,
                      output: vm.output,
                      draws: vm.draws,
                      instructions: vm.instructions,
                      framesPeak: vm.framesPeak,
                      error: vm.error,
                    }
                  : null,
              }
            : null,
          target: targetAnalysis
            ? {
                status: targetAnalysis.status,
                liveness: targetAnalysis.liveness,
                interference: targetAnalysis.interference,
                allocations: targetAnalysis.allocations,
                frames: targetAnalysis.frames,
                stats: targetAnalysis.stats,
                diagnostics: targetAnalysis.diagnostics,
              }
            : null,
          optimization: optimization
            ? {
                status: optimization.status,
                passes: optimization.passes,
                changes: optimization.changes,
                stats: optimization.stats,
                equivalence: optimization.equivalence,
                diagnostics: optimization.diagnostics,
              }
            : null,
        },
        null,
        2,
      ),
    );
  }
  if (generation.diagnostics.length > 0) printDiagnostics(generation.diagnostics);
  for (const error of cfg.errors) {
    console.error(`${error.code} [icg/cfg] ${error.message}`);
  }
  if (generation.status === 'error' || cfg.status === 'error') {
    console.error(
      `ICG/CFG failed: ${generation.diagnostics.length + cfg.errors.length} error(s).`,
    );
    return 1;
  }
  if (!optimization) {
    console.error('error: optimization did not run; no artifact was written.');
    return 1;
  }
  if (optimization.diagnostics.length > 0) printDiagnostics(optimization.diagnostics);
  if (optimization.status === 'error') {
    console.error(
      `optimization failed: ${optimization.diagnostics.filter((diagnostic) => diagnostic.severity === 'error').length} error(s); no artifact was written.`,
    );
    return 1;
  }
  if (!targetAnalysis) {
    console.error('error: target analysis did not run; no artifact was written.');
    return 1;
  }
  if (targetAnalysis.diagnostics.length > 0) printDiagnostics(targetAnalysis.diagnostics);
  if (targetAnalysis.status === 'error') {
    console.error(
      `target analysis failed: ${targetAnalysis.diagnostics.filter((diagnostic) => diagnostic.severity === 'error').length} error(s); no artifact was written.`,
    );
    return 1;
  }
  if (!emittedAssembly || !assembled) {
    console.error('error: assembly did not run; no artifact was written.');
    return 1;
  }
  if (emittedAssembly.diagnostics.length > 0) printDiagnostics(emittedAssembly.diagnostics);
  if (assembled.diagnostics.length > 0) printDiagnostics(assembled.diagnostics);
  if (emittedAssembly.status === 'error' || assembled.status === 'error') {
    console.error('assembly or verifier failed; no artifact was written.');
    return 1;
  }
  if (!javascript || javascript.status === 'error') {
    if (javascript) printDiagnostics(javascript.diagnostics);
    console.error('JavaScript generation failed; no artifact was written.');
    return 1;
  }
  if (options.output && options.html) {
    try {
      const html = buildStandaloneHtml(javascript, {
        title: basename(options.output).replace(/\.html$/i, ''),
        fileName: input ? basename(input) : 'program.pxl',
      });
      writeFileSync(resolve(options.output), html, 'utf8');
      console.error(`wrote ${options.output} (self-contained offline HTML, ${html.length} bytes)`);
    } catch (error) {
      console.error(`error: IOF001 cannot write ${options.output} (${(error as Error).message}); no artifact was completed.`);
      return 2;
    }
  } else if (options.output && options.js) {
    try {
      writeFileSync(resolve(options.output), javascript.source, 'utf8');
      console.error(`wrote ${options.output} (generated JavaScript)`);
    } catch (error) {
      console.error(`error: IOF001 cannot write ${options.output} (${(error as Error).message}); no artifact was completed.`);
      return 2;
    }
  } else if (options.output && options.asm) {
    try {
      writeFileSync(resolve(options.output), emittedAssembly.text, 'utf8');
      console.error(`wrote ${options.output} (PCASM assembly)`);
    } catch (error) {
      console.error(`error: IOF001 cannot write ${options.output} (${(error as Error).message}); no artifact was completed.`);
      return 2;
    }
  } else if (options.output) {
    const artifact = [
      '; PixelCraft optimized TAC artifact (G7)',
      `; source: ${basename(path)}`,
      `; passes: ${optimization.noOptimization ? 'disabled (--no-opt)' : optimization.passes.map((pass) => `${pass.id}=${pass.status}`).join(', ')}`,
      `; equivalence: ${optimization.equivalence.status} (${optimization.equivalence.reason})`,
      `; target: ${targetAnalysis.stats.allocatedToRegisters} in registers, ${targetAnalysis.stats.spilled} spilled, ${targetAnalysis.stats.totalSlots} frame slot(s)`,
      '',
      '=== Unoptimized TAC ===',
      formatTac(generation.program),
      '=== Optimized TAC ===',
      formatTac(optimization.optimized),
      '',
    ].join('\n');
    try {
      writeFileSync(resolve(options.output), artifact, 'utf8');
      console.error(`wrote ${options.output}`);
    } catch (error) {
      console.error(
        `error: IOF001 cannot write ${options.output} (${(error as Error).message}); no artifact was completed.`,
      );
      return 2;
    }
  }

  console.error(
    `OK: ${lexed.tokenCount} tokens, ${parsed.astNodeCount} AST nodes, ` +
      `${semantic.stats.symbolCount} symbols, ${semantic.stats.scopeCount} scopes, ` +
      `${semantic.stats.frameCount} frame(s), ${generation.instructions.length} TAC instruction(s), ` +
      `${cfg.functions.reduce((sum, fn) => sum + fn.blocks.length, 0)} block(s), ` +
      `${generation.backpatch.filter((event) => event.kind === 'patch').length} patch(es), ` +
      `optimization ${optimization.stats.inputInstructions} -> ${optimization.stats.outputInstructions} instruction(s), ` +
      `${optimization.stats.changes} change(s), equivalence=${optimization.equivalence.status}, ` +
      `target registers=${targetAnalysis.stats.allocatedToRegisters} spills=${targetAnalysis.stats.spilled} slots=${targetAnalysis.stats.totalSlots}, ` +
      `assembly ${assembled.stats.instructions} instruction(s), verifier=${assembled.verifier.status}, referenceVM=${vm?.status ?? 'not-run'}, ` +
      `js=${javascript.metadata.instructionCount} mapped case(s), jsHash=${javascript.metadata.sourceHash.slice(0, 12)}…` +
      (runtime ? `, runtime=${runtime.status} frame=${runtime.frame}, output=${runtime.output.length} line(s), draws=${runtime.draws.length}` : ''),
  );
  return 0;
}

process.exit(main(process.argv.slice(2)));
