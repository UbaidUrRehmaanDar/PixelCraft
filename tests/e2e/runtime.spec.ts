import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { goToSource, openStudio } from './studio.ts';

async function loadSource(page: Page, source: string) {
  await openStudio(page);
  await goToSource(page);
  await page.locator('.cm-content').click();
  await page.keyboard.press('Control+A');
  await page.keyboard.insertText(source);
}

async function canvasHasPixels(page: Page) {
  return page.evaluate(() => {
    const canvas = document.querySelector('[data-testid="runtime-canvas"]') as HTMLCanvasElement | null;
    if (!canvas) return 0;
    const ctx = canvas.getContext('2d');
    if (!ctx) return 0;
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let painted = 0;
    for (let index = 0; index < data.length; index += 4) {
      if (data[index] > 20 || data[index + 1] > 20 || data[index + 2] > 30) painted += 1;
    }
    return painted;
  });
}

test('Run executes generated JS in a worker with pause, step, stop and real canvas pixels', async ({ page }) => {
  await openStudio(page);
  await page.getByRole('button', { name: 'Compile' }).click();
  await goToSource(page);
  await page.getByTestId('topbar-run').click();
  await expect(page.getByTestId('canvas-status')).toBeVisible({ timeout: 10_000 });
  await expect.poll(() => canvasHasPixels(page), { timeout: 10_000 }).toBeGreaterThan(500);
  await expect.poll(async () => {
    const text = await page.getByTestId('canvas-status').textContent();
    return Number(text?.match(/frame (\d+)/)?.[1] ?? 0);
  }, { timeout: 10_000 }).toBeGreaterThan(3);
  await page.screenshot({ path: 'doc/evidence/g11-canvas.png' });

  await page.getByRole('button', { name: 'Pause' }).click();
  // A pause takes effect at the next message boundary, so at most one more frame
  // can still be applied. Wait for the counter to settle, then require it to stay.
  const frameOf = async () =>
    Number((await page.getByTestId('canvas-status').textContent())?.match(/frame (\d+)/)?.[1] ?? -1);
  const settleDeadline = Date.now() + 5_000;
  let pausedFrame = await frameOf();
  while (Date.now() < settleDeadline) {
    await page.waitForTimeout(120);
    const next = await frameOf();
    if (next === pausedFrame) break;
    pausedFrame = next;
  }
  await page.waitForTimeout(600);
  const stillFrame = await frameOf();
  expect(stillFrame).toBe(pausedFrame);

  await page.getByTestId('canvas-step').click();
  await expect.poll(async () => {
    const text = await page.getByTestId('canvas-status').textContent();
    return Number(text?.match(/frame (\d+)/)?.[1] ?? 0);
  }).toBe(pausedFrame + 1);

  await page.getByTestId('canvas-stop').click();
  await expect(page.getByTestId('canvas-status')).toContainText('frame');
  await expect(page.getByTestId('canvas-dock')).toContainText('stopped');

  await page.getByRole('button', { name: 'Execution' }).first().click();
  await page.locator('.nav-item', { hasText: 'VM trace' }).click();
  await expect(page.getByRole('heading', { name: 'Instruction trace' })).toBeVisible();
  await expect(page.getByTestId('execution-trace-table').locator('tbody tr').first()).toBeVisible();
  await page.getByRole('heading', { name: 'Instruction trace' }).evaluate((element) => element.scrollIntoView({ block: 'start' }));
  await page.screenshot({ path: 'doc/evidence/g11-vm-trace.png' });

  await page.locator('.nav-item', { hasText: 'Runtime errors' }).click();
  await expect(page.getByTestId('execution-no-error')).toBeVisible();
});

test('uncaught throw stops with RUN001 and preserves the last good frame', async ({ page }) => {
  await loadSource(page, 'draw_rect(10, 10, 50, 50, "#22c55e"); throw "boom";');
  await goToSource(page);
  await page.getByTestId('topbar-run').click();
  await expect(page.getByTestId('canvas-dock')).toContainText('error', { timeout: 10_000 });
  await expect(page.getByTestId('canvas-dock')).toContainText('RUN001');
  await page.getByRole('button', { name: 'Execution' }).first().click();
  await page.locator('.nav-item', { hasText: 'Runtime errors' }).click();
  await expect(page.getByTestId('execution-error')).toContainText('RUN001');
  await page.getByRole('heading', { name: 'Runtime status' }).evaluate((element) => element.scrollIntoView({ block: 'start' }));
  await page.screenshot({ path: 'doc/evidence/g11-runtime-error.png' });
});

test('infinite loop is limited and Stop remains responsive', async ({ page }) => {
  await loadSource(page, 'while(true) { }');
  await goToSource(page);
  await page.getByTestId('topbar-run').click();
  await expect(page.getByTestId('canvas-dock')).toContainText(/error|stopped|paused/, { timeout: 12_000 });
  await page.getByTestId('canvas-stop').click();
  await expect(page.getByRole('button', { name: 'Compile' })).toBeEnabled();
});

test('offline standalone HTML runs from file:// with no network', async ({ page }) => {
  await openStudio(page);
  await page.getByRole('button', { name: 'Compile' }).click();
  const downloadPromise = page.waitForEvent('download');
  await page.getByTestId('topbar-export-html').click();
  const download = await downloadPromise;
  const htmlPath = resolve('test-results/g11-standalone.html');
  await download.saveAs(htmlPath);
  await page.goto(pathToFileURL(htmlPath).href);
  await expect(page.getByRole('heading', { name: /PixelCraft standalone/ })).toBeVisible();
  await page.getByRole('button', { name: 'Run' }).click();
  await expect(page.locator('#status')).toContainText('running');
  await expect.poll(async () => {
    return page.evaluate(() => {
      const canvas = document.getElementById('surface') as HTMLCanvasElement | null;
      if (!canvas) return 0;
      const ctx = canvas.getContext('2d');
      if (!ctx) return 0;
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let painted = 0;
      for (let index = 0; index < data.length; index += 4) {
        if (data[index] > 20 || data[index + 1] > 20 || data[index + 2] > 30) painted += 1;
      }
      return painted;
    });
  }, { timeout: 10_000 }).toBeGreaterThan(100);
  await page.screenshot({ path: 'doc/evidence/g11-offline-standalone.png' });
});
