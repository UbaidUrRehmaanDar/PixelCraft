import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { NAV_GROUPS } from '../../ui/navigation.ts';
import { openStudio } from './studio.ts';

async function openCompiledStudio(page: Page) {
  await openStudio(page);
  await page.getByRole('button', { name: 'Compile' }).click();
}

test('evaluation dashboard: checklist, viva, demo, self-test and cheat sheets', async ({ page }) => {
  await openCompiledStudio(page);
  await page.getByRole('button', { name: 'Evaluate' }).first().click();

  await page.locator('.nav-item', { hasText: 'Requirement checklist' }).click();
  await expect(page.getByTestId('checklist-table')).toBeVisible();
  await expect(page.getByTestId('checklist-count-pending-teacher')).toHaveText('0');
  await expect(page.getByTestId('checklist-count-owner-decided')).toHaveText('3');
  await expect(page.getByTestId('checklist-count-partial')).toHaveText('0');
  await expect(page.getByTestId('checklist-count-passed')).toContainText('30');
  await page.screenshot({ path: 'doc/evidence/g12-checklist.png' });

  await page.locator('.nav-item', { hasText: 'Viva bank' }).click();
  await expect(page.getByTestId('viva-view')).toBeVisible();
  await expect(page.getByText('58 questions')).toBeVisible();
  await page.getByLabel('Search viva questions').fill('liveness');
  await page.getByRole('button', { name: /liveness analysis/i }).click();
  await expect(page.getByRole('heading', { name: 'What is liveness analysis?' })).toBeVisible();
  await page.screenshot({ path: 'doc/evidence/g12-viva.png' });

  await page.locator('.nav-item', { hasText: 'Demo script' }).click();
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByTestId('demo-step')).toContainText('Compile the D5 animation');
  await expect(page.getByTestId('demo-step')).not.toContainText('not replace');

  await page.locator('.nav-item', { hasText: 'Self-test' }).click();
  await page.getByRole('button', { name: 'Check answers' }).click();
  await expect(page.getByTestId('self-test-result')).toContainText('Score 0 / 12');
  await page.screenshot({ path: 'doc/evidence/g12-self-test.png' });

  await page.locator('.nav-item', { hasText: 'Cheat sheets' }).click();
  await expect(page.getByTestId('cheat-sheets-view')).toContainText('Scanner and DFA');
  await expect(page.getByTestId('cheat-sheets-view')).toContainText('PCASM');
});

test('diagnostic catalogue and origin inspector use real current artifacts', async ({ page }) => {
  await openStudio(page);
  await page.getByTestId('topbar-run').click();
  await expect(page.getByTestId('canvas-status')).toContainText('frame');
  await page.waitForTimeout(400);
  await page.getByRole('button', { name: 'Pause' }).click();
  await page.getByRole('button', { name: 'Evaluate' }).first().click();
  await page.locator('.nav-item', { hasText: 'Diagnostic catalogue' }).click();
  await expect(page.getByTestId('diagnostics-view')).toBeVisible();
  await expect(page.getByTestId('diagnostics-empty')).toBeVisible();
  await expect(page.getByText('Registered codes')).toBeVisible();
  await page.screenshot({ path: 'doc/evidence/g12-diagnostics.png' });
  await page.getByRole('heading', { name: 'Primary-code registry' }).evaluate((element) => element.scrollIntoView({ block: 'start' }));
  await expect(page.getByText('ASM002')).toBeVisible();
  await page.screenshot({ path: 'doc/evidence/g12-diagnostic-codes.png' });

  await page.locator('.nav-item', { hasText: 'Origin inspector' }).click();
  await expect(page.getByTestId('origin-view')).toBeVisible();
  await expect(page.getByTestId('origin-view')).toContainText('observed at runtime');
  const rows = page.getByTestId('origin-table').locator('tbody tr');
  await expect(rows.first()).toBeVisible();
  await rows.first().click();
  await expect(page.locator('.origin-detail')).toContainText('Selected TAC instruction');
  // The token → CST → AST → TAC → assembly → JS join must be present, not implied.
  const chain = page.getByTestId('origin-source-chain');
  await expect(chain).toBeVisible();
  await expect(chain).toContainText('tokens [');
  await expect(chain).toContainText('CST');
  await expect(chain).toContainText('→ assembly [');
  await page.screenshot({ path: 'doc/evidence/g12-origin.png' });
});

