import { test as base, expect, type Request } from '@playwright/test';

export const STORE_ID = process.env.E2E_STORE_ID || '';

export const storeUrl = (query = '') =>
  `/admin/management/stores/edit/${STORE_ID}${query ? `?${query}` : ''}`;

const isWrite = (request: Request) =>
  !['GET', 'HEAD', 'OPTIONS'].includes(request.method()) &&
  ['xhr', 'fetch'].includes(request.resourceType());

/**
 * `page` que no puede escribir: toda llamada POST/PUT/PATCH/DELETE a la API se corta antes
 * de salir y queda anotada en `writes`. Así un test jamás crea una factura, manda una
 * campaña ni cambia una tienda real, y además puede afirmar "esto no intentó guardar".
 */
export const test = base.extend<{ writes: string[] }>({
  writes: async ({ page }, use) => {
    const writes: string[] = [];
    await page.route('**/*', (route) => {
      const request = route.request();
      if (!isWrite(request)) return route.continue();
      writes.push(`${request.method()} ${request.url()}`);
      return route.abort();
    });
    await use(writes);
  },
});

test.beforeEach(() => {
  test.skip(!STORE_ID, 'Falta E2E_STORE_ID');
});

export { expect };
