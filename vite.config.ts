import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './',
  plugins: [react()],
  /*
   * A fixed port keeps the studio's address stable. Without one, Vite walks up
   * from 5173 whenever that port is taken by another project, so the URL drifted
   * between runs. strictPort makes a busy port fail loudly instead of silently
   * moving the app somewhere the user is not looking.
   * The e2e suite passes its own --port 5189, which overrides this.
   */
  server: {
    port: 5181,
    strictPort: true,
  },
  build: {
    target: 'es2022',
    sourcemap: true,
  },
  test: {
    environment: 'jsdom',
    globals: false,
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.{ts,tsx}'],
    exclude: ['tests/e2e/**', 'node_modules/**', 'dist/**'],
    testTimeout: 15000,
  },
});
