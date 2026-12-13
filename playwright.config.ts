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
  timeout: 60_000,
  fullyParallel: true,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
    channel: process.env.CI ? undefined : 'chrome',
  },
  webServer: {
    /*
     * --bypass-lock is required because Vite's `vite:command-lock` plugin
     * refuses to start a second dev server for this project on ANY port. Without
     * it, running the suite forced the developer's own dev server to be killed
     * first. The suite owns 5189 and the studio owns 5181, so both can coexist.
     */
    command: `npm run dev -- --port ${PORT} --strictPort --bypass-lock`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
