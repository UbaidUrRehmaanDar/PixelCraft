#!/usr/bin/env node
/**
 * Presentation rehearsal.
 *
 * Drives the *packaged* bundle (release/pixelcraft-studio-<v>/studio) in Chrome
 * at 1366×768 — the smaller projector size — and performs each of the twelve
 * demo steps with the actions the demo script actually asks for, not just
 * navigation. Every step asserts on real content (tables, headings, pixels), is
 * screenshotted, and is timed, because a step that takes 40 s is a viva problem
 * even when it is correct.
 *
 * Writes doc/evidence/g13-presentation-rehearsal.json and .md.
 * Usage: node scripts/rehearse-demo.mjs [--dir <studio dir>] [--width 1366] [--height 768]
 */
import { spawn } from 'node:child_process';
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

/* global document */

const arg = (flag, fallback) => {
  const index = process.argv.indexOf(flag);
  return index === -1 ? fallback : process.argv[index + 1];
};

const releaseDir = readdirSync('release').find((name) => name.startsWith('pixelcraft-studio-'));
const studioDir = arg('--dir', releaseDir ? join('release', releaseDir, 'studio') : 'dist');
const width = Number(arg('--width', 1366));
const height = Number(arg('--height', 768));
const PORT = 5215;
const SHOTS = 'doc/evidence/rehearsal';
mkdirSync(SHOTS, { recursive: true });

const steps = [];
let current = null;

const record = async (page, step) => {
  const started = Date.now();
  current = { id: step.id, title: step.title, checks: [], screenshot: null, ms: 0 };
  await step.run(page);
  current.ms = Date.now() - started;
  const file = `${SHOTS}/${step.id}-${step.slug}.png`;
  await page.screenshot({ path: file, fullPage: false });
  current.screenshot = file;
  steps.push(current);
  console.log(`  ${step.id} ${step.title} — ${current.ms} ms, ${current.checks.length} checks`);
};

const server = spawn(process.execPath, ['scripts/serve-dist.mjs', '--dir', studioDir, '--port', String(PORT)], {
  stdio: 'ignore',
});
await new Promise((resolve) => setTimeout(resolve, 1500));

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width, height } });
const consoleErrors = [];
page.on('pageerror', (error) => consoleErrors.push(error.message));
page.on('console', (message) => {
  if (message.type() === 'error') consoleErrors.push(message.text());
});

const check = async (label, assertion) => {
  await assertion();
  current.checks.push(label);
};

const openGroup = async (label) => {
  const group = page.getByRole('button', { name: label }).first();
  if ((await group.getAttribute('aria-expanded')) !== 'true') await group.click();
};

const gotoItem = async (group, item) => {
  await openGroup(group);
  await page.locator('.nav-item', { hasText: item }).first().click();
};

