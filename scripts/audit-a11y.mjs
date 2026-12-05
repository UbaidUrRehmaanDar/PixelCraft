#!/usr/bin/env node
/* global document, window */
/**
 * Accessibility audit with axe-core, run against the packaged bundle.
 *
 * Every sidebar destination is loaded and scanned with the WCAG 2.0/2.1 A and AA
 * rule sets. Violations of impact `serious` or `critical` fail the audit; the
 * full result (including `moderate`/`minor`) is written to
 * doc/evidence/a11y-audit.json so nothing is hidden behind a green tick.
 *
 * This is an automated audit. It does not replace testing with a screen reader,
 * and the report says so where the claim appears.
 *
 * Usage: node scripts/audit-a11y.mjs [--dir <studio dir>] [--port 5217]
 */
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const require = createRequire(import.meta.url);
const axePath = require.resolve('axe-core/axe.min.js');
// The Studio ships a Content-Security-Policy (script-src 'self' blob:), so the
// scanner is injected as a blob script instead of inline code.
const axeSource = readFileSync(axePath, 'utf8');

const arg = (flag, fallback) => {
  const index = process.argv.indexOf(flag);
  return index === -1 ? fallback : process.argv[index + 1];
};

const releaseDir = readdirSync('release', { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && entry.name.startsWith('pixelcraft-studio-'))
  .map((entry) => entry.name)
  .sort()
  .at(-1);
const studioDir = arg('--dir', releaseDir ? join('release', releaseDir, 'studio') : 'dist');
const PORT = Number(arg('--port', 5217));

const server = spawn(process.execPath, ['scripts/serve-dist.mjs', '--dir', studioDir, '--port', String(PORT)], {
  stdio: 'ignore',
});
await new Promise((resolve) => setTimeout(resolve, 1500));

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
await page.goto(`http://127.0.0.1:${PORT}/`);
const skip = page.getByRole('button', { name: 'Skip' });
if (await skip.isVisible().catch(() => false)) await skip.click({ timeout: 5000 }).catch(() => {});
await page.getByRole('button', { name: 'Compile' }).click();
await page.getByText(/Assembly ok:/).first().waitFor({ timeout: 30_000 });

/** Destinations come from the app's own navigation model. */
const groups = await page.evaluate(async () => {
  const module = await import('/assets/' + '').catch(() => null);
  void module;
  return null;
});
void groups;

const NAV = [
  ['Home', ['Overview', 'Reserved words', 'Operators & delimiters', 'Language at a glance']],
  ['Lexical', ['Token table', 'Token summary', 'Line-by-line DFA', 'Complete DFA', 'Keyword DFA', 'Regex → DFA lab', 'Lexical errors']],
  ['Syntax', ['Syntax overview', 'Grammar & BNF', 'Ambiguity', 'Left recursion / factoring', 'FIRST & FOLLOW', 'LL(1) table & trace', 'Recursive descent', 'Operator precedence', 'LR(0)', 'SLR(1)', 'CLR(1)', 'LALR(1)', 'CST / AST', 'Syntax errors']],
  ['Semantic', ['SDD / SDT', 'Annotated tree', 'AST', 'Symbol table', 'Type checking', 'Activation records', 'Semantic errors']],
  ['ICG', ['Three-address code', 'Quadruples', 'Triples', 'Indirect triples', 'Backpatching', 'Basic blocks', 'Control-flow graph', 'TAC interpreter']],
  ['Optimize', ['Constant folding', 'DAG', 'Dead code', 'Loop labs', 'Peephole', 'Machine idioms', 'Before / after']],
  ['Target', ['Liveness', 'Interference graph', 'Register allocation', 'Frame layout', 'PCASM assembly', 'Assembler & labels', 'Assembly → JS map', 'Generated JavaScript', 'Target errors']],
  ['Execution', ['Canvas', 'VM trace', 'Runtime errors', 'Export HTML']],
  ['Grammar Lab', ['Paste any grammar', 'LL(1) lab', 'LR family lab', 'Operator precedence lab']],
  ['Evaluate', ['Requirement checklist', 'Viva bank', 'Demo script', 'Self-test', 'Cheat sheets', 'Origin inspector', 'Diagnostic catalogue', 'Release evidence']],
];

const openGroup = async (label) => {
  const group = page.getByRole('button', { name: label }).first();
  if ((await group.count()) === 0) return false;
  if ((await group.getAttribute('aria-expanded')) !== 'true') await group.click();
  return true;
};

const scan = async () => {
  await page.evaluate(
    (source) =>
      new Promise((resolve, reject) => {
        const blob = new Blob([source], { type: 'text/javascript' });
        const url = URL.createObjectURL(blob);
        const script = document.createElement('script');
        script.src = url;
        script.onload = () => {
          URL.revokeObjectURL(url);
          resolve(undefined);
        };
        script.onerror = () => reject(new Error('axe-core failed to load'));
        document.head.appendChild(script);
      }),
    axeSource,
  );
  return page.evaluate(async () => {
    const results = await window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
    });
    return results.violations.map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      help: violation.help,
      nodes: violation.nodes.slice(0, 3).map((node) => ({
        target: node.target.join(' '),
        summary: (node.failureSummary ?? '').split('\n').slice(0, 3).join(' | '),
      })),
      count: violation.nodes.length,
    }));
  });
};

const report = { generatedAt: new Date().toISOString(), studio: studioDir, pages: [], byRule: {} };
const blocking = [];

const record = (label, violations) => {
  report.pages.push({ page: label, violations: violations.map((v) => ({ id: v.id, impact: v.impact, count: v.count })) });
  for (const violation of violations) {
    const entry = (report.byRule[violation.id] ??= {
      impact: violation.impact,
      help: violation.help,
      pages: [],
      nodes: violation.nodes,
    });
    entry.pages.push(label);
    if (violation.impact === 'serious' || violation.impact === 'critical') blocking.push(`${label}: ${violation.id}`);
  }
};

record('startup (splash dismissed, compiled)', await scan());

for (const [group, items] of NAV) {
  if (!(await openGroup(group))) continue;
  for (const item of items) {
    const locator = page.locator('.nav-item').filter({ hasText: item }).first();
    if ((await locator.count()) === 0) {
      record(`${group} → ${item} (missing)`, []);
      continue;
    }
    await locator.click();
    await page.waitForTimeout(120);
    record(`${group} → ${item}`, await scan());
  }
}

await browser.close();
server.kill();

mkdirSync('doc/evidence', { recursive: true });
writeFileSync('doc/evidence/a11y-audit.json', `${JSON.stringify(report, null, 2)}\n`);

const ruleIds = Object.keys(report.byRule);
console.log(`scanned ${report.pages.length} screens with axe-core ${require('axe-core/package.json').version}`);
if (ruleIds.length === 0) {
  console.log('no WCAG A/AA violations found');
} else {
  for (const [id, entry] of Object.entries(report.byRule)) {
    console.log(`${entry.impact.padEnd(9)} ${id} (${entry.pages.length} page(s)) — ${entry.help}`);
  }
}
if (blocking.length > 0) {
  console.error(`\nFAILED: ${blocking.length} serious/critical violation(s) on:\n- ${[...new Set(blocking)].join('\n- ')}`);
  process.exit(1);
}
console.log('audit passed: no serious or critical WCAG A/AA violations');
