import { expect, test } from '@playwright/test';

test('grammar lab computes real LL(1) and LR tables', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Skip' }).click();
  await page.getByRole('button', { name: 'Grammar Lab' }).first().click();
  await page.locator('.nav-item', { hasText: 'Paste any grammar' }).click();
  await expect(page.getByRole('heading', { name: 'Paste any grammar' })).toBeVisible();

  await page.getByRole('button', { name: 'Analyze grammar' }).click();
  await expect(page.getByRole('heading', { name: 'LL(1) table' })).toBeVisible();
  await expect(page.getByText(/Conflict-free table/)).toBeVisible();
  await page.screenshot({ path: 'doc/evidence/g4-grammar-lab-ll1.png', fullPage: true });

  const preset = page.getByLabel('Grammar preset');
  await preset.selectOption({ label: 'CLR(1) but not LALR(1)' });
  await page.getByLabel('Analysis').selectOption('lalr');
  await page.getByRole('button', { name: 'Analyze grammar' }).click();
  await expect(page.getByRole('heading', { name: 'LALR(1)' })).toBeVisible();
  await expect(page.getByText(/Canonical LR\(1\) had/)).toBeVisible();
  await page.screenshot({ path: 'doc/evidence/g4-grammar-lab-lalr.png', fullPage: true });

  await preset.selectOption({ label: 'Operator grammar' });
  await page.getByLabel('Analysis').selectOption('operator');
  await page.getByRole('button', { name: 'Analyze grammar' }).click();
  await expect(page.getByText('accepted')).toBeVisible();
  await page.screenshot({ path: 'doc/evidence/g4-grammar-lab-operator.png', fullPage: true });
});
