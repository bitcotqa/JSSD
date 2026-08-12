import { Page, Locator } from '@playwright/test';

/** The general "Donation" modal opened from the event header button (TS_10). */
export class DonationModal {
  readonly page: Page;
  readonly categoryDropdown: Locator;
  readonly amountInput: Locator;
  readonly messageInput: Locator;
  readonly cancelButton: Locator;
  readonly continueButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.categoryDropdown = page.getByRole('combobox', { name: /donation category/i });
    this.amountInput = page.getByPlaceholder('Enter amount');
    this.messageInput = page.getByPlaceholder('Add a message with your donation');
    this.cancelButton = page.getByRole('button', { name: 'Cancel', exact: true });
    this.continueButton = page.getByRole('button', { name: 'Continue', exact: true });
  }

  async selectCategory(name: string) {
    await this.categoryDropdown.click();
    await this.page.getByRole('option', { name }).click();
  }

  async fillAmount(amount: number) {
    await this.amountInput.fill(String(amount));
  }
}
