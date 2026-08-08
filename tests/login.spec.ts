import { test, expect } from '@playwright/test';

test('user cannot login with invalid credentials', async ({ page }) => {
  await page.goto('http://localhost:5000/login');

  await page.waitForTimeout(1000);

  await page.getByLabel('البريد الإلكتروني:').fill('wrong@example.com');

  await page.waitForTimeout(1000);

  await page.getByLabel('كلمة المرور:').fill('WrongPassword123');

  await page.waitForTimeout(1000);

  await page.getByRole('button', {
    name: 'تسجيل دخول',
  }).click();

  await page.waitForTimeout(1000);

  // Verify error message
  await expect(
    page.getByText(
      'لم يتم تسجيل الدخول بنجاح. يرجى تصحيح الأخطاء وإعادة المحاولة'
    )
  ).toBeVisible({
    timeout: 10000,
  });

  await expect(
    page.getByText('إسم المستخدم او كلمة المرور غير صحيحين')
  ).toBeVisible({
    timeout: 10000,
  });

  // Verify user is NOT logged in
  await expect(
    page.locator('a[href="/logout"]')
  ).not.toBeVisible();

  console.log('Invalid login test passed successfully.');
});