import { test, expect } from '@playwright/test';

test('customer can logout successfully', async ({ page }) => {
  // =====================================================
  // 1. Login
  // =====================================================

  await page.goto('http://localhost:5000/login');

  await page.waitForTimeout(1000);

  await page
    .getByLabel('البريد الإلكتروني:')
    .fill('qa.test@example.com');

  await page
    .getByLabel('كلمة المرور:')
    .fill('QaTest@12345');

  await page.waitForTimeout(1000);

  await page
    .getByRole('button', {
      name: 'تسجيل دخول',
    })
    .click();

  await page.waitForTimeout(1000);

  // =====================================================
  // 2. Verify logged in
  // =====================================================

  await expect(
    page.getByRole('link', {
      name: 'حسابي',
    })
  ).toBeVisible({
    timeout: 10000,
  });

  await expect(
    page.getByRole('link', {
      name: 'تسجيل خروج',
    })
  ).toBeVisible({
    timeout: 10000,
  });

  // =====================================================
  // 3. Logout
  // =====================================================

  await page.waitForTimeout(1000);

  await page
    .getByRole('link', {
      name: 'تسجيل خروج',
    })
    .click();

  await page.waitForTimeout(1000);

  // =====================================================
  // 4. Verify logged out
  // =====================================================

  await expect(
    page.getByRole('link', {
      name: 'تسجيل دخول',
    })
  ).toBeVisible({
    timeout: 10000,
  });

  await expect(
    page.getByRole('link', {
      name: 'تسجيل جديد',
    })
  ).toBeVisible({
    timeout: 10000,
  });

  console.log('Logout test passed successfully.');
});