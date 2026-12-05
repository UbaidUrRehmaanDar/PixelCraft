#!/usr/bin/env node
/**
 * Stage-by-stage timing for the presentation corpus.
 *
 * This measures the real core pipeline (the same calls the CLI and the Studio
 * make) on the checked-in demo sources plus one deliberately larger source. It
 * writes markdown to stdout; nothing here is a claim about arbitrary inputs.
 *
 * Usage: npx tsx scripts/benchmark.ts [--runs N] [--markdown FILE]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { cpus, totalmem } from 'node:os';
import { performance } from 'node:perf_hooks';
import { lex } from '../core/lexer/lexer.ts';
import { parse } from '../core/parsers/recursiveDescent.ts';
import { analyze } from '../core/semantic/analyzer.ts';
import { generateTac } from '../core/icg/generate.ts';
import { buildCfg } from '../core/icg/cfg.ts';
import { optimize } from '../core/optimize/index.ts';
import { analyzeTarget } from '../core/target/analyze.ts';
import { emitAssembly } from '../core/target/asm.ts';
import { assemble } from '../core/target/assembler.ts';
import { emitJavaScript } from '../core/target/jsgen.ts';

const STAGES = [
  'lex',
  'parse',
  'semantic',
  'tac',
  'optimize',
  'target',
  'assembly-text',
  'assemble',
  'javascript',
] as const;
type Stage = (typeof STAGES)[number];
type Timings = Record<Stage, number>;

interface Corpus {
  name: string;
  source: string;
  note: string;
}

const runPipeline = (source: string): Timings => {
  const timings = Object.fromEntries(STAGES.map((stage) => [stage, 0])) as Timings;
  let started = performance.now();
  const lexed = lex(source);
  timings.lex = performance.now() - started;
  if (lexed.diagnostics.length > 0) throw new Error('lexical errors in benchmark source');

  started = performance.now();
  const parsed = parse(lexed, source);
  timings.parse = performance.now() - started;
  if (parsed.diagnostics.length > 0) throw new Error('syntax errors in benchmark source');

  started = performance.now();
  const semantic = analyze(parsed.ast);
  timings.semantic = performance.now() - started;
  if (semantic.status !== 'ok') throw new Error('semantic errors in benchmark source');

  started = performance.now();
  const generation = generateTac(semantic);
  buildCfg(generation.program);
  timings.tac = performance.now() - started;
  if (generation.status !== 'ok') throw new Error('TAC generation failed in benchmark source');

  started = performance.now();
  const optimization = optimize(generation.program);
  timings.optimize = performance.now() - started;
  if (optimization.status !== 'ok') throw new Error('optimization failed in benchmark source');

  started = performance.now();
  const target = analyzeTarget(optimization.optimized, { allocatableRegisters: 4 });
  timings.target = performance.now() - started;
  if (target.status !== 'ok') throw new Error('target analysis failed in benchmark source');

  started = performance.now();
  const emitted = emitAssembly(target.program, target);
  timings['assembly-text'] = performance.now() - started;
  if (emitted.status !== 'ok') throw new Error('assembly emission failed in benchmark source');

  started = performance.now();
  const assembled = assemble(emitted.text);
  timings.assemble = performance.now() - started;
  if (assembled.status !== 'ok') throw new Error('assembly failed in benchmark source');

  started = performance.now();
  const javascript = emitJavaScript(assembled.program!);
  timings.javascript = performance.now() - started;
  if (javascript.status !== 'ok') throw new Error('JS generation failed in benchmark source');
  return timings;
};

const median = (values: number[]): number => {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[middle - 1] + sorted[middle]) / 2 : sorted[middle];
};

const argument = (flag: string, fallback: number): number => {
  const index = process.argv.indexOf(flag);
  if (index === -1) return fallback;
  const value = Number(process.argv[index + 1]);
  if (!Number.isInteger(value) || value <= 0) throw new Error(`${flag} expects a positive integer`);
  return value;
};

const runs = argument('--runs', 5);
const markdownIndex = process.argv.indexOf('--markdown');
const markdownPath = markdownIndex === -1 ? null : process.argv[markdownIndex + 1];

const synthetic = (declarations: number): string => {
  const statements = Array.from(
    { length: declarations },
    (_, index) => `let v${index}:int=${index % 500};`,
  ).join('\n');
  return `canvas(320, 200);\n${statements}\nlet total:int=0;\nfor (let i:int=0; i<4; i+=1) { total += i; }\nprint(total);\n`;
};

const corpus: Corpus[] = [
  {
    name: 'D1 shapes',
    source: readFileSync('public/release/d1-shapes.pxl', 'utf8'),
    note: 'checked-in release sample',
  },
  {
    name: 'D5 animation',
    source: readFileSync('public/release/d5-animation.pxl', 'utf8'),
    note: 'checked-in release sample with `on_render`',
  },
  {
    name: 'Synthetic 150 declarations',
    source: synthetic(150),
    note: 'not a shipped sample; a deliberately larger program',
  },
  {
    name: 'Synthetic 600 declarations',
    source: synthetic(600),
    note: 'scaling probe: 4x the previous corpus, not a shipped sample',
  },
];

const rows: Array<{ name: string; note: string; median: Timings; total: number }> = [];
for (const entry of corpus) {
  runPipeline(entry.source); // warm-up, discarded
  const samples: Timings[] = [];
  for (let run = 0; run < runs; run += 1) samples.push(runPipeline(entry.source));
  const medians = Object.fromEntries(
    STAGES.map((stage) => [stage, median(samples.map((sample) => sample[stage]))]),
  ) as Timings;
  const total = median(samples.map((sample) => STAGES.reduce((sum, stage) => sum + sample[stage], 0)));
  rows.push({ name: entry.name, note: entry.note, median: medians, total });
}

const format = (value: number): string => value.toFixed(2);
const header = ['Corpus', ...STAGES, 'total'];
const lines = [
  '| ' + header.join(' | ') + ' |',
  '|' + header.map(() => '---').join('|') + '|',
  ...rows.map(
    (row) =>
      `| ${row.name} | ${STAGES.map((stage) => format(row.median[stage])).join(' | ')} | **${format(row.total)}** |`,
  ),
];

const summary = [
  `measured: ${new Date().toISOString()}`,
  `runs per corpus: ${runs} (median, after one discarded warm-up)`,
  `machine: ${cpus()[0]?.model ?? 'unknown CPU'} · ${(totalmem() / 1024 ** 3).toFixed(1)} GiB`,
  `node: ${process.version} · runner: tsx`,
  '',
  ...lines,
];

process.stdout.write(`${summary.join('\n')}\n`);
if (markdownPath) {
  writeFileSync(markdownPath, `${summary.join('\n')}\n`);
  process.stderr.write(`wrote ${markdownPath}\n`);
}
