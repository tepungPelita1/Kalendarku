import { defineConfig } from '@playwright/test'

// Uji binaan sebenar (dist/) dalam Chrome yang sudah ada di laptop, pada saiz phone kecil
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: 4,
  timeout: 20_000,
  use: { baseURL: 'http://127.0.0.1:4173', channel: 'chrome', viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true, timezoneId: 'America/New_York' },
  webServer: { command: 'npm run preview', url: 'http://127.0.0.1:4173', reuseExistingServer: false },
})
