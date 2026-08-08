import { test, expect } from '@playwright/test';

test('user can add product to cart', async ({ page }) => {
  test.setTimeout(120000);

  await page.goto('http://localhost:5000/build-your-own-computer');

  // افتح الصفحة وخليك شايفها
  await page.waitForTimeout(5000);

  // Processor
  await page
    .getByLabel('Processor')
    .selectOption({
      label: '2.5 GHz Intel Pentium Dual-Core E2200 [+15٫000 د.أ.‏]',
    });

  await page.waitForTimeout(5000);

  // RAM
  await page.getByLabel('RAM').selectOption({ label: '2 GB' });

  await page.waitForTimeout(5000);

  // HDD
  await page.getByLabel('320 GB').check();

  await page.waitForTimeout(5000);

  // OS
  await page.getByLabel('Vista Home [+50٫000 د.أ.‏]').check();

  await page.waitForTimeout(5000);

  // Add to cart
await page.locator('#add-to-cart-button-1').click();
  await page.waitForTimeout(5000);

  // Verify cart
  await expect(
    page.getByRole('link', { name: /سلة التسوق/ })
  ).toBeVisible();
});