test('diagnostic catalogue shows real errors, source caret and phase stop', async ({ page }) => {
  await openStudio(page);
  await page.locator('.cm-content').click();
  await page.keyboard.press('Control+A');
  await page.keyboard.insertText('let x:int = @;');
  await page.getByRole('button', { name: 'Compile' }).click();
  await page.getByRole('button', { name: 'Evaluate' }).first().click();
  await page.locator('.nav-item', { hasText: 'Diagnostic catalogue' }).click();
  await expect(page.getByTestId('diagnostics-table')).toContainText('LEX001');
  await expect(page.locator('.caret-excerpt')).toContainText('^');
  await expect(page.getByText('Syntax').first()).toBeVisible();
  await expect(page.getByTestId('diagnostics-view')).toContainText('not run');
});

test('all remaining syntax, export and error destinations are real pages', async ({ page }) => {
  await openCompiledStudio(page);
  await page.getByRole('button', { name: 'Syntax' }).first().click();
  for (const label of ['FIRST & FOLLOW', 'LR(0)', 'SLR(1)', 'CLR(1)', 'LALR(1)', 'Operator precedence', 'Ambiguity']) {
    await page.locator('.nav-item', { hasText: label }).click();
    await expect(page.getByRole('button', { name: 'Analyze grammar' })).toBeVisible();
  }
  await page.locator('.nav-item', { hasText: 'FIRST & FOLLOW' }).click();
  await page.getByRole('button', { name: 'Analyze grammar' }).click();
  await expect(page.getByRole('heading', { name: 'Nullable, FIRST and FOLLOW' }).first()).toBeVisible();

  await page.locator('.nav-item', { hasText: 'Parser comparison' }).click();
  await expect(page.getByTestId('parser-comparison-view')).toBeVisible();

  await page.getByRole('button', { name: 'Target' }).first().click();
  await page.locator('.nav-item', { hasText: 'Target errors' }).click();
  await expect(page.getByTestId('diagnostics-view')).toBeVisible();

  await page.getByRole('button', { name: 'Execution' }).first().click();
  await page.locator('.nav-item', { hasText: 'Export HTML' }).click();
  await expect(page.getByTestId('export-view')).toBeVisible();
  await expect(page.getByTestId('export-html-button')).toBeVisible();

  const homeGroup = page.getByRole('button', { name: 'Home' }).first();
  if ((await homeGroup.getAttribute('aria-expanded')) !== 'true') await homeGroup.click();
  await page.locator('.nav-item', { hasText: 'Splash replay' }).click();
  await expect(page.getByRole('dialog', { name: /PixelCraft/i }).or(page.locator('.splash'))).toBeVisible();
});


test('every sidebar destination resolves to a real page', async ({ page }) => {
  await openStudio(page);
  await page.setViewportSize({ width: 1440, height: 1000 });
  for (const group of NAV_GROUPS) {
    const title = page.locator('.nav-group-title', { hasText: group.label });
    if ((await title.getAttribute('aria-expanded')) !== 'true') await title.click();
    for (const item of group.items) {
      await page.locator('.nav-item').filter({ hasText: item.label }).first().click();

      if (item.id === 'splash') {
        await expect(page.locator('.splash')).toBeVisible();
        await page.getByRole('button', { name: 'Skip' }).click();
      }
      await expect(page.locator('.phase-area h1, .phase-area h2').first()).toBeVisible();
      await expect(page.locator('.phase-area')).not.toContainText('Planned for');
    }
  }
});
