import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  forbidOnly: !!process.env.CI,
  fullyParallel: true,
  use: { baseURL: 'http://localhost:4173' },
  projects: [
    { name: 'pc', use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 768 } } },
    { name: 'handy-quer', use: devices['Pixel 7 landscape'] },
    { name: 'handy-hoch', use: devices['Pixel 7'], testMatch: 'start.spec.ts' },
  ],
  webServer: {
    command: 'npm run preview',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
  },
});
