import { expect, storeUrl, test } from './fixtures';

test.describe('shell del panel de tienda', () => {
  test('sin ?tag abre el perfil y la ruta usa nombres, no slugs', async ({ page, writes }) => {
    await page.goto(storeUrl());
    const crumbs = page.getByLabel('Ruta');
    await expect(crumbs.getByText('Perfil de la tienda')).toBeVisible();
    await expect(crumbs.getByText('general-info')).toHaveCount(0);
    expect(writes).toEqual([]);
  });

  test('la flecha "Volver a tiendas" va al listado de tiendas', async ({ page, writes }) => {
    await page.goto(storeUrl('tag=campaigns'));
    await page.getByRole('button', { name: 'Volver a tiendas' }).click();
    await expect(page).toHaveURL(/\/admin\/management\/stores\/?$/);
    expect(writes).toEqual([]);
  });

  test('el menú cambia la URL y marca la sección', async ({ page, writes }) => {
    await page.goto(storeUrl());
    await page.getByRole('link', { name: /Campañas/ }).click();
    await expect(page).toHaveURL(/tag=campaigns/);
    await expect(page.getByLabel('Ruta').getByText('Campañas')).toBeVisible();
    // Recargar conserva la sección: la URL es la única fuente.
    await page.reload();
    await expect(page.getByLabel('Ruta').getByText('Campañas')).toBeVisible();
    expect(writes).toEqual([]);
  });

  test('una sección que no existe lo dice y lleva al perfil', async ({ page, writes }) => {
    await page.goto(storeUrl('tag=no-existe'));
    await expect(page.getByText('Esta sección no existe')).toBeVisible();
    await page.getByRole('button', { name: 'Ir al perfil de la tienda' }).click();
    await expect(page).toHaveURL(/tag=general-info/);
    expect(writes).toEqual([]);
  });

  test('colapsar el menú se recuerda al recargar y conserva Merchant y Kiosko', async ({
    page,
    writes,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(storeUrl());
    await page.getByRole('button', { name: 'Colapsar menú' }).click();
    await expect(page.getByRole('button', { name: 'Expandir menú' })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('button', { name: 'Expandir menú' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Abrir Kiosko' })).toBeVisible();
    await page.getByRole('button', { name: 'Expandir menú' }).click();
    expect(writes).toEqual([]);
  });
});

test.describe('facturación', () => {
  test('"Nueva factura" valida, no guarda vacía y reabre limpia', async ({ page, writes }) => {
    await page.goto(storeUrl('tag=billing'));
    await page.getByRole('button', { name: 'Nueva factura' }).click();
    const dialog = page.getByRole('dialog');

    await dialog.getByLabel('Descripción').fill('Prueba E2E');
    await dialog.getByRole('button', { name: 'Crear factura' }).click();
    await expect(dialog.getByText('Escribe el monto')).toBeVisible();
    expect(writes).toEqual([]);

    // Cerrar y volver a abrir: el formulario no arrastra lo anterior.
    await dialog.getByRole('button', { name: 'Cancelar' }).click();
    await page.getByRole('button', { name: 'Nueva factura' }).click();
    await expect(page.getByRole('dialog').getByLabel('Descripción')).toHaveValue('');
    expect(writes).toEqual([]);
  });

  test('"Registrar pago" sin monto no intenta guardar', async ({ page, writes }) => {
    await page.goto(storeUrl('tag=billing'));
    await page.getByRole('button', { name: 'Registrar pago' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.locator('button[type="submit"]').click();
    await expect(dialog.getByText('Escribe el monto')).toBeVisible();
    expect(writes).toEqual([]);
  });
});
