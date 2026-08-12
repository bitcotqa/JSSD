import { test, expect } from '@playwright/test';
import { ForgotPasswordPage } from '../pages/ForgotPasswordPage';
import { users } from '../utils/testData';

test.describe('TS_02 - Validation of Forget Password page', () => {
  test('TC_02_001 - Valid email submission', async ({ page }) => {
    const forgot = new ForgotPasswordPage(page);
    await forgot.goto();
    await forgot.submit(users.standard.email);
    await expect(page.getByText(/sent|check your email/i).first()).toBeVisible({ timeout: 10_000 });
  });

  test('TC_02_002 - Unregistered email', async ({ page }) => {
    const forgot = new ForgotPasswordPage(page);
    await forgot.goto();
    await forgot.submit(users.unregisteredEmail);
    // Verified live: the app shows an explicit toast - "User does not exist
    // in our system." (it does not use the generic "check your email" copy
    // some apps use to avoid leaking registered emails).
    await expect(page.getByText(/does not exist|not found|no account/i).first())
      .toBeVisible({ timeout: 10_000 });
  });

  test('TC_02_003 - Empty email submission', async ({ page }) => {
    const forgot = new ForgotPasswordPage(page);
    await forgot.goto();
    await forgot.sendButton.click();
    await expect(page.getByText(/required|enter.*email/i).first()).toBeVisible();
  });

  test('TC_02_004 - Back to Sign In navigation', async ({ page }) => {
    const forgot = new ForgotPasswordPage(page);
    await forgot.goto();
    await forgot.backToSignInLink.click();
    await expect(page.getByPlaceholder('Enter Your Email Address')).toBeVisible();
  });

  test('TC_02_005 - Multiple reset requests do not crash', async ({ page }) => {
    const forgot = new ForgotPasswordPage(page);
    await forgot.goto();
    await forgot.submit(users.standard.email);
    await page.waitForTimeout(1000);
    await forgot.emailInput.fill(users.standard.email);
    await forgot.sendButton.click();
    // App should still be responsive - no crash/blank page.
    await expect(page.locator('body')).not.toBeEmpty();
  });
});
