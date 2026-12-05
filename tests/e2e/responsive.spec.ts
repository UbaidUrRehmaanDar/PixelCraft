import { expect, test } from '@playwright/test';
import { NAV_GROUPS } from '../../ui/navigation.ts';
import { openStudio } from './studio.ts';

/**
 * Presentation-sized viewports. The checklist previously said "measured at
 * 1440×1300 only"; a projector is usually 1366×768 or 1920×1080, so both are
 * checked here for horizontal overflow and a usable shell.
 *
 * "No horizontal overflow" is measured on the document element, and any element
 * wider than the viewport is reported by tag/class so a failure is actionable.
 * Deliberate `.table-wrap` scroll regions are exempt because they scroll inside
 * themselves by design.
 */
const VIEWPORTS = [
  { width: 1366, height: 768, label: '1366x768' },
  { width: 1920, height: 1080, label: '1920x1080' },
] as const;

for (const viewport of VIEWPORTS) {
  test(`layout fits a ${viewport.label} presentation viewport`, async ({ page }) => {
    test.setTimeout(120_000);
    await openStudio(page);
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.getByRole('button', { name: 'Compile' }).click();
    await expect(page.getByText(/Assembly ok:/).first()).toBeVisible();

    const overflow = await page.evaluate(() => {
      const documentOverflow = document.documentElement.scrollWidth - document.documentElement.clientWidth;
      const offenders: string[] = [];
      for (const element of Array.from(document.querySelectorAll<HTMLElement>('body *'))) {
        if (element.closest('.table-wrap')) continue;
        const rect = element.getBoundingClientRect();
        if (rect.width === 0) continue;
        if (rect.right > window.innerWidth + 1) {
          offenders.push(`${element.tagName.toLowerCase()}.${element.className || '(no class)'}`);
        }
      }
      return { documentOverflow, offenders: offenders.slice(0, 5) };
    });
    expect(overflow.offenders, `elements wider than a ${viewport.label} viewport`).toEqual([]);
    expect(overflow.documentOverflow, 'document scrolls horizontally').toBeLessThanOrEqual(0);

    // Every sidebar destination must still render at this size.
    for (const group of NAV_GROUPS) {
      const title = page.locator('.nav-group-title', { hasText: group.label });
      if ((await title.getAttribute('aria-expanded')) !== 'true') await title.click();
      for (const item of group.items) {
        await page.locator('.nav-item').filter({ hasText: item.label }).first().click();
        if (item.id === 'splash') {
          await expect(page.locator('.splash')).toBeVisible();
          await expect(page.getByRole('button', { name: 'Skip' })).toBeVisible();
          await page.keyboard.press('Escape');
          continue;
        }
        await expect(page.locator('.phase-area h1, .phase-area h2').first()).toBeVisible();
        const width = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(width, `${item.label} overflows at ${viewport.label}`).toBeLessThanOrEqual(0);
      }
    }
  });
}
