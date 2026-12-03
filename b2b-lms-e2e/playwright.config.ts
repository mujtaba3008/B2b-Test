import { defineConfig, devices } from '@playwright/test';
import { BASE_URL } from './shared/config/constants';
import { applyStopAt } from './shared/utils/state';

// One run id for the whole run, inherited by worker processes (keeps the institution name stable).
process.env.E2E_RUN_ID ??= String(Date.now());
// STOP_AT=<module>[:<role|submit|fol-step>] -> detailed options (checked here, before any browser opens).
applyStopAt();

export default defineConfig({
  testDir: '.',
  testMatch: ['tests/**/*.spec.ts', 'modules/**/*.spec.ts'],
  fullyParallel: false, // the E2E stages depend on each other
  workers: 1,
  retries: 0,
  timeout: 5 * 60_000,
  expect: { timeout: 15_000 },
  // Internal output (screenshots of failures, HTML report) goes to the hidden .artifacts folder.
  outputDir: '.artifacts/test-output',
  reporter: [['list'], ['html', { open: 'never', outputFolder: '.artifacts/html-report' }], ['./shared/report/resultsReporter.ts']],
  use: {
    baseURL: BASE_URL,
    ignoreHTTPSErrors: true,
    headless: process.env.HEADED ? false : true,
    viewport: { width: 1440, height: 900 },
    actionTimeout: 20_000,
    navigationTimeout: 45_000,
    // Trace and video record every action of the whole run (a screenshot + DOM snapshot per step),
    // which slows the run down a lot. Off by default; set E2E_DEBUG=1 to turn them back on.
    // A screenshot is still attached when a step fails (see src/utils/session.ts).
    trace: process.env.E2E_DEBUG ? 'retain-on-failure' : 'off',
    screenshot: 'only-on-failure',
    video: process.env.E2E_DEBUG ? 'retain-on-failure' : 'off',
  },
  projects: [{ name: 'Chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } }],
});
