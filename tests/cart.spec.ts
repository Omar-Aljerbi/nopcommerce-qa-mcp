import { test, expect } from '@playwright/test';

test('user can update product quantity in cart', async ({ page }) => {
  test.setTimeout(120000);

  await page.setViewportSize({ width: 1920, height: 1080 });

  await page.goto('http://localhost:5000/build-your-own-computer');

  await page.getByLabel('Processor').selectOption({
    label: '2.5 GHz Intel Pentium Dual-Core E2200 [+15٫000 د.أ.‏]',
  });

  await page.getByLabel('RAM').selectOption({ label: '2 GB' });

  await page.getByLabel('320 GB').check();

  await page.getByLabel('Vista Home [+50٫000 د.أ.‏]').check();

  const addToCartButton = page.locator('#add-to-cart-button-1');
  await expect(addToCartButton).toBeEnabled({ timeout: 10000 });
  await addToCartButton.click();

  await expect(page.getByText('تم إضافة المنتج إلى')).toBeVisible({
    timeout: 10000,
  });

  await page.getByRole('link', { name: /سلة التسوق/ }).click();

  await expect(
    page.getByRole('heading', { name: 'سلة التسوق' })
  ).toBeVisible({ timeout: 10000 });

  // Scope everything to the row containing this exact product,
  // so the dynamic cart-item id (the "55" in itemquantity55 /
  // quantity-up-55 / quantity-down-55) is never hardcoded.
  const productLink = page.getByRole('link', {
    name: 'Build your own computer',
    exact: true,
  });
  await expect(productLink).toBeVisible({ timeout: 10000 });

  const cartRow = page.locator('tr').filter({ has: productLink });
  await expect(cartRow).toBeVisible({ timeout: 10000 });

  const quantityInput = cartRow.locator('input[id^="itemquantity"]');
  const increaseButton = cartRow.locator('div.quantity.up[id^="quantity-up-"]');

  await expect(quantityInput).toBeVisible({ timeout: 10000 });
  await expect(quantityInput).toHaveValue('1', { timeout: 10000 });

  await expect(increaseButton).toBeVisible({ timeout: 10000 });
  await increaseButton.click();

  await expect(quantityInput).toHaveValue('2', { timeout: 10000 });

  console.log('Product quantity successfully changed to 2.');

  const continueShoppingButton = page.locator('button[name="continueshopping"]');
  await expect(continueShoppingButton).toBeVisible({ timeout: 10000 });
  await continueShoppingButton.click();

  await expect(page).toHaveURL(/^http:\/\/localhost:5000\//, { timeout: 15000 });

  console.log('CART QUANTITY UPDATE TEST PASSED.');
});