import { defineConfig, devices } from '@playwright/test';

// The tests use the production build on their own port, so an open `npm run dev` can't affect them.
const port = 5183;
// The same folder as in vite.config.ts. The tests open relative addresses, so they work in any folder.
const baseURL = `http://localhost:${port}${process.env.BASE_PATH ?? '/'}`;

export default defineConfig({
  testDir: './tests/app',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL,
    trace: 'on-first-retry',
    // A broken page fails quickly, instead of after the whole time of the test.
    actionTimeout: 5_000,
  },
  projects: [
    {
      name: 'Mobile Chrome',
      // Edge is already on every Windows computer, so no browser has to be downloaded.
      use: { ...devices['Pixel 7'], channel: 'msedge' },
    },
  ],
  webServer: {
    command: `npx vite build && npx vite preview --port ${port} --strictPort`,
    url: baseURL,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
