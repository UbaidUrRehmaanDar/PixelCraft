import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { openStudio } from './studio.ts';

async function thereArePixels(page: Page) {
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
}

test('release evidence page links real samples and the recorded manifest', async ({ page }) => {
  await openStudio(page);
  await page.getByRole('button', { name: 'Evaluate' }).first().click();
  await page.locator('.nav-item', { hasText: 'Release evidence' }).click();
  await expect(page.getByTestId('release-view')).toBeVisible();
  await expect(page.getByTestId('release-count-pending-teacher')).toHaveText('3');
  await expect(page.getByTestId('release-view')).toContainText('G13 acceptance incomplete');
  await expect(page.getByTestId('release-table')).toContainText('Assembly text is genuinely required');
  await page.screenshot({ path: 'doc/evidence/g13-release.png' });

  const manifest = await page.request.get('/release/test-manifest.json');
  expect(manifest.ok()).toBe(true);
  const data = (await manifest.json()) as { unitTests: number; e2eTests: number; commit: string };
  expect(data.unitTests).toBeGreaterThan(250);
  expect(data.e2eTests).toBeGreaterThan(10);
  expect(data.commit.length).toBeGreaterThan(5);

  // The rendered page must show the same numbers and commit as the served file.
  const facts = page.locator('.release-facts');
  await expect(facts).toContainText(`${data.unitTests} tests`);
  await expect(facts).toContainText(`${data.e2eTests} tests`);
  await expect(facts).toContainText(data.commit);
});

test('checked-in standalone D5 sample runs offline from the release folder', async ({ page }) => {
  await page.goto('/release/d5-animation.html');
  await page.getByRole('button', { name: 'Run' }).click();
  await expect(page.locator('#status')).toContainText('running');
  await expect.poll(() => thereArePixels(page), { timeout: 10_000 }).toBeGreaterThan(100);
  await page.getByRole('button', { name: 'Pause' }).click();
  await expect(page.locator('#status')).toContainText('paused');
});
