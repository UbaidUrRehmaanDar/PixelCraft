import { writeFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { DEMO_STEPS } from '../../evaluation/demo.ts';
import { openStudio } from './studio.ts';

/**
 * Automated rehearsal of the twelve demo steps: each step is selected in the
 * Demo walkthrough, its "Open <route>" button is pressed, and the resulting
 * page must be real (a heading exists and no placeholder text is shown).
 *
 * This proves the demo script matches the shipped UI. It does NOT replace the
 * rehearsal on the teacher's presentation machine (that stays `not tested` in
 * the release checklist) and it does not record the spoken cues.
 */
async function openDemoScript(page: Page) {
  const group = page.getByRole('button', { name: 'Evaluate' }).first();
  if ((await group.getAttribute('aria-expanded')) !== 'true') await group.click();
  await page.locator('.nav-item', { hasText: 'Demo script' }).click();
  await expect(page.getByTestId('demo-view')).toBeVisible();
}

test('all twelve demo steps open real pages', async ({ page }) => {
  test.setTimeout(120_000);
  await openStudio(page);
  await page.getByRole('button', { name: 'Compile' }).click();
  await openDemoScript(page);

  const results: Array<{
    id: string;
    title: string;
    route: string;
    heading: string;
    ms: number;
    status: 'opened';
  }> = [];

  for (const step of DEMO_STEPS) {
    await page.locator('.demo-list-row', { hasText: step.id }).click();
    await expect(page.getByTestId('demo-step')).toContainText(step.title);
    const started = Date.now();
    await page.getByTestId('demo-open').click();
    const headingLocator = page.locator('.phase-area h1, .phase-area h2').first();
    await expect(headingLocator).toBeVisible({ timeout: 10_000 });
    const heading = ((await headingLocator.textContent()) ?? '').trim();
    expect(heading.length, `${step.id} must render a heading`).toBeGreaterThan(0);
    await expect(page.locator('.phase-area')).not.toContainText('Planned for');
    results.push({
      id: step.id,
      title: step.title,
      route: step.route,
      heading,
      ms: Date.now() - started,
      status: 'opened',
    });

    await openDemoScript(page);
  }

  expect(results).toHaveLength(DEMO_STEPS.length);
  writeFileSync(
    'doc/evidence/g13-demo-rehearsal.json',
    `${JSON.stringify(
      {
        recordedAt: new Date().toISOString(),
        kind: 'automated walkthrough (Playwright, local dev server)',
        notCovered:
          'presentation-machine rehearsal, projector/resolution checks and spoken cues are still manual',
        steps: results,
      },
      null,
      2,
    )}\n`,
  );
});
