#!/usr/bin/env tsx
/**
 * PixelCraft CLI — same core APIs as the browser Studio.
 *
 * P1 status: argument handling, source loading and limits are real; compiler
 * phases are not implemented yet, so the CLI exits nonzero instead of printing
 * fabricated tokens, TAC, assembly or JS.
 */
import { readFileSync, statSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { DEFAULT_LIMITS } from '../core/common/limits.ts';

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
  --ast           print the AST
  --symbols       print the scoped symbol table
  --tac           print three-address code
  --asm           print PCASM assembly text
  --js            print generated JavaScript
  --no-opt        disable optional optimizations (validation still runs)
  --trace         include algorithm step traces
  --json          structured JSON output
  -o, --out FILE  write the requested artifact
  -h, --help      show this help
  -v, --version   show the version

Current gate: P1 foundation. Compiler phases are not implemented yet; this
command refuses to emit placeholder artifacts and exits with code 2.`;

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
        if (arg.startsWith('-')) {
          throw new Error(`Unknown option: ${arg}`);
        }
        if (options.file) {
          throw new Error('Only one source file may be compiled at a time.');
        }
        options.file = arg;
        break;
    }
  }
  return options;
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

  const kind = isAssembly ? 'assembly' : 'source';
  const mode = options.noOpt ? ' (no optional optimizations)' : '';
  console.error(
    `error: P1 foundation — ${kind} ${basename(path)} loaded (${source.length} chars)${mode}. ` +
      'The lexer and later phases are not implemented yet; no artifacts were fabricated.',
  );
  return 2;
}

process.exit(main(process.argv.slice(2)));
