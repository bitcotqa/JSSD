import { Page, Locator, expect } from '@playwright/test';

/**
 * /pathshala - landing page (heading, intro, events calendar) and
 * /pathshala/register - the Student Registration form, reached via the
 * "Register for Pathshala" link. Verified live structure:
 *  - "JSSD Member" and "Registration Notification", and every per-student
 *    Email/Phone input, are `readonly` and auto-populated by the app -
 *    "JSSD Member" always shows the account's Primary + Secondary members;
 *    "Registration Notification" is the logged-in user's own email; a
 *    student's Email/Phone fill in from that family member's stored profile
 *    the moment they're selected in the Name dropdown. None of these are
 *    free-text fields a user can type into or leave blank, despite the
 *    sheet describing mandatory/format-validation checks for them - see
 *    README "Known deviations".
 *  - Student cards are a strict accordion: adding a new student expands it
 *    and REMOVES the previous card's fields from the DOM entirely (not just
 *    visually hidden) until it's clicked open again. `studentNameCombobox(i)`
 *    etc. only resolve for the currently-expanded card.
 *  - Each student card's Name/School Grade/Pathshala Level/Language fields
 *    are Radix-style custom selects: a trigger `button[role="combobox"]`
 *    with a predictable id (`name-{i}`, `grade-{i}`, `level-{i}`,
 *    `language-{i}`, 0-indexed per student card) that opens a listbox of
 *    `role="option"` items on click.
 *  - Food/Cleaning slot dates are plain `<div>`s with a click handler and NO
 *    ARIA role at all (not a button/radio) - selection state and the
 *    fully-booked state are both CSS-class-only signals (`cursor-not-allowed`
 *    when full, `border-orange-500` when selected), verified live. This is
 *    a real accessibility gap in the app, not a test workaround choice.
 *  - The four Terms checkboxes have no accessible name of their own; each is
 *    anchored here by a unique text fragment from its own paragraph.
 *  - The "Register" button is `disabled` by a real-time form validator until
 *    Name/Grade/Level/Language and all four Terms checkboxes are set - there
 *    is no "click submit and read an inline error" flow for missing-field
 *    cases. Negative mandatory-field tests fill everything else and assert
 *    `registerSubmitButton` stays disabled. EXCEPTION: the food/cleaning
 *    slots are NOT included in that validation, despite the sheet assuming
 *    they're mandatory - verified live, the button stays enabled and a
 *    manual submission with only one slot set was accepted. See the
 *    deviation notes on TC_PATH_029/034 in ts21-pathshala.spec.ts.
 *  - There is no "success"/"thank you" message anywhere on this form after
 *    submitting - the real signal is the form re-rendering the student
 *    heading as "Student #N - <name>" and the chosen slot card as "...
 *    (Pending Approval)". A manual check also found that state does not
 *    survive a page reload (resets to blank) - a likely product bug, not
 *    something to build a persistence assertion around.
 */
export class PathshalaPage {
  readonly page: Page;

  // Landing page
  readonly landingHeading: Locator;
  readonly registerButton: Locator;
  readonly eventsCalendarHeading: Locator;
  readonly noEventsMessage: Locator;

  // Registration form
  readonly registrationHeading: Locator;
  readonly backToEventsLink: Locator;
  readonly jssdMemberInput: Locator;
  readonly notificationEmailInput: Locator;
  readonly addNewStudentButton: Locator;
  readonly totalFeesText: Locator;
  readonly foodSlotHeading: Locator;
  readonly cleaningSlotHeading: Locator;
  readonly curriculumLink: Locator;
  readonly registerSubmitButton: Locator;
  readonly seniorsHeading: Locator;

  // Terms & Agreements checkboxes - each anchored to a unique text fragment
  // in its own paragraph (see class doc comment - no accessible name exists).
  readonly curriculumCheckbox: Locator;
  readonly whatsappCheckbox: Locator;
  readonly orientationCheckbox: Locator;
  readonly feesCheckbox: Locator;

