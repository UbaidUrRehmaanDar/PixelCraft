import { expect, test } from '@playwright/test';

test('semantic analysis resolves symbols and shows frames', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1300 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Skip' }).click();
  await page.getByRole('button', { name: 'Compile' }).click();
  await expect(page.getByText(/Semantic OK:/).first()).toBeVisible();
  await expect(page.getByText(/Semantic: ok/).first()).toBeVisible();

  await page.getByRole('button', { name: 'Semantic' }).first().click();
  await page.locator('.nav-item', { hasText: 'Symbol table' }).click();
  await expect(page.getByRole('heading', { name: 'Symbol table and scopes' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Scope tree' })).toBeVisible();
  await expect(page.getByText('sym:1').first()).toBeVisible();
  await page.screenshot({ path: 'doc/evidence/g5-symbol-table.png', fullPage: true });

  await page.locator('.nav-item', { hasText: 'SDD / SDT' }).click();
  await expect(page.getByRole('heading', { name: 'Binary-to-decimal SDD lab' })).toBeVisible();
  await expect(page.getByText('11').first()).toBeVisible();
  await page.screenshot({ path: 'doc/evidence/g5-sdd.png', fullPage: true });

  await page.locator('.nav-item', { hasText: 'Activation records' }).click();
  await expect(page.getByRole('heading', { name: 'Conceptual activation frames' })).toBeVisible();
  await page.screenshot({ path: 'doc/evidence/g5-activation.png', fullPage: true });
});
