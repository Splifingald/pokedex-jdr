import { defineConfig, devices } from '@playwright/test'

// Les specs tournent contre un Supabase simulé (e2e/mock.ts) : aucune base réelle n'est nécessaire.
export default defineConfig({
  testDir: 'e2e',
  timeout: 30_000,
  fullyParallel: true,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:5175',
    trace: 'off',
    serviceWorkers: 'block',
  },
  projects: [
    { name: 'phone', use: { ...devices['Pixel 7'] } },
    { name: 'desktop', use: { viewport: { width: 1280, height: 800 } } },
  ],
  webServer: {
    command: 'npx vite --port 5175 --strictPort',
    url: 'http://localhost:5175',
    reuseExistingServer: true,
    env: {
      VITE_SUPABASE_URL: 'https://mock.supabase.co',
      VITE_SUPABASE_ANON_KEY: 'mock-anon-key',
      VITE_ADMIN_SECRET: 'mj',
      VITE_SPRITES_HOST: 'http://localhost:5175/__sprites',
    },
  },
})
