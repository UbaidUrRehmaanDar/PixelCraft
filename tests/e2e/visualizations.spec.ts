import { expect, test } from '@playwright/test';
import { openStudio } from './studio.ts';

test('master DFA renders an interactive graph and simulates input', async ({ page }) => {
  await openStudio(page);
  await page.getByRole('button', { name: 'Lexical' }).first().click();
  await page.locator('.nav-item', { hasText: 'Complete DFA' }).click();
  await expect(page.getByRole('heading', { name: 'Master DFA' })).toBeVisible();

  const flow = page.locator('.flow-graph .react-flow');
  await expect(flow).toBeVisible({ timeout: 15_000 });
  await expect(flow.locator('.react-flow__node')).toHaveCount(20, { timeout: 15_000 });
  await expect(flow.locator('.react-flow__edge').first()).toBeVisible();
  await expect(flow.locator('.react-flow__minimap')).toBeVisible();
  await expect(flow.locator('.react-flow__controls')).toBeVisible();
  await page.screenshot({ path: 'test-results/viz-dfa-graph.png', fullPage: true });

  await page.getByLabel('Test string').fill('abc');
  await page.getByRole('button', { name: 'Step' }).click();
  await page.getByRole('button', { name: 'Step' }).click();
  await page.getByRole('button', { name: 'Step' }).click();
  await expect(page.getByText(/Accepted/)).toBeVisible();
  await expect(page.getByLabel('States visited')).toContainText('SIDIDID');
  await expect(flow.locator('.react-flow__edge.is-active')).toHaveCount(1);

  await flow.locator('.react-flow__node', { hasText: /^ID$/ }).first().click();
  const inspector = page.getByTestId('flow-inspector');
  await expect(inspector).toContainText('State ID');
  await expect(inspector).toContainText('Accepting');
  await expect(inspector).toContainText('yes');
  await page.screenshot({ path: 'test-results/viz-dfa-simulation.png', fullPage: true });
});

test('LR automata, CFG, AST tree and optimization DAG render through React Flow', async ({ page }) => {
  test.setTimeout(120_000);
  await openStudio(page);
  await page.getByRole('button', { name: 'Compile' }).click();

  await page.getByRole('button', { name: 'Syntax' }).first().click();
  await page.locator('.nav-item', { hasText: 'LALR(1)' }).click();
  await page.getByRole('button', { name: 'Analyze grammar' }).click();
  const lrFlow = page.locator('.flow-graph .react-flow');
  await expect(lrFlow).toBeVisible({ timeout: 20_000 });
  await expect(lrFlow.locator('.react-flow__node').first()).toBeVisible({ timeout: 20_000 });
  // The language grammar has 262 LR states: the deterministic fallback keeps this interactive.
  await expect(lrFlow.locator('.react-flow__node').nth(261)).toBeVisible({ timeout: 20_000 });
  await page.screenshot({ path: 'test-results/viz-lalr-graph.png', fullPage: true });

  await page.locator('.nav-item', { hasText: 'CST / AST' }).click();
  await expect(page.getByRole('heading', { name: 'Tree diagram' })).toBeVisible();
  const treeFlow = page.locator('.flow-graph .react-flow');
  await expect(treeFlow.locator('.react-flow__node').first()).toBeVisible({ timeout: 15_000 });
  await page.screenshot({ path: 'test-results/viz-ast-tree.png', fullPage: true });

  await page.getByRole('button', { name: 'ICG' }).first().click();
  await page.locator('.nav-item', { hasText: 'CFG' }).first().click();
  const cfgFlow = page.locator('.flow-graph .react-flow');
  await expect(cfgFlow.locator('.react-flow__node').first()).toBeVisible({ timeout: 15_000 });
  await page.screenshot({ path: 'test-results/viz-cfg.png', fullPage: true });

  await page.getByRole('button', { name: 'Optimize' }).first().click();
  await page.locator('.nav-item', { hasText: 'DAG' }).first().click();
  const dagFlow = page.locator('.flow-graph .react-flow');
  await expect(dagFlow.locator('.react-flow__node').first()).toBeVisible({ timeout: 15_000 });
});

test('compiler charts use real tokens and optimization passes', async ({ page }) => {
  test.setTimeout(90_000);
  await openStudio(page);
  await page.getByRole('button', { name: 'Compile' }).click();

  await page.getByRole('button', { name: 'Lexical' }).first().click();
  await page.locator('.nav-item', { hasText: 'Token summary' }).click();
  await expect(page.getByRole('heading', { name: 'Tokens by category' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Tokens per source line' })).toBeVisible();
  await expect(page.locator('.recharts-surface').first()).toBeVisible({ timeout: 15_000 });
  await page.screenshot({ path: 'test-results/viz-token-charts.png', fullPage: true });

  await page.getByRole('button', { name: 'Optimize' }).first().click();
  await page.locator('.nav-item', { hasText: 'Before / after' }).click();
  await expect(page.getByRole('heading', { name: 'Instructions by pass' })).toBeVisible();
  await expect(page.locator('.recharts-surface').first()).toBeVisible({ timeout: 15_000 });
  await page.screenshot({ path: 'test-results/viz-optimize-chart.png', fullPage: true });
});

test('LR parse trace highlights the active automaton state and parse-table cell', async ({ page }) => {
  test.setTimeout(120_000);
  await openStudio(page);
  await page.getByRole('button', { name: 'Grammar Lab' }).first().click();
  await page.locator('.nav-item', { hasText: 'Paste any grammar' }).click();
  await expect(page.getByRole('heading', { name: 'Paste any grammar' })).toBeVisible();
  await page.getByLabel('Analysis').selectOption('slr');
  await page.getByLabel('Grammar test input').fill('id + id * id');
  await page.getByRole('button', { name: 'Analyze grammar' }).click();
  await expect(page.getByRole('heading', { name: 'LR driver' })).toBeVisible();
  const flow = page.locator('.flow-graph .react-flow');
  await expect(flow.locator('.react-flow__node').first()).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('.cell-active').first()).toBeVisible();
  await expect(flow.locator('.react-flow__node.is-active')).toHaveCount(1, { timeout: 15_000 });
  await page.getByRole('button', { name: 'Next step' }).click();
  await expect(page.getByText(/Step 2 of/)).toBeVisible();
  await page.screenshot({ path: 'test-results/viz-lr-trace.png', fullPage: true });
});

test('DFA layout is balanced on first open and dark theme applies to graphs', async ({ page }) => {
  await openStudio(page);
  await page.getByRole('button', { name: 'Lexical' }).first().click();
  await page.locator('.nav-item', { hasText: 'Complete DFA' }).click();
  const flow = page.locator('.flow-graph .react-flow');
  await expect(flow.locator('.react-flow__node')).toHaveCount(20, { timeout: 15_000 });
  const layout = await page.evaluate(() => {
    const nodes = Array.from(document.querySelectorAll('.flow-graph .react-flow__node'));
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const node of nodes) {
      const rect = node.getBoundingClientRect();
      minX = Math.min(minX, rect.left);
      minY = Math.min(minY, rect.top);
      maxX = Math.max(maxX, rect.right);
      maxY = Math.max(maxY, rect.bottom);
    }
    return { width: maxX - minX, height: maxY - minY };
  });
  expect(layout.width).toBeGreaterThan(0);
  expect(layout.width).toBeGreaterThan(layout.height * 0.35);

  await page.getByTestId('topbar-theme').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(bg).toBe('rgb(11, 20, 36)');
  await page.screenshot({ path: 'test-results/viz-dfa-dark.png', fullPage: true });
  await page.getByTestId('topbar-theme').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});
