#!/usr/bin/env node
/**
 * Runs the D14 failure corpus through the real CLI and writes the captured
 * output to doc/evidence/d14-failure-log.md.
 *
 * Nothing here is hand-written: each block is the actual stdout/stderr and exit
 * code of `npx tsx cli/main.ts <file>`. A failure case that unexpectedly
 * succeeds fails this script, so the corpus cannot silently rot.
 */
import { spawnSync } from 'node:child_process';
import { readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = 'public/release/failures';
const files = readdirSync(dir).sort();

/**
 * These two programs compile cleanly and fail at *runtime*, which the CLI
 * reports on stdout with a RUN code and exit code 0: a successful compile with a
 * failing program is not a compiler error. Their expectation is the RUN code.
 */
const runtimeCases = {
  '12-uncaught-throw.pxl': /runtime error RUN001/,
  '13-infinite-loop.pxl': /runtime error RUN002/,
};

const run = (args) => {
  // Both streams are captured: diagnostics go to stderr while the runtime
  // summary goes to stdout, and the log has to show the whole picture.
  // Spawning `node --import tsx` avoids the Windows .cmd shim (which would need
  // a shell and a quoted command line) and needs no network access.
  const result = spawnSync(process.execPath, ['--import', 'tsx', 'cli/main.ts', ...args], {
    encoding: 'utf8',
  });
  const output = `${result.stdout ?? ''}${result.stderr ?? ''}`.trim();
  return { code: result.status ?? 1, output };
};

const sections = [];
const problems = [];

for (const file of files) {
  const path = join(dir, file);
  const isAssembly = file.endsWith('.pasm');
  const result = isAssembly
    ? run(['translate', path])
    : run([path, '--run-ticks', '1']);
  const runtimeExpectation = runtimeCases[file];
  if (runtimeExpectation) {
    if (result.code !== 0 || !runtimeExpectation.test(result.output)) {
      problems.push(`${file} did not fail at runtime as expected`);
    }
  } else if (result.code === 0) {
    problems.push(`${file} unexpectedly succeeded`);
  }
  const lines = result.output.split('\n');
  const shown = lines.length > 14 ? [...lines.slice(0, 14), `… ${lines.length - 14} more line(s)`] : lines;
  sections.push(
    [
      `### ${file}`,
      '',
      '```text',
      `$ npx tsx cli/main.ts ${isAssembly ? `translate ${path}` : `${path} --run-ticks 1`}`,
      ...shown,
      `exit code: ${result.code}`,
      '```',
      '',
    ].join('\n'),
  );
}

if (problems.length > 0) {
  console.error(`error: ${problems.join('; ')}`);
  process.exit(1);
}

const log = [
  '# D14 failure corpus — captured CLI output',
  '',
  `Recorded ${new Date().toISOString()} by \`npm run release:failures\` against the CLI in`,
  'this repository. Each block is real output; the failure cases are also asserted',
  'by the automated suite (see the "failure" tests in `tests/unit`).',
  '',
  'A malformed **grammar** is covered by the Grammar Lab diagnostics (`GRM001` with',
  'a position) in `tests/unit/grammarLab.test.ts`; the CLI has no grammar subcommand,',
  'so it is not repeated here.',
  '',
  ...sections,
].join('\n');

writeFileSync('doc/evidence/d14-failure-log.md', log);
console.log(`wrote doc/evidence/d14-failure-log.md (${files.length} cases, all failing as expected)`);
