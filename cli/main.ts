#!/usr/bin/env tsx
/**
 * PixelCraft CLI — same core APIs as the browser Studio.
 *
 * Current gate: G5. Lexical, syntax and semantic/type analysis are real.
 * ICG, target, assembly and JavaScript stages are still absent, so requesting
 * those artifacts exits nonzero instead of writing fabricated output.
 */
import { readFileSync, statSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { DEFAULT_LIMITS } from '../core/common/limits.ts';
import type { Diagnostic } from '../core/common/diagnostic.ts';
import { lex } from '../core/lexer/lexer.ts';
import { parse } from '../core/parsers/recursiveDescent.ts';
import { analyze } from '../core/semantic/analyzer.ts';
import type { SemanticResult } from '../core/semantic/model.ts';

const VERSION = '0.1.0';

interface Options {
  file: string | null;
  output: string | null;
  noOpt: boolean;
  tokens: boolean;
  ast: boolean;
  symbols: boolean;
  tac: boolean;
  asm: boolean;
  js: boolean;
  trace: boolean;
  json: boolean;
  help: boolean;
  version: boolean;
}

const HELP = `PixelCraft Compiler Studio CLI ${VERSION}

Usage:
  npm run compile -- <file.pxl> [options]
  npm run compile -- assemble <file.pasm> [-o out.js]
  npm run compile -- translate <file.pasm> [-o out.js]

Options:
  --tokens        print the token table
  --ast           print the AST as JSON
  --symbols       print the scoped symbol table
  --tac           print three-address code (not implemented before G6)
  --asm           print PCASM assembly text (not implemented before G9)
  --js            print generated JavaScript (not implemented before G10)
  --no-opt        disable optional optimizations; semantic validation still runs
  --trace         include algorithm step traces
  --json          structured JSON output
  -o, --out FILE  write an artifact (not implemented before G6; no fake file)
  -h, --help      show this help
  -v, --version   show the version

Current gate: G5. Lexer, parser and semantic/type analysis run for real.
Later artifacts are refused rather than fabricated.`;

function parseArgs(argv: string[]): Options {
  const options: Options = {
    file: null,
    output: null,
    noOpt: false,
    tokens: false,
    ast: false,
    symbols: false,
    tac: false,
    asm: false,
    js: false,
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
      case '--asm':
        options.asm = true;
        break;
      case '--js':
        options.js = true;
        break;
      case '--trace':
        options.trace = true;
        break;
      case '--json':
        options.json = true;
        break;
      default:
        if (arg.startsWith('-')) throw new Error(`Unknown option: ${arg}`);
        if (options.file) throw new Error('Only one source file may be compiled at a time.');
        options.file = arg;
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
  const target = isAssembly ? argv[argv.indexOf(input) + 1] : input;
  if (!target) {
    console.error('error: missing input file.');
    return 2;
  }
  if (options.output) {
    console.error('error: artifact file output is not implemented before G6; no file was written.');
    return 2;
  }
  if (options.tac || options.asm || options.js || isAssembly) {
    const stage = options.tac ? 'TAC' : options.asm || isAssembly ? 'assembly' : 'JavaScript';
    console.error(
      `error: ${stage} generation is not implemented at G5; no artifact was fabricated.`,
    );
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
        },
        null,
        2,
      ),
    );
  }

  if (semantic.diagnostics.length > 0) {
    printDiagnostics(semantic.diagnostics);
  }
  if (semantic.status === 'error') {
    console.error(
      `semantic analysis failed: ${semantic.stats.errorCount} error(s), ${semantic.stats.warningCount} warning(s).`,
    );
    return 1;
  }

  console.error(
    `OK: ${lexed.tokenCount} tokens, ${parsed.astNodeCount} AST nodes, ` +
      `${semantic.stats.symbolCount} symbols, ${semantic.stats.scopeCount} scopes, ` +
      `${semantic.stats.frameCount} frame(s), ${semantic.stats.warningCount} warning(s).`,
  );
  return 0;
}

process.exit(main(process.argv.slice(2)));
