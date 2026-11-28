import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  workers: 2,
  use: {
    baseURL: process.env.BLASTRADIUS_BASE_URL || 'http://127.0.0.1:5173',
    browserName: 'chromium',
    channel: process.env.BLASTRADIUS_BROWSER || 'chrome',
    trace: 'retain-on-failure',
  },
})
