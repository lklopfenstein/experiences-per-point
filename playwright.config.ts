import { defineConfig } from '@playwright/test'

const port = 4173
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  workers: 2,
  use: {
    baseURL: `http://localhost:${port}`,
    launchOptions: process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}
  },
  webServer: { command: 'npm run preview', url: `http://localhost:${port}`, env: { PORT: String(port) } }
})
