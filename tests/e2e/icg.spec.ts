import { expect, test } from '@playwright/test';

test('ICG views show real TAC, CFG and interpreter output', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1300 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Skip' }).click();
  await page.getByRole('button', { name: 'Compile' }).click();
  await expect(page.getByText(/TAC OK:/).first()).toBeVisible();
  await expect(page.getByText(/ICG: ok/).first()).toBeVisible();

  await page.getByRole('button', { name: 'ICG' }).first().click();
  await page.locator('.nav-item', { hasText: 'Three-address code' }).click();
  await page.getByLabel('IR function').selectOption({ index: 1 });
  await expect(page.getByRole('heading', { name: 'Three-address code' }).first()).toBeVisible();
  await expect(page.getByText(/Unoptimized IR/)).toBeVisible();
  await page.screenshot({ path: 'doc/evidence/g6-tac.png', fullPage: true });

  await page.locator('.nav-item', { hasText: 'Backpatching' }).click();
  await expect(page.getByRole('heading', { name: 'Actual patch log' })).toBeVisible();
  await page.screenshot({ path: 'doc/evidence/g6-backpatching.png', fullPage: true });

  await page.locator('.nav-item', { hasText: 'Basic blocks' }).click();
  await expect(page.getByRole('heading', { name: 'Basic blocks' }).first()).toBeVisible();
  await page.screenshot({ path: 'doc/evidence/g6-basic-blocks.png', fullPage: true });

  await page.locator('.nav-item', { hasText: 'CFG' }).click();
  await expect(page.getByRole('heading', { name: /control-flow graph/ })).toBeVisible();
  await page.screenshot({ path: 'doc/evidence/g6-cfg.png', fullPage: true });

  await page.locator('.nav-item', { hasText: 'TAC interpreter' }).click();
  await page.getByLabel('Render ticks').fill('2');
  await page.getByRole('button', { name: 'Run TAC' }).click();
  await expect(page.getByText('Console output')).toBeVisible();
  await expect(page.getByText(/Peak frames/)).toBeVisible();
  await page.screenshot({ path: 'doc/evidence/g6-tac-interpreter.png', fullPage: true });
});
