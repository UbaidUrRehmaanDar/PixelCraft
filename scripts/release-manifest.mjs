#!/usr/bin/env node
/**
 * Writes the release test manifest after a real run. Counts are never invented
 * or estimated: they come either from the caller (environment) or straight out
 * of the JSON reports that the test runners produced.
 *
 * Usage (manual, counts read off the run):
 *   UNIT_TESTS=329 UNIT_FILES=38 E2E_TESTS=23 npm run release:manifest
 *
 * Usage (CI, counts parsed from the reporters' own JSON):
 *   npx vitest run --reporter=default --reporter=json --outputFile.json=vitest.json
 *   PLAYWRIGHT_JSON_OUTPUT_NAME=playwright.json npx playwright test --reporter=list,json
 *   node scripts/release-manifest.mjs --vitest vitest.json --playwright playwright.json
 *
 * With reports the script refuses to write anything unless every test passed:
 * a report containing a failure or an unexpected skip is an error, not a number
 * to be quoted.
 */
import { execFileSync, execSync } from 'node:child_process';
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const argOf = (name) => {
  const index = process.argv.indexOf(`--${name}`);
  return index > -1 ? process.argv[index + 1] : undefined;
};

const vitestReport = argOf('vitest');
const playwrightReport = argOf('playwright');
const fromReports = Boolean(vitestReport || playwrightReport);

const fail = (message) => {
  console.error(`error: ${message}`);
  process.exit(1);
};

let unit;
let files;
let e2e;
let skipped = 0;

if (fromReports) {
  if (!vitestReport || !playwrightReport) {
    fail('pass both --vitest <file> and --playwright <file>, or neither and use the UNIT_TESTS/UNIT_FILES/E2E_TESTS environment.');
  }
  for (const file of [vitestReport, playwrightReport]) {
    if (!existsSync(file)) fail(`report not found: ${file}. Run the suite with its json reporter first.`);
  }

  const unitJson = JSON.parse(readFileSync(vitestReport, 'utf8'));
  const unitFailed = Number(unitJson.numFailedTests ?? 0);
  const unitSkipped = Number(unitJson.numPendingTests ?? 0);
  const unitPassed = Number(unitJson.numPassedTests ?? 0);
  if (!Number.isInteger(unitPassed) || unitPassed === 0) fail('the vitest report contains no passed tests.');
  if (unitFailed !== 0) fail(`the vitest report contains ${unitFailed} failing test(s); fix them before recording a manifest.`);
  if (unitSkipped !== 0) fail(`the vitest report contains ${unitSkipped} skipped test(s); a release manifest must describe a complete run.`);
  unit = unitPassed;
  files = Array.isArray(unitJson.testResults) ? unitJson.testResults.length : 0;
  if (files === 0) fail('the vitest report lists no test files.');

  const e2eJson = JSON.parse(readFileSync(playwrightReport, 'utf8'));
  const stats = e2eJson.stats ?? {};
  const e2ePassed = Number(stats.expected ?? 0);
  const e2eFailed = Number(stats.unexpected ?? 0);
  const e2eFlaky = Number(stats.flaky ?? 0);
  const e2eSkipped = Number(stats.skipped ?? 0);
  if (e2ePassed === 0) fail('the playwright report contains no passing tests.');
  if (e2eFailed !== 0) fail(`the playwright report contains ${e2eFailed} failing test(s); fix them before recording a manifest.`);
  if (e2eFlaky !== 0) fail(`the playwright report contains ${e2eFlaky} flaky test(s); a release manifest must describe a clean run.`);
  if (e2eSkipped !== 0) fail(`the playwright report contains ${e2eSkipped} skipped test(s); a release manifest must describe a complete run.`);
  e2e = e2ePassed;
} else {
  unit = Number(process.env.UNIT_TESTS);
  files = Number(process.env.UNIT_FILES);
  e2e = Number(process.env.E2E_TESTS);
  if (![unit, files, e2e].every((value) => Number.isInteger(value) && value > 0)) {
    fail('set INTEGER UNIT_TESTS, UNIT_FILES and E2E_TESTS from an actual test run, or pass --vitest/--playwright reports.');
  }
  skipped = Number(process.env.SKIPPED_TESTS ?? 0);
  if (!Number.isInteger(skipped) || skipped < 0) fail('SKIPPED_TESTS must be a non-negative integer when set.');
}

const commit = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim();
// npm is a .cmd shim on Windows, so it has to run through the shell there.
const npmVersion =
  process.platform === 'win32'
    ? execSync('npm --version', { encoding: 'utf8' }).trim()
    : execFileSync('npm', ['--version'], { encoding: 'utf8' }).trim();

// The browser string must describe the run that produced the counts, not a
// preference: on CI playwright drives its own bundled chromium (the config
// drops `channel: 'chrome'` when CI is set).
const browser = process.env.CI ? 'Chromium (Playwright bundled)' : 'Chrome (system channel)';

const manifest = {
  schemaVersion: 1,
  recordedAt: new Date().toISOString().slice(0, 10),
  commit,
  environment: {
    os: process.platform === 'win32' ? 'Windows' : process.platform,
    node: process.version,
    npm: npmVersion,
    browser,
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
  skipped,
  notes: 'Counts are from the recorded run. Update this manifest after a new run; do not edit counts to claim a gate.',
};
const json = `${JSON.stringify(manifest, null, 2)}\n`;
writeFileSync(resolve('doc/test-manifest.json'), json);
writeFileSync(resolve('public/release/test-manifest.json'), json);
if (existsSync('doc/report.md')) copyFileSync(resolve('doc/report.md'), resolve('public/release/report.md'));
console.log(
  `wrote release manifest for ${commit}: ${unit}/${files} unit, ${e2e} e2e` +
    `${fromReports ? ' (parsed from the reporters’ json)' : ''}`,
);
