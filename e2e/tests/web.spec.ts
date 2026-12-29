import { test, expect } from '@playwright/test';

const WEB_URL = process.env.WEB_E2E_URL || 'http://localhost:8080';

test.describe('Lectory Marketing Website Smoke', () => {
  test('loads homepage with zero runtime errors', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    const response = await page.goto(WEB_URL);
    expect(response?.status()).toBe(200);
    await expect(page.locator('header')).toBeVisible();
    await expect(page.locator('main')).toBeVisible();
    expect(pageErrors).toEqual([]);
  });
});