  constructor(page: Page) {
    this.page = page;

    this.landingHeading = page.getByRole('heading', { name: 'Pathshala Sunday School' });
    this.registerButton = page.getByRole('link', { name: 'Register for Pathshala' });
    this.eventsCalendarHeading = page.getByRole('heading', { name: 'Pathshala Events & Calendar' });
    this.noEventsMessage = page.getByText('No events found.');

    this.registrationHeading = page.getByRole('heading', { name: /Pathshala Student Registration/ });
    this.backToEventsLink = page.getByRole('link', { name: 'Back to Events' });
    this.jssdMemberInput = page.getByRole('textbox', { name: 'JSSD Member' });
    this.notificationEmailInput = page.getByRole('textbox', { name: 'Registration Notification' });
    this.addNewStudentButton = page.getByRole('button', { name: 'Add New Student' });
    this.totalFeesText = page.getByText('TOTAL REGISTRATION FEES').locator('..');
    this.foodSlotHeading = page.getByRole('heading', { name: 'Food Serving Slot Selection' });
    this.cleaningSlotHeading = page.getByRole('heading', { name: 'Cleaning Service Slot Selection' });
    this.curriculumLink = page.getByRole('link', { name: /jaina\.org\/page\/pathshalabooks/ });
    this.registerSubmitButton = page.getByRole('button', { name: 'Register', exact: true });
    this.seniorsHeading = page.getByRole('heading', { name: 'Pathshala Registration for Seniors' });

    this.curriculumCheckbox = page.getByText(/Jaina curriculum textbook/).locator('..').getByRole('checkbox');
    this.whatsappCheckbox = page.getByText(/Whatsapp group/).locator('..').getByRole('checkbox');
    this.orientationCheckbox = page.getByText(/Orientation Day is/).locator('..').getByRole('checkbox');
    this.feesCheckbox = page.getByText(/non-refundable and non-cancellable/).locator('..').getByRole('checkbox');
  }

  async goto() {
    await this.page.goto('/pathshala');
  }

  async gotoRegister() {
    await this.page.goto('/pathshala/register');
  }

  // --- Per-student card fields (0-indexed, matching the app's own id suffix) ---

  studentNameCombobox(index: number): Locator {
    return this.page.locator(`#name-${index}`);
  }

  studentEmailInput(index: number): Locator {
    return this.page.locator(`#email-${index}`);
  }

  studentGradeCombobox(index: number): Locator {
    return this.page.locator(`#grade-${index}`);
  }

  studentLevelCombobox(index: number): Locator {
    return this.page.locator(`#level-${index}`);
  }

  studentLanguageCombobox(index: number): Locator {
    return this.page.locator(`#language-${index}`);
  }

  /** Opens a custom combobox trigger and selects the option by its visible text. */
  async selectComboboxOption(combobox: Locator, optionText: string) {
    await combobox.click();
    await this.page.getByRole('option', { name: optionText, exact: true }).click();
  }

  /**
   * The card heading text (e.g. "Student #2") collides with a same-worded
   * toast notification ("Student #2 slot added") that briefly appears after
   * clicking "Add New Student" - scoping to `span` (the heading's real tag;
   * the toast is a `div`) avoids that strict-mode violation.
   */
  studentHeading(studentNumber: number): Locator {
    return this.page.locator('span').filter({ hasText: `Student #${studentNumber}` });
  }

  /**
   * "Remove This Student" - a real button, but only rendered inside the
   * currently-EXPANDED card (the accordion; see class comment). The "⊖"/"+"
   * glyph in the card header is a separate expand/collapse toggle, not a
   * remove control - do not confuse the two (an earlier version of this
   * method mistakenly targeted "⊖" and only ever toggled the accordion).
   */
  get removeThisStudentButton(): Locator {
    return this.page.getByRole('button', { name: /Remove This Student/i });
  }

  // --- Food / Cleaning slot cards ---

  /**
   * A slot date card, scoped under the given section heading so the same
   * date (e.g. "July 20, 2026") resolves to the right list when it appears
   * in both Food and Cleaning sections. Three parent hops from the date
   * text reaches the clickable card div - verified live (see class comment).
   */
  private slotCard(sectionHeading: Locator, dateText: string): Locator {
    return sectionHeading.locator('../..').getByText(dateText, { exact: true }).locator('../../..');
  }

  foodSlotCard(dateText: string): Locator {
    return this.slotCard(this.foodSlotHeading, dateText);
  }

  cleaningSlotCard(dateText: string): Locator {
    return this.slotCard(this.cleaningSlotHeading, dateText);
  }

  async isSlotFull(card: Locator): Promise<boolean> {
    return /cursor-not-allowed/.test((await card.getAttribute('class')) ?? '');
  }

  async isSlotSelected(card: Locator): Promise<boolean> {
    return /border-orange-500/.test((await card.getAttribute('class')) ?? '');
  }

  // --- Seniors section admin email links ---

  adminEmailLink(email: string): Locator {
    return this.page.getByRole('link', { name: email });
  }
}
