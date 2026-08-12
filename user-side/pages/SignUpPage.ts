import { Page, Locator, expect } from '@playwright/test';

export interface PrimaryMember {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  streetAddress: string;
  city: string;
  state: string;
  zipCode: string;
}

export class SignUpPage {
  readonly page: Page;
  readonly heading: Locator;
  readonly backButton: Locator;
  readonly firstName: Locator;
  readonly lastName: Locator;
  readonly email: Locator;
  readonly phone: Locator;
  readonly streetAddress: Locator;
  readonly city: Locator;
  readonly stateSelect: Locator;
  readonly zipCode: Locator;
  readonly addMemberButton: Locator;
  readonly submitButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.getByRole('heading', { name: 'Membership Onboarding' });
    this.backButton = page.getByRole('button', { name: 'Back', exact: true });

    // "Enter first/last name" and "name@example.com" placeholders repeat for
    // the optional Secondary Family Member section - the Primary section is
    // always first in DOM order, so .first() (nth(0)) reliably targets it.
    // Phone/street/city/state/zip only exist once (Primary only).
    this.firstName = page.getByPlaceholder('Enter first name').first();
    this.lastName = page.getByPlaceholder('Enter last name').first();
    this.email = page.getByPlaceholder('name@example.com').first();
    this.phone = page.getByPlaceholder('(555) 123-4567');
    this.streetAddress = page.getByPlaceholder('Enter street address');
    this.city = page.getByPlaceholder('City', { exact: true });
    // Not a real accessible name (no aria-label) - "Select State" is just its
    // text content, so match on role alone (it's the only combobox here).
    this.stateSelect = page.getByRole('combobox');
    this.zipCode = page.getByPlaceholder('Zip', { exact: true });

    this.addMemberButton = page.getByRole('button', { name: 'Add Member' });
    this.submitButton = page.getByRole('button', { name: 'Submit Registration' });
  }

  async goto() {
    await this.page.goto('/onboarding');
    await expect(this.heading).toBeVisible();
  }

  async fillPrimaryMember(member: PrimaryMember) {
    await this.firstName.fill(member.firstName);
    await this.lastName.fill(member.lastName);
    await this.email.fill(member.email);
    await this.phone.fill(member.phone);
    await this.streetAddress.fill(member.streetAddress);
    await this.city.fill(member.city);
    await this.stateSelect.click();
    await this.page.getByRole('option', { name: member.state }).click();
    await this.zipCode.fill(member.zipCode);
  }

  async submit() {
    await this.submitButton.click();
  }
}
