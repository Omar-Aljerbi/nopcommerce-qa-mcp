
import { test, expect } from '@playwright/test';

test('customer can complete checkout after login', async ({ page }) => {
  await page.setViewportSize({
    width: 1920,
    height: 1080,
  });

  // =====================================================
  // 1. Open product
  // =====================================================

  await page.goto(
    'http://localhost:5000/build-your-own-computer'
  );

  // Processor
  await page.getByLabel('Processor').selectOption({
    label:
      '2.5 GHz Intel Pentium Dual-Core E2200 [+15٫000 د.أ.‏]',
  });

  // RAM
  await page.getByLabel('RAM').selectOption({
    label: '2 GB',
  });

  // HDD
  await page.getByLabel('320 GB').check();

  // OS
  await page
    .getByLabel('Vista Home [+50٫000 د.أ.‏]')
    .check();

  // =====================================================
  // 2. Add product to cart
  // =====================================================

  // Use the product-specific button because
  // related products also have "أضف للسلة" buttons.
  await page
    .locator('#add-to-cart-button-1')
    .click();

  await expect(
    page.getByText('تم إضافة المنتج إلى')
  ).toBeVisible({
    timeout: 10000,
  });

  // =====================================================
  // 3. Open cart
  // =====================================================

  await page
    .getByRole('link', {
      name: /سلة التسوق/,
    })
    .click();

  await expect(
    page.getByRole('heading', {
      name: 'سلة التسوق',
    })
  ).toBeVisible({
    timeout: 10000,
  });

  // Verify product
  await expect(
    page.getByRole('link', {
      name: 'Build your own computer',
      exact: true,
    })
  ).toBeVisible({
    timeout: 10000,
  });

  // =====================================================
  // 4. Agree to terms
  // =====================================================

  const terms = page.getByRole('checkbox', {
    name: /أوافق على شروط الخدمة/,
  });

  await terms.check();

  // =====================================================
  // 5. Start checkout
  // =====================================================

  await page
    .getByRole('button', {
      name: 'الدفع',
    })
    .click();

  // =====================================================
  // 6. Login
  // =====================================================

  await expect(
    page.getByLabel('البريد الإلكتروني:')
  ).toBeVisible({
    timeout: 10000,
  });

  await page
    .getByLabel('البريد الإلكتروني:')
    .fill('qa.test@example.com');

  await page
    .getByLabel('كلمة المرور:')
    .fill('QaTest@12345');

  await page
    .getByRole('button', {
      name: 'تسجيل دخول',
    })
    .click();

  // =====================================================
  // 7. Verify login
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
  // 8. After login -> Cart
  // =====================================================

  await expect(
    page.getByRole('heading', {
      name: 'سلة التسوق',
    })
  ).toBeVisible({
    timeout: 10000,
  });

  // =====================================================
  // 9. Checkout again
  // =====================================================

  const termsAfterLogin = page.getByRole('checkbox', {
    name: /أوافق على شروط الخدمة/,
  });

  if (await termsAfterLogin.count()) {
    if (!(await termsAfterLogin.isChecked())) {
      await termsAfterLogin.check();
    }
  }

  await page
    .getByRole('button', {
      name: 'الدفع',
    })
    .click();

  // =====================================================
  // 10. Billing Address
  // =====================================================

  const billingHeading = page.getByRole('heading', {
    name: 'عنوان الدفع',
    level: 2,
  });

  await expect(billingHeading).toBeVisible({
    timeout: 10000,
  });

  // =====================================================
  // 11. Verify saved billing address
  // =====================================================

  const billingAddress = page.getByRole('combobox', {
    name: 'اختار عنوان الدفع من دفتر العناوين او ادخل عنوانا جديدا',
  });

  await expect(billingAddress).toBeVisible({
    timeout: 10000,
  });

  await expect(billingAddress).not.toHaveValue('');

  // =====================================================
  // 12. Continue Billing Address
  // =====================================================

  const billingStep = billingHeading
    .locator('..')
    .locator('..');

  const billingContinue = billingStep.getByRole('button', {
    name: 'المتابعة',
  });

  if (await billingContinue.count()) {
    if (await billingContinue.isVisible()) {
      await expect(billingContinue).toBeEnabled({
        timeout: 10000,
      });

      await billingContinue.click();
    }
  }

  // =====================================================
  // 13. Checkout steps
  // =====================================================

  const shippingAddressHeading = page.getByRole(
    'heading',
    {
      name: 'عنوان الشحن',
      level: 2,
    }
  );

  const shippingMethodHeading = page.getByRole(
    'heading',
    {
      name: 'طريقة الشحن',
      level: 2,
    }
  );

  // =====================================================
  // 14. Shipping Address
  // =====================================================

  if (
    await shippingAddressHeading
      .isVisible()
      .catch(() => false)
  ) {
    const shippingAddressStep = shippingAddressHeading
      .locator('..')
      .locator('..');

    const shippingContinue =
      shippingAddressStep.getByRole('button', {
        name: 'المتابعة',
      });

    if (await shippingContinue.count()) {
      await expect(shippingContinue).toBeEnabled({
        timeout: 10000,
      });

      await shippingContinue.click();
    }
  }

  // =====================================================
  // 15. Shipping Method
  // =====================================================

  await expect(shippingMethodHeading).toBeVisible({
    timeout: 10000,
  });

  // =====================================================
  // 16. Verify shipping options
  // =====================================================

  const groundShipping = page.getByRole('radio', {
    name: 'Ground (0٫000 د.أ.‏)',
  });

  const nextDayShipping = page.getByRole('radio', {
    name: 'Next Day Air (0٫000 د.أ.‏)',
  });

  const secondDayShipping = page.getByRole('radio', {
    name: '2nd Day Air (0٫000 د.أ.‏)',
  });

  await expect(groundShipping).toBeVisible({
    timeout: 10000,
  });

  await expect(nextDayShipping).toBeVisible({
    timeout: 10000,
  });

  await expect(secondDayShipping).toBeVisible({
    timeout: 10000,
  });

  // Ground should be selected by default
  await expect(groundShipping).toBeChecked();

  // =====================================================
  // 17. Continue Shipping Method
  // =====================================================

  const shippingMethodStep = shippingMethodHeading
    .locator('..')
    .locator('..');

  const shippingMethodContinue =
    shippingMethodStep.getByRole('button', {
      name: 'المتابعة',
    });

  await expect(shippingMethodContinue).toBeEnabled({
    timeout: 10000,
  });

  await shippingMethodContinue.click();

  // =====================================================
  // 18. Payment Method
  // =====================================================

  const paymentMethodHeading = page.getByRole(
    'heading',
    {
      name: 'طريقة الدفع او السداد',
      level: 2,
    }
  );

  await expect(paymentMethodHeading).toBeVisible({
    timeout: 10000,
  });

  // =====================================================
  // 19. Verify Payment Method
  // =====================================================

  const checkMoneyOrder = page.getByRole('radio', {
    name: 'Check / Money Order Check / Money Order',
  });

  const creditCard = page.getByRole('radio', {
    name: 'Credit Card Credit Card',
  });

  await expect(checkMoneyOrder).toBeVisible({
    timeout: 10000,
  });

  await expect(creditCard).toBeVisible({
    timeout: 10000,
  });

  // Check / Money Order is selected by default
  await expect(checkMoneyOrder).toBeChecked();

  const paymentMethodStep = paymentMethodHeading
    .locator('..')
    .locator('..');

  const paymentMethodContinue =
    paymentMethodStep.getByRole('button', {
      name: 'المتابعة',
    });

  await expect(paymentMethodContinue).toBeEnabled({
    timeout: 10000,
  });

  await paymentMethodContinue.click();

  // =====================================================
  // 20. Payment Information
  // =====================================================

  const paymentInfoHeading = page.getByRole(
    'heading',
    {
      name: 'معلومات الدفع',
      level: 2,
    }
  );

  await expect(paymentInfoHeading).toBeVisible({
    timeout: 10000,
  });

  // =====================================================
  // 21. Continue to Confirm Order
  // =====================================================

  const paymentInfoStep = paymentInfoHeading
    .locator('..')
    .locator('..');

  const paymentInfoContinue =
    paymentInfoStep.getByRole('button', {
      name: 'المتابعة',
    });

  await expect(paymentInfoContinue).toBeEnabled({
    timeout: 10000,
  });

  await paymentInfoContinue.click();

  // =====================================================
  // 22. Confirm Order
  // =====================================================

  const confirmOrderHeading = page.getByRole(
    'heading',
    {
      name: 'تأكيد الطلب',
      level: 2,
    }
  );

  await expect(confirmOrderHeading).toBeVisible({
    timeout: 10000,
  });

  const confirmOrderStep = confirmOrderHeading
    .locator('..')
    .locator('..');

  const confirmOrderButton =
    confirmOrderStep.getByRole('button', {
      name: /تأكيد الطلب|تأكيد/,
    });

  await expect(confirmOrderButton).toBeVisible({
    timeout: 10000,
  });

  await expect(confirmOrderButton).toBeEnabled({
    timeout: 10000,
  });

  await confirmOrderButton.click();

  // =====================================================
  // 23. Order Completed
  // =====================================================

  await expect(
    page.getByRole('heading', {
      name: 'شكرا لك',
      level: 1,
    })
  ).toBeVisible({
    timeout: 15000,
  });

  await expect(
    page.getByRole('heading', {
      name: 'تمت معالجة طلبك بنجاح!',
      level: 2,
    })
  ).toBeVisible({
    timeout: 15000,
  });

  // =====================================================
  // 24. Get Created Order Number
  // =====================================================
// =====================================================
// 24. Get Created Order Number
// =====================================================

const orderNumberText = await page
  .getByText(/رقم الطلب:/)
  .first()
  .textContent();

expect(orderNumberText).toBeTruthy();

const orderNumberMatch = orderNumberText?.match(/\d+/);

expect(orderNumberMatch).not.toBeNull();

const orderNumber = orderNumberMatch![0];

console.log('Created Order Number: ' + orderNumber);
  // =====================================================
  // 25. Verify Order Details
  // =====================================================

  const orderDetailsLink = page.getByRole('link', {
    name: 'اضغط هنا للحصول على تفاصيل الطلب.',
  });

  await expect(orderDetailsLink).toBeVisible({
    timeout: 10000,
  });

  await orderDetailsLink.click();

  // =====================================================
  // 26. Order Details Page
  // =====================================================

  await expect(page).toHaveURL(
    /\/orderdetails\/\d+/
  );

  await expect(
    page.getByRole('link', {
      name: 'Build your own computer',
      exact: true,
    })
  ).toBeVisible({
    timeout: 10000,
  });

  // Verify quantity
  await expect(
    page.getByText('1', {
      exact: true,
    }).first()
  ).toBeVisible({
    timeout: 10000,
  });

  console.log(
    'Order Details verified successfully.'
  );

  // =====================================================
  // 27. Verify Order History
  // =====================================================

  await page.getByRole('link', {
    name: 'حسابي',
  }).click();

  await expect(
    page.getByRole('heading', {
      name: /معلومات الحساب|حسابي/,
      level: 1,
    })
  ).toBeVisible({
    timeout: 10000,
  });

  // Open Orders
  await page.getByRole('link', {
    name: 'Orders',
  }).click();

  // =====================================================
  // 28. Order History Page
  // =====================================================

  await expect(
    page.getByRole('heading', {
      name: /الطلبات|تاريخ الطلبات|Order history/i,
      level: 1,
    })
  ).toBeVisible({
    timeout: 10000,
  });

  // Verify THIS test's order exists
  await expect(
    page.getByRole('heading', {
      name: `رقم الطلب: ${orderNumber}`,
      level: 2,
    })
  ).toBeVisible({
    timeout: 10000,
  });

  console.log(
    `Order History verified successfully - Order ${orderNumber} found.`
  );

  // =====================================================
  // TEST COMPLETED
  // =====================================================

  console.log(
    'FULL CHECKOUT + ORDER DETAILS + ORDER HISTORY TEST PASSED.'
  );
});

