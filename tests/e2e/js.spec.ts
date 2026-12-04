import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

test('assembly-to-JavaScript mapping and generated module are real', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1300 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Skip' }).click();
  await page.locator('.cm-content').click();
  await page.keyboard.press('Control+A');
  await page.keyboard.insertText('print(2+3);');
  await page.getByRole('button', { name: 'Compile' }).click();
  await expect(page.getByText(/JS: ok/).first()).toBeVisible();

  await page.getByRole('button', { name: 'Target' }).first().click();
  await page.locator('.nav-item', { hasText: 'Assembly → JS map' }).click();
  await expect(page.getByRole('heading', { name: 'Instruction mapping' })).toBeVisible();
  await page.getByRole('heading', { name: 'Instruction mapping' }).evaluate((el) => el.scrollIntoView({ block: 'start' }));
  await page.screenshot({ path: 'doc/evidence/g10-asm-js-map.png' });

  await page.locator('.nav-item', { hasText: 'Generated JavaScript' }).click();
  await expect(page.getByRole('heading', { name: 'Generated module' })).toBeVisible();
  await expect(page.getByText(/switch \(f.fn/).first()).toBeVisible();
  await page.getByRole('heading', { name: 'Generated module' }).evaluate((el) => el.scrollIntoView({ block: 'start' }));
  await page.screenshot({ path: 'doc/evidence/g10-generated-js.png' });

  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download .js' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('pixelcraft-program.js');
  const path = await download.path();
  expect(path).not.toBeNull();
  if (path) {
    const text = readFileSync(path, 'utf8');
    expect(text).toContain('PixelCraftCreateProgram');
    expect(text).toContain('PCASM');
  }
});
