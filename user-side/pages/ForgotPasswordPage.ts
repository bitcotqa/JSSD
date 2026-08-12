import { Page, Locator, expect } from '@playwright/test';

export class ForgotPasswordPage {
  readonly page: Page;
  readonly heading: Locator;
  readonly emailInput: Locator;
  readonly sendButton: Locator;
  readonly backToSignInLink: Locator;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.getByRole('heading', { name: 'Forgot Password?' });
    this.emailInput = page.getByLabel(/email/i).or(page.locator('input[type="email"]'));
    // Actual button label observed on the live site is "Send Reset Link"
    // (the sheet's TC_02 steps say "Send Reset Code" - same action, different copy).
    this.sendButton = page.getByRole('button', { name: /Send Reset (Link|Code)/i });
    // Verified live: this is a <button>, not an <a>, despite reading like a link.
    this.backToSignInLink = page.getByRole('button', { name: /Back to Sign In/i });
  }

  async goto() {
    await this.page.goto('/forgot-password');
    await expect(this.heading).toBeVisible();
  }

  async submit(email: string) {
    await this.emailInput.fill(email);
    await this.sendButton.click();
  }
}
