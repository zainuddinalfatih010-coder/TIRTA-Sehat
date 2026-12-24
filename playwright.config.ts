import { defineConfig } from '@playwright/test';

// Set E2E_FIREFOX=1 after `npx playwright install firefox` to include Firefox.
const firefox = process.env.E2E_FIREFOX ? [{ name: 'firefox', use: { browserName: 'firefox' as const } }] : [];

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  workers: 3,
  timeout: 60000,
  use: { baseURL: 'http://127.0.0.1:4173', viewport: { width: 1440, height: 900 }, trace: 'retain-on-failure' },
  projects: [
    { name: 'chrome', use: { channel: 'chrome' } },
    { name: 'edge', use: { channel: 'msedge' } },
    ...firefox,
  ],
  reporter: [['list']],
  webServer: { command: 'npm run preview', url: 'http://127.0.0.1:4173', reuseExistingServer: true },
});
