import { defineConfig } from '@playwright/test';

/**
 * E2E del panel de tienda. Corre contra un panel ya levantado (`npm run dev`):
 *
 *   E2E_EMAIL=... E2E_PASSWORD=... E2E_STORE_ID=... npm run test:e2e
 *
 * E2E_BASE_URL cambia el host (por defecto http://localhost:3000).
 * Los tests sólo LEEN: e2e/fixtures.ts corta cualquier escritura a la API.
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: process.env.E2E_BASE_URL || 'http://localhost:3000',
    // El Chrome ya instalado: no hay que bajar navegadores.
    channel: 'chrome',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'login', testMatch: /auth\.setup\.ts/ },
    {
      name: 'panel',
      dependencies: ['login'],
      use: { storageState: 'e2e/.auth/user.json' },
    },
  ],
});
