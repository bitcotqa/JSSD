import { Page, Locator, expect } from '@playwright/test';

/**
 * NOT verified against the live app - reaching this page normally requires a
 * reset-code link delivered by email, which wasn't available during exploration.
 * Selectors are best-effort from the sheet's described fields; adjust once a
 * real reset link/token is available (see README "Known gaps").
 */
export class ResetPasswordPage {
  readonly page: Page;
  readonly newPasswordInput: Locator;
  readonly confirmPasswordInput: Locator;
  readonly resetButton: Locator;
  readonly backToSignInLink: Locator;

  constructor(page: Page) {
    this.page = page;
    this.newPasswordInput = page.getByLabel(/new password/i);
    this.confirmPasswordInput = page.getByLabel(/confirm password/i);
    this.resetButton = page.getByRole('button', { name: /reset password/i });
    this.backToSignInLink = page.getByRole('link', { name: /Back to Sign In/i });
  }

  async goto(tokenOrCode: string) {
    await this.page.goto(`/reset-password?code=${encodeURIComponent(tokenOrCode)}`);
  }

  async submit(newPassword: string, confirmPassword: string) {
    await this.newPasswordInput.fill(newPassword);
    await this.confirmPasswordInput.fill(confirmPassword);
    await this.resetButton.click();
  }
}
