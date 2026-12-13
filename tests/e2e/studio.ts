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

/**
 * Asserts the destination just opened is a real page, not a placeholder.
 *
 * Most pages prove that with a heading inside `.phase-area`. "Source & run" is
 * the editor page by design: it is the notepad plus the results tray and
 * carries no page heading, so its notepad is accepted as the visible content.
 */
export async function expectRealDestination(page: Page): Promise<void> {
  const heading = page.locator('.phase-area h1, .phase-area h2').first();
  const notepad = page.locator('.cm-content');
  await expect(heading.or(notepad)).toBeVisible({ timeout: 10_000 });
  if (await heading.isVisible().catch(() => false)) {
    await expect(page.locator('.phase-area')).not.toContainText('Planned for');
  }
}

/**
 * Switch to "Source & run", the only page that carries the editor, the compile
 * summary and the canvas dock. Every other page is a read-only inspection view,
 * so anything that types source or reads run output has to come through here.
 */
export async function goToSource(page: Page): Promise<void> {
  const item = page.locator('.nav-item', { hasText: 'Source & run' });
  // Only one nav group is expanded at a time and this item lives under "Home",
  // so it is not in the DOM when another group is open.
  if (!(await item.isVisible().catch(() => false))) {
    await page.locator('.nav-group-title', { hasText: 'Home' }).click();
  }
  await item.click();
  await expect(page.locator('.cm-content')).toBeVisible({ timeout: 10_000 });
}
