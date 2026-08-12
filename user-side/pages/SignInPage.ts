import { Page, Locator, expect } from '@playwright/test';

export class SignInPage {
  readonly page: Page;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly signInButton: Locator;
  readonly forgotPasswordLink: Locator;
  readonly signUpLink: Locator;

  constructor(page: Page) {
    this.page = page;
    this.emailInput = page.getByPlaceholder('Enter Your Email Address');
    this.passwordInput = page.getByPlaceholder('Enter Your Password');
    this.signInButton = page.getByRole('button', { name: 'Sign In', exact: true });
    this.forgotPasswordLink = page.getByRole('link', { name: 'Forgot Password?' });
    this.signUpLink = page.getByRole('link', { name: /Signup/i });
  }

  async goto() {
    await this.page.goto('/');
    await expect(this.emailInput).toBeVisible();
  }

  async login(email: string, password: string) {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.signInButton.click();
  }

  async expectValidationError() {
    // Errors render as inline field text or a toast - match either.
    await expect(
      this.page.getByText(/required|invalid|enter a valid/i).first()
    ).toBeVisible({ timeout: 5000 });
  }
}
