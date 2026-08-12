import { test, expect } from '@playwright/test';
import { SignInPage } from '../pages/SignInPage';
import { users } from '../utils/testData';
import { logout } from '../utils/navigation';

test.describe('TS_01 - Validation of the Sign In Screen', () => {
  test('TC_01_001 - Valid login', async ({ page }) => {
    const signIn = new SignInPage(page);
    await signIn.goto();
    await signIn.login(users.standard.email, users.standard.password);
    await expect(page.getByRole('button', { name: 'Logout' })).toBeVisible({ timeout: 30_000 });
  });

  test('TC_01_002 - Invalid email & password', async ({ page }) => {
    const signIn = new SignInPage(page);
    await signIn.goto();
    await signIn.login('not-a-real-user@example.com', 'WrongPassword123!');
    await expect(page.getByText(/invalid|incorrect|not found/i).first()).toBeVisible({ timeout: 10_000 });
    await expect(signIn.emailInput).toBeVisible(); // still on sign in, not logged in
  });

  test('TC_01_003 - Empty fields submission', async ({ page }) => {
    const signIn = new SignInPage(page);
    await signIn.goto();
    await signIn.signInButton.click();
    await signIn.expectValidationError();
  });

  test('TC_01_004 - Email entered, password blank', async ({ page }) => {
    const signIn = new SignInPage(page);
    await signIn.goto();
    await signIn.emailInput.fill(users.standard.email);
    await signIn.signInButton.click();
    await expect(page.getByText(/password.*required/i)).toBeVisible();
  });

  test('TC_01_005 - Password entered, email blank', async ({ page }) => {
    const signIn = new SignInPage(page);
    await signIn.goto();
    await signIn.passwordInput.fill(users.standard.password);
    await signIn.signInButton.click();
    await expect(page.getByText(/email.*required/i)).toBeVisible();
  });

  test('TC_01_006 - Invalid email format', async ({ page }) => {
    const signIn = new SignInPage(page);
    await signIn.goto();
    await signIn.emailInput.fill('abc@');
    await signIn.passwordInput.fill('SomePassword123');
    await signIn.signInButton.click();
    await expect(page.getByText(/valid email/i)).toBeVisible();
  });

  test('TC_01_007 - Password masking', async ({ page }) => {
    const signIn = new SignInPage(page);
    await signIn.goto();
    await expect(signIn.passwordInput).toHaveAttribute('type', 'password');
    await signIn.passwordInput.fill('SomeSecret123');
    await expect(signIn.passwordInput).toHaveAttribute('type', 'password');
  });

  test('TC_01_008 - Forgot Password link navigates', async ({ page }) => {
    const signIn = new SignInPage(page);
    await signIn.goto();
    await signIn.forgotPasswordLink.click();
    await expect(page.getByRole('heading', { name: 'Forgot Password?' })).toBeVisible();
  });

  test('TC_01_009 - Sign Up navigation', async ({ page }) => {
    const signIn = new SignInPage(page);
    await signIn.goto();
    await signIn.signUpLink.click();
    await expect(page.getByRole('heading', { name: 'Membership Onboarding' })).toBeVisible();
  });

  test('TC_01_010 - Session handling on refresh', async ({ page }) => {
    const signIn = new SignInPage(page);
    await signIn.goto();
    await signIn.login(users.standard.email, users.standard.password);
    await expect(page.getByRole('button', { name: 'Logout' })).toBeVisible({ timeout: 30_000 });
    await page.reload();
    await expect(page.getByRole('button', { name: 'Logout' })).toBeVisible({ timeout: 30_000 });
  });

  test('TC_01_011 - Logout then back navigation cannot access dashboard', async ({ page }) => {
    const signIn = new SignInPage(page);
    await signIn.goto();
    await signIn.login(users.standard.email, users.standard.password);
    await expect(page.getByRole('button', { name: 'Logout' })).toBeVisible({ timeout: 30_000 });

    await logout(page);
    await expect(signIn.emailInput).toBeVisible({ timeout: 10_000 });

    await page.goBack();
    await expect(signIn.emailInput).toBeVisible();
  });
});
