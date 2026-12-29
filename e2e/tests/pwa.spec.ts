import { test, expect } from '@playwright/test';

test.describe('Lectory App PWA & Offline Resilience', () => {
  test('serves valid manifest.webmanifest and renders app shell', async ({ page, request }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await expect(page.locator('app-shell')).toBeVisible();

    const manifestRes = await request.get('/manifest.webmanifest');
    expect(manifestRes.ok()).toBe(true);
    const manifest = await manifestRes.json();
    expect(manifest.name).toBeTruthy();
    expect(manifest.display).toBe('standalone');
    expect(Array.isArray(manifest.icons)).toBe(true);
    expect(manifest.icons.length).toBeGreaterThan(0);

    expect(errors).toEqual([]);
  });

  test('activates /sw.js and boots offline from cache', async ({ page, context }) => {
    await page.goto('/');

    // Wait for /sw.js to install and activate
    const swScriptUrl = await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.ready;
      return reg.active?.scriptURL || '';
    });
    expect(swScriptUrl).toContain('/sw.js');

    // Reload once online so the active SW populates JS/CSS bundle cache entries
    await page.reload({ waitUntil: 'networkidle' });

    // Simulate network disconnect and reload
    await context.setOffline(true);
    await page.reload({ waitUntil: 'domcontentloaded' });

    // Cached shell must still render instead of browser offline error page
    await expect(page.locator('app-shell')).toBeVisible();
    await context.setOffline(false);
  });

  test('protects workspace behind auth-gate-card and opens auth-modal', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');

    // Playwright locators pierce open Shadow DOM automatically
    const gateCard = page.locator('app-shell .auth-gate-card');
    await expect(gateCard).toBeVisible();

    await gateCard.locator('.gate-signin-btn').click();
    await expect(page.locator('app-shell auth-modal .backdrop.open')).toBeVisible();
    expect(errors).toEqual([]);
  });
});
