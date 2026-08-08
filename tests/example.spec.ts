import { test, expect } from '@playwright/test';

test('nopCommerce homepage loads successfully', async ({ page }) => {
  await page.goto('http://localhost:5000');

  await expect(page).toHaveTitle(/Your store/i);
});