import { expect, test as setup } from '@playwright/test';

const { E2E_EMAIL, E2E_PASSWORD } = process.env;

setup('iniciar sesión', async ({ page }) => {
  setup.skip(!E2E_EMAIL || !E2E_PASSWORD, 'Faltan E2E_EMAIL y E2E_PASSWORD');

  await page.goto('/auth/login');
  await page.locator('#email-input').fill(E2E_EMAIL!);
  await page.locator('input[name="password"]').fill(E2E_PASSWORD!);
  await page.locator('button[type="submit"]').click();
  await expect(page).not.toHaveURL(/\/auth\/login/, { timeout: 30_000 });

  await page.context().storageState({ path: 'e2e/.auth/user.json' });
});
