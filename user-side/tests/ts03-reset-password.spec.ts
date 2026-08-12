import { test, expect } from '@playwright/test';
import { ResetPasswordPage } from '../pages/ResetPasswordPage';

/**
 * Reaching the Reset Password screen normally requires the code/link sent to
 * the user's email by TS_02's "Send Reset Link" action - there's no API/UI
 * shortcut available during exploration to obtain one programmatically.
 *
 * Set RESET_PASSWORD_CODE (grabbed manually from a real reset email, or from
 * a test-mode endpoint if the backend exposes one) to un-skip these.
 */
const resetCode = process.env.RESET_PASSWORD_CODE;

test.describe('TS_03 - Validation of Reset Password page', () => {
  test.skip(!resetCode, 'Requires RESET_PASSWORD_CODE env var - see file header for why.');

  test('TC_03_001 - Valid password reset', async ({ page }) => {
    const reset = new ResetPasswordPage(page);
    await reset.goto(resetCode!);
    await reset.submit('NewPassword123!', 'NewPassword123!');
    await expect(page.getByText(/success|reset successfully/i)).toBeVisible({ timeout: 10_000 });
  });

  test('TC_03_002 - Password mismatch', async ({ page }) => {
    const reset = new ResetPasswordPage(page);
    await reset.goto(resetCode!);
    await reset.submit('NewPassword123!', 'DifferentPassword456!');
    await expect(page.getByText(/match/i)).toBeVisible();
  });

  test('TC_03_003 - Empty fields', async ({ page }) => {
    const reset = new ResetPasswordPage(page);
    await reset.goto(resetCode!);
    await reset.resetButton.click();
    await expect(page.getByText(/required/i).first()).toBeVisible();
  });

  test('TC_03_004 - Confirm password left empty', async ({ page }) => {
    const reset = new ResetPasswordPage(page);
    await reset.goto(resetCode!);
    await reset.newPasswordInput.fill('NewPassword123!');
    await reset.resetButton.click();
    await expect(page.getByText(/confirm password.*required/i)).toBeVisible();
  });

  test('TC_03_005 - New password left empty', async ({ page }) => {
    const reset = new ResetPasswordPage(page);
    await reset.goto(resetCode!);
    await reset.confirmPasswordInput.fill('NewPassword123!');
    await reset.resetButton.click();
    await expect(page.getByText(/new password.*required/i)).toBeVisible();
  });

  test('TC_03_006 - Back to Sign In link', async ({ page }) => {
    const reset = new ResetPasswordPage(page);
    await reset.goto(resetCode!);
    await reset.backToSignInLink.click();
    await expect(page.getByPlaceholder('Enter Your Email Address')).toBeVisible();
  });
});
