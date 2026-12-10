import { expect } from '@playwright/test';
import type { Page } from '@playwright/test';

/**
 * The splash screen auto-dismisses after ~1.6 s and also closes on any key
 * press, so a plain `Skip`.click() races the timer: under parallel load the
 * element can detach mid-click ("element was detached from the DOM").
 *
 * Dismiss it only when it is actually open, ignore a click that loses the race,
 * and wait for the Compile control that proves the shell is ready.
 */
export async function skipSplash(page: Page): Promise<void> {
  const skip = page.getByRole('button', { name: 'Skip' });
  if (await skip.isVisible().catch(() => false)) {
    await skip.click({ timeout: 5_000 }).catch(() => {
      /* the splash closed itself before the click landed */
    });
  }
  await expect(page.getByRole('button', { name: 'Compile', exact: true })).toBeVisible({
    timeout: 20_000,
  });
}

/** Open the Studio at a presentation-sized viewport with the splash dismissed. */
export async function openStudio(page: Page): Promise<void> {
  await page.setViewportSize({ width: 1440, height: 1300 });
  await page.goto('/');
  await skipSplash(page);
}
