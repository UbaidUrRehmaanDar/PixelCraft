import { expect, test } from '@playwright/test';
import { goToSource, openStudio } from './studio.ts';

test('optimization views show real folds, DAG and loop labs', async ({ page }) => {
  await openStudio(page);
  await page.getByRole('button', { name: 'Compile' }).click();
  await expect(page.getByText(/Optimize OK:/).first()).toBeVisible();
  await expect(page.getByText(/Optimize: ok/).first()).toBeVisible();

  await goToSource(page);
  await page.locator('.cm-content').click();
  await page.keyboard.press('Control+A');
  await page.keyboard.insertText('let x:int=10+5*2; print(x); print(x*3+x*3);');
  await page.getByRole('button', { name: 'Compile' }).click();
  await expect(page.getByText(/Optimize OK:/).first()).toBeVisible();

  await page.getByRole('button', { name: 'Optimize' }).first().click();
  await page.locator('.nav-item', { hasText: 'Constant folding' }).click();
  await expect(page.getByRole('heading', { name: 'Constant folding' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Fold records' })).toBeVisible();
  await page.screenshot({ path: 'doc/evidence/g7-constant-folding.png', fullPage: true });

  await page.locator('.nav-item', { hasText: 'DAG' }).click();
  await expect(page.getByRole('heading', { name: 'Block DAG' })).toBeVisible();
  await page.screenshot({ path: 'doc/evidence/g7-dag.png', fullPage: true });

  await goToSource(page);
  await page.locator('.cm-content').click();
  await page.keyboard.press('Control+A');
  await page.keyboard.insertText('let i:int=0; let total:int=0; while(i<4){ total+=i; i+=1; } print(total);');
  await page.getByRole('button', { name: 'Compile' }).click();
  await expect(page.getByText(/Optimize OK:/).first()).toBeVisible();

  await page.getByRole('button', { name: 'Optimize' }).first().click();
  await page.locator('.nav-item', { hasText: 'Loop labs' }).click();
  await expect(page.getByRole('heading', { name: 'Detected natural loops' })).toBeVisible();
  await page.getByLabel('Lab').selectOption('unroll');
  await expect(page.getByText(/Lab equivalence:/)).toBeVisible();
  await page.getByRole('heading', { name: 'Transformation lab' }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'doc/evidence/g7-loop-lab.png' });

  await page.locator('.nav-item', { hasText: 'Before / after' }).click();
  await expect(page.getByRole('heading', { name: 'Equivalence evidence' })).toBeVisible();
  await page.getByRole('heading', { name: 'Equivalence evidence' }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'doc/evidence/g7-before-after.png' });
});
