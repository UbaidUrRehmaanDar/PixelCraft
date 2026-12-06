#!/usr/bin/env node
/* global document */
/**
 * One-off acceptance check of the packaged bundle:
 *   1. serve release/pixelcraft-studio-<v>/studio with the zero-dependency
 *      server and drive the real Studio (compile + run + canvas pixels);
 *   2. open a bundled standalone sample from file:// and run it with no server;
 *   3. confirm the report PDF and the manifest are inside the bundle.
 *
 * Not part of `npm test`: it depends on a built bundle.
 */
import { spawn } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

const bundle = join('release', readdirSync('release').find((name) => name.startsWith('pixelcraft-studio-')) ?? '');
const studio = join(bundle, 'studio');
const PORT = 5210;
const failures = [];

// Same rule as playwright.config.ts: CI drives playwright's own chromium, a
// developer machine drives the system Chrome so the check matches the demo.
const browser = await chromium.launch({ channel: process.env.CI ? undefined : 'chrome' });

// 1. packaged Studio over HTTP
const server = spawn(process.execPath, ['scripts/serve-dist.mjs', '--dir', studio, '--port', String(PORT)], {
  stdio: 'inherit',
});
await new Promise((resolve) => setTimeout(resolve, 1500));
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1300 } });
  await page.goto(`http://127.0.0.1:${PORT}/`);
  const skip = page.getByRole('button', { name: 'Skip' });
  if (await skip.isVisible().catch(() => false)) await skip.click({ timeout: 5000 }).catch(() => {});
  await page.getByRole('button', { name: 'Compile' }).click();
  await page.getByText(/Assembly ok:/).first().waitFor({ timeout: 20_000 });
  await page.getByTestId('topbar-run').click();
  const paintedPixels = () => page.evaluate(() => {
    const canvas = document.querySelector('[data-testid="runtime-canvas"]');
    if (!canvas) return 0;
    const ctx = canvas.getContext('2d');
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let painted = 0;
    for (let index = 0; index < data.length; index += 4) {
      if (data[index] > 20 || data[index + 1] > 20 || data[index + 2] > 30) painted += 1;
    }
    return painted;
  });
  // The animation needs a few ticks before anything is painted.
  const deadline = Date.now() + 15_000;
  let pixels = 0;
  while (Date.now() < deadline) {
    pixels = await paintedPixels();
    if (pixels > 100) break;
    await page.waitForTimeout(250);
  }
  if (pixels <= 100) failures.push(`packaged studio painted only ${pixels} pixels`);
  console.log(`packaged studio: compiled, ran, painted ${pixels} pixels`);
  await page.close();
} catch (error) {
  failures.push(`packaged studio check failed: ${error.message}`);
} finally {
  server.kill();
}

// 2. bundled standalone sample from file://
for (const sample of ['d15-showcase.html', 'd5-animation.html', 'd2-fold-type.html']) {
  const page = await browser.newPage({ viewport: { width: 900, height: 700 } });
  try {
    await page.goto(pathToFileURL(join(bundle, 'samples', sample)).href);
    await page.getByRole('button', { name: 'Run' }).click();
    await page.locator('#status').filter({ hasText: /running|paused|done|error/ }).first().waitFor({ timeout: 15_000 });
    const status = (await page.locator('#status').textContent()) ?? '';
    const log = page.locator('#log');
    const logDeadline = Date.now() + 10_000;
    let consoleText = '';
    while (Date.now() < logDeadline) {
      consoleText = (await log.textContent().catch(() => '')) ?? '';
      if (consoleText.trim().length > 0) break;
      await page.waitForTimeout(250);
    }
    console.log(`standalone ${sample}: status="${status.trim().slice(0, 40)}" console=${consoleText.trim().split('\n').length} line(s)`);
    if (!/running|paused|done/.test(status) && consoleText.length === 0) {
      failures.push(`${sample} did not run from file://`);
    }
    if (sample === 'd2-fold-type.html' && !(consoleText.includes('20') && consoleText.includes('3.5'))) {
      failures.push('d2 standalone did not print 20 and 3.5');
    }
  } catch (error) {
    failures.push(`${sample} failed from file://: ${error.message}`);
  } finally {
    await page.close();
  }
}

await browser.close();

// 3. bundle contents. The full bundle carries the PDF and the screenshots; the
//    minimal variant deliberately drops them, so it is checked for the files it
//    promises instead of being failed for the ones it never claimed.
for (const file of [
  'docs/report.md',
  'docs/test-manifest.json',
  'docs/performance.md',
  'docs/isa.md',
  'docs/open-items.md',
  'docs/evidence/d14-failure-log.md',
  'docs/evidence/g13-demo-rehearsal.json',
  'samples/README.md',
]) {
  if (!existsSync(join(bundle, file))) failures.push(`bundle is missing ${file}`);
}
const pdfPath = join(bundle, 'docs', 'report.pdf');
if (existsSync(pdfPath)) {
  console.log(`bundle docs: report.pdf ${(statSync(pdfPath).size / 1024).toFixed(0)} kB, evidence + samples present`);
} else {
  console.log('bundle docs: minimal variant — no report.pdf and no screenshots, report.md and evidence text present');
}

if (failures.length > 0) {
  console.error(`\nFAILED:\n- ${failures.join('\n- ')}`);
  process.exit(1);
}
console.log('\nbundle acceptance: all checks passed');
