import { defineConfig } from '@playwright/test';

/**
 * Port 5189 is dedicated to this suite. `reuseExistingServer` is off on purpose:
 * another project's dev server on the same port would answer HTTP 200 and the
 * suite would then drive the wrong application (this actually happened on 5180
 * with a foreign Vite app). A busy port must fail loudly instead.
 */
const PORT = 5189;

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30_000,
  fullyParallel: true,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
    channel: process.env.CI ? undefined : 'chrome',
  },
  webServer: {
    command: `npm run dev -- --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
