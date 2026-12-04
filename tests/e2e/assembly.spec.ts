import { expect, test } from '@playwright/test';

test('PCASM assembly, verifier and reference VM are real', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1300 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Skip' }).click();
  await page.locator('.cm-content').click();
  await page.keyboard.press('Control+A');
  await page.keyboard.insertText('print(2+3);');
  await page.getByRole('button', { name: 'Compile' }).click();
  await expect(page.getByText(/Assembly ok:/).first()).toBeVisible();
  await expect(page.getByText(/Assembly: ok/).first()).toBeVisible();

  await page.getByRole('button', { name: 'Target' }).first().click();
  await page.locator('.nav-item', { hasText: 'PCASM assembly' }).click();
  await expect(page.getByRole('heading', { name: 'Generated text' })).toBeVisible();
  await expect(page.getByText(/HOSTV print/).first()).toBeVisible();
  await page.getByRole('heading', { name: 'Generated text' }).evaluate((el) => el.scrollIntoView({ block: 'start' }));
  await page.screenshot({ path: 'doc/evidence/g9-assembly.png' });
  await page.getByRole('heading', { name: 'Reference VM result' }).evaluate((el) => el.scrollIntoView({ block: 'start' }));
  await page.screenshot({ path: 'doc/evidence/g9-reference-vm.png' });

  await page.locator('.nav-item', { hasText: 'Assembler & labels' }).click();
  await expect(page.getByRole('heading', { name: 'Verifier results' })).toBeVisible();
  await page.getByRole('heading', { name: 'Verifier results' }).evaluate((el) => el.scrollIntoView({ block: 'start' }));
  await page.screenshot({ path: 'doc/evidence/g9-verifier.png' });

  await page.getByLabel('Editable assembly').scrollIntoViewIfNeeded();
  const editor = page.getByLabel('Editable assembly');
  const original = await editor.inputValue();
  expect(original).toContain('.const c0 int 5');
  await editor.fill(original.replace('.const c0 int 5', '.const c0 int 7'));
  await page.getByRole('button', { name: 'Reassemble lab text' }).click();
  await expect(page.getByText(/Assembler: ok/).first()).toBeVisible();
  await expect(page.getByTestId('vm-output').last()).toContainText('7');
  await page.getByRole('heading', { name: 'Console output' }).last().evaluate((el) => el.scrollIntoView({ block: 'start' }));
  await page.screenshot({ path: 'doc/evidence/g9-mutation.png' });

  await editor.fill(original.replace('RETV', 'BOGUS'));
  await page.getByRole('button', { name: 'Reassemble lab text' }).click();
  await expect(page.getByText(/ASM002/).first()).toBeVisible();
  await page.getByText(/No program was produced/).scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'doc/evidence/g9-invalid-opcode.png' });
});