const demo = [
  {
    id: 'D01',
    slug: 'home',
    title: 'Start with the pipeline',
    run: async () => {
      await check('home pipeline heading', () => page.getByRole('heading', { name: 'PixelCraft Compiler Studio' }).waitFor());
      await check('37-word language summary', () => page.getByText(/37 reserved word/i).first().waitFor());
      await check('no placeholder text', async () => {
        const text = await page.locator('.phase-area').innerText();
        if (/Planned for the final gates/.test(text)) throw new Error('placeholder visible on home');
      });
    },
  },
  {
    id: 'D02',
    slug: 'tokens',
    title: 'Compile the D5 animation',
    run: async () => {
      await page.getByRole('button', { name: 'Compile' }).click();
      await check('compiler chain reaches assembly', () => page.getByText(/Assembly ok:/).first().waitFor({ timeout: 30_000 }));
      await gotoItem('Lexical', 'Token table');
      await check('token table renders', () => page.getByRole('heading', { name: 'Token table' }).first().waitFor());
      await check('token rows exist', async () => {
        const rows = await page.locator('table tbody tr').count();
        if (rows < 20) throw new Error(`only ${rows} token rows`);
      });
    },
  },
  {
    id: 'D03',
    slug: 'cst-ast',
    title: 'Inspect the CST and AST',
    run: async () => {
      await gotoItem('Syntax', 'CST / AST');
      await check('CST/AST page', () => page.getByRole('heading', { name: 'CST / AST' }).first().waitFor());
      await check('both trees listed', async () => {
        const text = await page.locator('.phase-area').innerText();
        if (!/CST/.test(text) || !/AST/.test(text)) throw new Error('CST or AST missing');
      });
    },
  },
  {
    id: 'D04',
    slug: 'annotated-tree',
    title: 'Show typed semantics',
    run: async () => {
      await gotoItem('Semantic', 'Annotated tree');
      await check('annotated tree page', () => page.getByRole('heading', { name: 'Annotated tree' }).first().waitFor());
      await check('symbol ids present', () => page.getByText(/sym:\d+/).first().waitFor());
    },
  },
  {
    id: 'D05',
    slug: 'first-follow',
    title: 'Demonstrate FIRST/FOLLOW live',
    run: async () => {
      await gotoItem('Syntax', 'FIRST & FOLLOW');
      await page.getByRole('button', { name: 'Analyze grammar' }).click();
      await check(
        'fixed-point sets computed',
        () => page.getByRole('heading', { name: /Nullable, FIRST and FOLLOW/ }).first().waitFor(),
      );
    },
  },
  {
    id: 'D06',
    slug: 'lalr',
    title: 'Show LALR conflict evidence',
    run: async () => {
      await gotoItem('Syntax', 'LALR(1)');
      const preset = page.getByLabel('Grammar preset');
      if (await preset.count()) await preset.selectOption({ label: 'CLR(1) but not LALR(1)' });
      const analysis = page.getByLabel('Analysis');
      if (await analysis.count()) await analysis.selectOption('lalr');
      await page.getByRole('button', { name: 'Analyze grammar' }).click();
      await check('CLR vs LALR merge evidence', () => page.getByText(/Canonical LR\(1\) had/).first().waitFor());
      // A table conflict is a parser-construction fact, not an ambiguity proof.
      await check('conflict is not claimed as ambiguity', async () => {
        const text = await page.locator('.phase-area').innerText();
        if (/conflict (proves|means|shows)[^.!?]*ambiguous/i.test(text)) {
          throw new Error('conflict presented as an ambiguity proof');
        }
      });
    },
  },
  {
    id: 'D07',
    slug: 'tac',
    title: 'Trace a typed expression into TAC',
    run: async () => {
      await gotoItem('ICG', 'Three-address code');
      await check('TAC listing', () => page.getByRole('heading', { name: 'Three-address code' }).first().waitFor());
      await check('unoptimized IR shown', () => page.getByText(/Unoptimized IR/).first().waitFor());
      await gotoItem('ICG', 'Backpatching');
      await check('patch log', () => page.getByRole('heading', { name: 'Actual patch log' }).first().waitFor());
    },
  },
  {
    id: 'D08',
    slug: 'folding',
    title: 'Prove optimization is guarded',
    run: async () => {
      await gotoItem('Optimize', 'Constant folding');
      await check('fold records', () => page.getByRole('heading', { name: 'Fold records' }).first().waitFor());
      await gotoItem('Optimize', 'Before / after');
      await check('equivalence evidence', () => page.getByRole('heading', { name: 'Equivalence evidence' }).first().waitFor());
    },
  },
  {
    id: 'D09',
    slug: 'regalloc',
    title: 'Show a spill and its assembly',
    run: async () => {
      await gotoItem('Target', 'Register allocation');
      await check('spills section', () => page.getByRole('heading', { name: 'Spills' }).first().waitFor());
      const budget = page.getByLabel('Allocatable registers');
      if (await budget.count()) {
        await budget.selectOption('1');
        await check('budget change acknowledged', () => page.getByText(/Register budget changed to 1/).first().waitFor());
      }
      await gotoItem('Target', 'PCASM assembly');
      await check('assembly text', () => page.getByRole('heading', { name: /PCASM/ }).first().waitFor());
      await check('spill instructions in assembly', async () => {
        const text = await page.locator('.phase-area').innerText();
        if (!/LDS|STS/.test(text)) throw new Error('no LDS/STS in assembly view');
        // Cosmetic only: bring the spill instructions into the screenshot.
        await page
          .evaluate(() => {
            const holder = Array.from(document.querySelectorAll('.phase-area *')).find(
              (element) => /STS S\d/.test(element.textContent ?? '') && (element.textContent ?? '').length < 6000,
            );
            if (!holder) return;
            let node = holder;
            while (node && node !== document.body) {
              if (node.scrollHeight > node.clientHeight + 8) {
                node.scrollTop = node.scrollHeight * 0.45;
                return;
              }
              node = node.parentElement;
            }
            holder.scrollIntoView({ block: 'center' });
          })
          .catch(() => {});
      });
    },
  },
  {
    id: 'D10',
    slug: 'asm-js',
    title: 'Prove assembly drives JavaScript',
    run: async () => {
      await gotoItem('Target', 'Assembly → JS map');
      await check('instruction mapping', () => page.getByRole('heading', { name: 'Instruction mapping' }).first().waitFor());
      await gotoItem('Target', 'Generated JavaScript');
      await check('dispatcher module', () => page.getByText(/switch \(f\.fn/).first().waitFor());
    },
  },
  {
    id: 'D11',
    slug: 'canvas',
    title: 'Run the animation in the worker',
    run: async () => {
      await page.getByTestId('topbar-run').click();
      await check('canvas status visible', () => page.getByTestId('canvas-status').waitFor({ timeout: 15_000 }));
      await check('canvas pixels painted', async () => {
        const deadline = Date.now() + 15_000;
        while (Date.now() < deadline) {
          const painted = await page.evaluate(() => {
            const canvas = document.querySelector('[data-testid="runtime-canvas"]');
            if (!canvas) return 0;
            const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
            let count = 0;
            for (let index = 0; index < data.length; index += 4) {
              if (data[index] > 20 || data[index + 1] > 20 || data[index + 2] > 30) count += 1;
            }
            return count;
          });
          if (painted > 100) return;
          await page.waitForTimeout(250);
        }
        throw new Error('canvas stayed blank');
      });
      await page.getByRole('button', { name: 'Pause' }).click();
      // Pause lands at the next message boundary, so let the counter settle first.
      const frameOf = async () =>
        Number((await page.getByTestId('canvas-status').textContent())?.match(/frame (\d+)/)?.[1] ?? -1);
      const settleDeadline = Date.now() + 5_000;
      let paused = await frameOf();
      while (Date.now() < settleDeadline) {
        await page.waitForTimeout(120);
        const next = await frameOf();
        if (next === paused) break;
        paused = next;
      }
      await page.waitForTimeout(600);
      await check('pause freezes the frame counter', async () => {
        if ((await frameOf()) !== paused) throw new Error('frame advanced while paused');
      });
      await page.getByTestId('canvas-step').click();
      await check('one step advances one tick', async () => {
        const deadline = Date.now() + 5_000;
        while (Date.now() < deadline) {
          if ((await frameOf()) === paused + 1) return;
          await page.waitForTimeout(100);
        }
        throw new Error(`step did not advance exactly one tick (expected ${paused + 1}, saw ${await frameOf()})`);
      });
      await page.getByTestId('canvas-stop').click();
      await check('stop is reported', () => page.getByTestId('canvas-dock').filter({ hasText: 'stopped' }).waitFor());
    },
  },
  {
    id: 'D12',
    slug: 'checklist',
    title: 'Close with evidence and honest limits',
    run: async () => {
      await openGroup('Evaluate');
      await page.locator('.nav-item', { hasText: 'Requirement checklist' }).click();
      await check('checklist table', () => page.getByTestId('checklist-table').waitFor());
      await check('teacher items still pending', async () => {
        const text = await page.locator('.phase-area').innerText();
        if (!/pending teacher/i.test(text)) throw new Error('no pending-teacher state visible');
      });
      await openGroup('Evaluate');
      await page.locator('.nav-item', { hasText: 'Release evidence' }).click();
      await check('release evidence page', () => page.getByTestId('release-view').waitFor());
      await check('incomplete-acceptance warned', () => page.getByText('G13 acceptance incomplete').waitFor());
    },
  },
];

let failure = null;
try {
  await page.goto(`http://127.0.0.1:${PORT}/`);
  const skip = page.getByRole('button', { name: 'Skip' });
  if (await skip.isVisible().catch(() => false)) await skip.click({ timeout: 5000 }).catch(() => {});
  await page.getByRole('button', { name: 'Compile' }).waitFor();
  console.log(`rehearsal at ${width}×${height} against ${studioDir}`);
  for (const step of demo) await record(page, step);
} catch (error) {
  failure = error;
  if (current) current.error = error.message;
} finally {
  await browser.close();
  server.kill();
}

const totalMs = steps.reduce((sum, step) => sum + step.ms, 0);
const payload = {
  recordedAt: new Date().toISOString(),
  environment: {
    browser: 'Chrome (system channel)',
    viewport: `${width}x${height}`,
    studio: studioDir,
    server: 'scripts/serve-dist.mjs (zero dependencies, no network)',
  },
  result: failure ? 'failed' : 'passed',
  stepsCompleted: steps.length,
  stepsExpected: demo.length,
  totalMs,
  consoleErrors,
  steps,
};
writeFileSync('doc/evidence/g13-presentation-rehearsal.json', `${JSON.stringify(payload, null, 2)}\n`);

const md = [
  '# Presentation rehearsal — twelve demo steps',
  '',
  `Recorded ${payload.recordedAt} by \`npm run release:rehearse\` against the packaged studio`,
  `(\`${studioDir}\`) in Chrome at **${width}×${height}**, served by the zero-dependency server.`,
  '',
  failure ? `**Result: FAILED at step ${steps.length + 1} — ${failure.message}**` : `**Result: all ${steps.length} steps passed in ${(totalMs / 1000).toFixed(1)} s.**`,
  '',
  '| Step | What was driven | Checks | Time | Screenshot |',
  '|---|---|---|---|---|',
  ...steps.map(
    (step) => `| ${step.id} ${step.title} | real UI actions | ${step.checks.length} | ${step.ms} ms | \`${step.screenshot}\` |`,
  ),
  '',
  'Each check asserts on content that must be visible on screen (tables, headings,',
  'canvas pixels, pending-teacher badges), so a step cannot pass while its page is',
  'empty. Screenshots are captured from the same run.',
  '',
  '**Scope:** this is a rehearsal on the designated presentation environment (Chrome',
  `at ${width}×${height} on the development machine). A different physical machine,`,
  'another browser or a real projector is still untested.',
];
writeFileSync('doc/evidence/g13-presentation-rehearsal.md', `${md.join('\n')}\n`);

console.log(
  failure
    ? `\nFAILED after ${steps.length}/${demo.length} steps: ${failure.message}`
    : `\nall ${steps.length} steps passed in ${(totalMs / 1000).toFixed(1)} s`,
);
if (consoleErrors.length > 0) console.log(`console errors seen: ${consoleErrors.length}`);
process.exit(failure ? 1 : 0);
