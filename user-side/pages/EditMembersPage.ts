import { Page, Locator } from '@playwright/test';

/**
 * /profile/edit-members/:memberId - reached via the "Edit Members" link on
 * the Member Info tab. Verified live structure:
 *  - Each existing member is its own card with separate First/Last Name
 *    inputs, a disabled Role input, a disabled Email input, an editable
 *    Phone Number input, and a Food Preference combobox. Non-primary cards
 *    have a "Deactivate" button; the Primary Member card does not.
 *  - The Primary Member's card always renders first (verified across
 *    multiple loads) - field locators below use that fixed position instead
 *    of scoping by name/heading, since ancestor-based card scoping proved
 *    unreliable (the placeholder attribute is shared across every card, so
 *    getByPlaceholder alone matches all of them - position is the only
 *    stable disambiguator here).
 *  - "Save Changes" is disabled until a field actually changes.
 *  - The "Add New Members" section only renders its form (Add Member button
 *    + fields) when the family is under the 10-member cap - at capacity it
 *    shows "You have reached the maximum limit of 10 family members." with
 *    no interactive form at all.
 */
export class EditMembersPage {
  readonly page: Page;
  readonly currentMembersSection: Locator;
  readonly addNewMembersSection: Locator;
  readonly maxCapacityMessage: Locator;
  readonly nameInput: Locator;
  readonly emailInput: Locator;
  readonly phoneInput: Locator;
  readonly addMemberButton: Locator;
  readonly saveChangesButton: Locator;
  readonly cancelButton: Locator;
  readonly under18Checkbox: Locator;
  readonly systemAccessCheckbox: Locator;

  constructor(page: Page) {
    this.page = page;
    // The heading + its subtitle live in one wrapper div; the actual member
    // cards / add-member form live in a SIBLING wrapper div one level up -
    // ".." alone only reaches the heading's own (card-less) wrapper.
    this.currentMembersSection = page.getByRole('heading', { name: 'Current Members' }).locator('../..');
    this.addNewMembersSection = page.getByRole('heading', { name: 'Add New Members' }).locator('../..');
    this.maxCapacityMessage = page.getByText(/reached the maximum limit of \d+ family members/i);

    // "Add New Members" form fields (only present under the 10-member cap).
    this.nameInput = this.addNewMembersSection.getByPlaceholder('Enter first name');
    this.emailInput = this.addNewMembersSection.getByPlaceholder(/email/i);
    this.phoneInput = this.addNewMembersSection.getByPlaceholder('Enter phone number');
    this.addMemberButton = page.getByRole('button', { name: 'Add Member' });

    this.saveChangesButton = page.getByRole('button', { name: 'Save Changes' });
    this.cancelButton = page.getByRole('button', { name: 'Cancel', exact: true });
    this.under18Checkbox = page.getByRole('checkbox', { name: /under 18/i });
    this.systemAccessCheckbox = page.getByRole('checkbox', { name: /system access/i });
  }

  async isAtMaxCapacity(): Promise<boolean> {
    return (await this.maxCapacityMessage.count()) > 0;
  }

  /** All existing-member Phone Number inputs, in card order (Primary is index 0). */
  get existingMemberPhoneInputs(): Locator {
    // Scope to "Current Members" only, so this never picks up the "Add New
    // Members" section's own phone input (which shares the same placeholder).
    return this.currentMembersSection.getByPlaceholder('Enter phone number');
  }

  get existingMemberHeadings(): Locator {
    return this.currentMembersSection.getByRole('heading');
  }

  /** Phone input for the first non-primary member (index 1 - Primary is always index 0). */
  get firstNonPrimaryPhoneInput(): Locator {
    return this.existingMemberPhoneInputs.nth(1);
  }

  get firstNonPrimaryMemberHeading(): Locator {
    return this.existingMemberHeadings.nth(1);
  }

  async nameOfFirstNonPrimaryMember(): Promise<string> {
    return (await this.firstNonPrimaryMemberHeading.textContent()) ?? '';
  }

  /** Deactivate button for the first non-primary member (same card position). */
  get firstNonPrimaryDeactivateButton(): Locator {
    return this.page.getByRole('button', { name: 'Deactivate' }).first();
  }

  memberCard(fullName: string): Locator {
    return this.page.getByRole('heading', { name: fullName, exact: true }).locator('../..');
  }
}
