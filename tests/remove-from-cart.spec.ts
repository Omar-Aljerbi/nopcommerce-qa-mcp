import { test, expect } from '@playwright/test';

test('user can remove product from cart', async ({ page }) => {
test.setTimeout(120000);

await page.goto('http://localhost:5000/build-your-own-computer');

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
// Verify add notification
await expect(
page.getByText('تم إضافة المنتج إلى')
).toBeVisible();

await page.waitForTimeout(3000);

// Close notification
const closeNotification = page.getByRole('generic', { name: 'اغلاق' });

if (await closeNotification.isVisible()) {
await closeNotification.click();
}

// Open cart
await page.getByRole('link', { name: /سلة التسوق/ }).click();

await page.waitForTimeout(5000);

// Verify product exists in cart
await expect(
page.getByRole('link', {
name: 'Build your own computer',
exact: true,
})
).toBeVisible();

// Remove product
await page.getByRole('button', { name: 'مسح' }).click();

await page.waitForTimeout(5000);

// Verify cart is empty
await expect(
page.getByRole('link', {
name: 'Build your own computer',
exact: true,
})
).not.toBeVisible();
});
