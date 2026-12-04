import { expect, test } from '@playwright/test';

test('target views show liveness, interference, spills and frames', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1300 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Skip' }).click();
  await page.locator('.cm-content').click();
  await page.keyboard.press('Control+A');
  await page.keyboard.insertText('canvas(800,600); let i:int=0; while(i<4){ draw_rect(i,0,100,50,"#3b82f6"); i+=1; }');
  await page.getByRole('button', { name: 'Compile' }).click();
  await expect(page.getByText(/Target ok:/).first()).toBeVisible();
  await expect(page.getByText(/Target: ok/).first()).toBeVisible();

  await page.getByRole('button', { name: 'Target' }).first().click();
  await page.locator('.nav-item', { hasText: 'Liveness' }).click();
  await expect(page.getByRole('heading', { name: 'Fixed-point result' })).toBeVisible();
  await page.screenshot({ path: 'doc/evidence/g8-liveness.png', fullPage: true });

  await page.locator('.nav-item', { hasText: 'Interference graph' }).click();
  await expect(page.getByRole('columnheader', { name: 'Degree' })).toBeVisible();
  await page.screenshot({ path: 'doc/evidence/g8-interference.png', fullPage: true });

  await page.locator('.nav-item', { hasText: 'Register allocation' }).click();
  await expect(page.getByRole('heading', { name: 'Greedy colouring order' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Spills' })).toBeVisible();
  await page.getByRole('heading', { name: 'Greedy colouring order' }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'doc/evidence/g8-regalloc.png' });

  await page.getByLabel('Allocatable registers').selectOption('1');
  await expect(page.getByText(/Register budget changed to 1/).first()).toBeVisible();
  await page.screenshot({ path: 'doc/evidence/g8-register-budget.png', fullPage: true });

  await page.getByLabel('Allocatable registers').selectOption('4');
  await page.locator('.nav-item', { hasText: 'Frame layout' }).click();
  await expect(page.getByRole('heading', { name: /Activation frame/ })).toBeVisible();
  await page.screenshot({ path: 'doc/evidence/g8-frame-layout.png', fullPage: true });
});
