import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;
const DEV_PORT = 5174;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'mobile-chrome', use: { ...devices['Pixel 7'] } },
    { name: 'mobile-safari', use: { ...devices['iPhone 14'] } },
    { name: 'desktop-chrome', use: { ...devices['Desktop Chrome'] } },
    {
      // Dev server = React StrictMode (effects mount, unmount, mount again).
      // Catches bugs the production build hides, e.g. a dialog that closed
      // itself on the second mount. Chunk names only exist in the build, so
      // the lazy-loading checks are skipped here.
      name: 'dev-strictmode',
      use: { ...devices['Pixel 7'], baseURL: `http://localhost:${DEV_PORT}` },
      grepInvert: /lazy loading/,
    },
  ],
  webServer: [
    {
      command: 'npm run build && npm run preview',
      url: `http://localhost:${PORT}`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      command: `vite --port ${DEV_PORT} --strictPort --bypass-lock`,
      url: `http://localhost:${DEV_PORT}`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
});
