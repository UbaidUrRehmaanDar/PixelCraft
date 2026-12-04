import { expect, test } from '@playwright/test';

test('studio shell, lexer and keyword registry are real', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Skip' }).click();
  await expect(page.getByRole('heading', { name: 'PixelCraft Compiler Studio' })).toBeVisible();

  await page.getByRole('button', { name: 'Compile' }).click();
  await expect(page.getByText(/Lexical analysis OK:/).first()).toBeVisible();
  await expect(page.getByText(/scanned/).first()).toBeVisible();

  await page.getByRole('button', { name: 'Reserved words' }).click();
  await expect(page.getByTestId('keyword-card')).toHaveCount(37);

  await page.getByRole('button', { name: 'Lexical' }).click();
  await page.getByRole('button', { name: 'Token table' }).click();
  await expect(page.getByRole('heading', { name: 'Token table' })).toBeVisible();
  await expect(page.getByText(/Spans are UTF-16 offsets/)).toBeVisible();
});
