import { defineConfig, devices } from '@playwright/test';
import { BASE_URL } from './src/config/constants';

// One run id for the whole run, inherited by worker processes (keeps the institution name stable).
process.env.E2E_RUN_ID ??= String(Date.now());

export default defineConfig({
  testDir: './tests',
  fullyParallel: false, // the E2E stages depend on each other
  workers: 1,
  retries: 0,
  timeout: 5 * 60_000,
  expect: { timeout: 15_000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: BASE_URL,
    ignoreHTTPSErrors: true,
    headless: process.env.HEADED ? false : true,
    viewport: { width: 1440, height: 900 },
    actionTimeout: 20_000,
    navigationTimeout: 45_000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [{ name: 'Chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } }],
});
