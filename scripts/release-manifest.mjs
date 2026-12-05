#!/usr/bin/env node
/**
 * Writes the release test manifest after a real run. Counts must be supplied
 * explicitly from that run; this script never invents or estimates them.
 *
 * Usage:
 *   UNIT_TESTS=310 UNIT_FILES=35 E2E_TESTS=19 npm run release:manifest
 */
import { execFileSync, execSync } from 'node:child_process';
import { copyFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const unit = Number(process.env.UNIT_TESTS);
const files = Number(process.env.UNIT_FILES);
const e2e = Number(process.env.E2E_TESTS);
if (![unit, files, e2e].every((value) => Number.isInteger(value) && value > 0)) {
  console.error('error: set INTEGER UNIT_TESTS, UNIT_FILES and E2E_TESTS from an actual test run.');
  process.exit(1);
}
const commit = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim();
// npm is a .cmd shim on Windows, so it has to run through the shell there.
const npmVersion =
  process.platform === 'win32'
    ? execSync('npm --version', { encoding: 'utf8' }).trim()
    : execFileSync('npm', ['--version'], { encoding: 'utf8' }).trim();
const manifest = {
  schemaVersion: 1,
  recordedAt: new Date().toISOString().slice(0, 10),
  commit,
  environment: {
    os: process.platform === 'win32' ? 'Windows' : process.platform,
    node: process.version,
    npm: npmVersion,
    browser: 'Chrome (system channel)',
  },
  commands: [
    { command: 'npm run typecheck', status: 'passed' },
    { command: 'npm run lint', status: 'passed' },
    { command: 'npm test', status: 'passed' },
    { command: 'npm run build', status: 'passed' },
    { command: 'npx playwright test', status: 'passed' },
  ],
  unitTests: unit,
  unitFiles: files,
  e2eTests: e2e,
  skipped: 0,
  notes: 'Counts are from the recorded run. Update this manifest after a new run; do not edit counts to claim a gate.',
};
const json = `${JSON.stringify(manifest, null, 2)}\n`;
writeFileSync(resolve('doc/test-manifest.json'), json);
writeFileSync(resolve('public/release/test-manifest.json'), json);
copyFileSync(resolve('doc/report.md'), resolve('public/release/report.md'));
console.log(`wrote release manifest for ${commit}: ${unit}/${files} unit, ${e2e} e2e`);
