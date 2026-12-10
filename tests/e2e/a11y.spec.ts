import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { openStudio } from './studio.ts';

/**
 * Accessibility regression guard. The full audit (`npm run release:a11y`) scans
 * all 73 screens against the packaged bundle; this spec re-checks a
 * representative set on every CI run, because the two most common regressions
 * here are silent (a new colour token and a new scrollable pane).
 *
 * axe-core is injected as a blob script: the Studio ships a CSP that forbids
 * inline scripts.
 */
const require = createRequire(import.meta.url);
const axeSource = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

const PAGES: Array<[string, string]> = [
  ['Home', 'Overview'],
  ['Lexical', 'Token table'],
  ['Syntax', 'LALR(1)'],
  ['Semantic', 'Annotated tree'],
  ['Target', 'PCASM assembly'],
  ['Execution', 'VM trace'],
  ['Grammar Lab', 'Paste any grammar'],
  ['Evaluate', 'Release evidence'],
];

async function scan(page: Page) {
  await page.evaluate(
    (source) =>
      new Promise<void>((resolve, reject) => {
        const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
        const script = document.createElement('script');
        script.src = url;
        script.onload = () => {
          URL.revokeObjectURL(url);
          resolve();
        };
        script.onerror = () => reject(new Error('axe-core failed to load'));
        document.head.appendChild(script);
      }),
    axeSource,
  );
  return page.evaluate(async () => {
    type AxeNode = { target: Array<string | string[]> };
    type AxeViolation = { id: string; impact: string | null; help: string; nodes: AxeNode[] };
    const axe = (window as unknown as {
      axe: { run: (context: Document, options: unknown) => Promise<{ violations: AxeViolation[] }> };
    }).axe;
    const results = await axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
    });
    return results.violations.map((violation: AxeViolation) => ({
      id: violation.id,
      impact: violation.impact,
      help: violation.help,
      targets: violation.nodes.slice(0, 3).map((node: AxeNode) => node.target.join(' ')),
    }));
  });
}

test('representative screens have no serious WCAG A/AA violations', async ({ page }) => {
  test.setTimeout(180_000);
  await openStudio(page);
  // Scan settled colours, not elements mid-reveal.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.getByRole('button', { name: 'Compile' }).click();
  await expect(page.getByText(/Assembly ok:/).first()).toBeVisible({ timeout: 30_000 });

  const failures: string[] = [];
  const check = async (label: string) => {
    const violations = await scan(page);
    for (const violation of violations) {
      if (violation.impact === 'serious' || violation.impact === 'critical') {
        failures.push(`${label}: ${violation.id} — ${violation.help} (${violation.targets.join(', ')})`);
      }
    }
  };

  await check('startup');
  for (const [group, item] of PAGES) {
    const groupButton = page.getByRole('button', { name: group }).first();
    if ((await groupButton.getAttribute('aria-expanded')) !== 'true') await groupButton.click();
    await page.locator('.nav-item', { hasText: item }).first().click();
    await page.waitForTimeout(100);
    await check(`${group} → ${item}`);
  }

  expect(failures, `axe-core violations:\n${failures.join('\n')}`).toEqual([]);
});
