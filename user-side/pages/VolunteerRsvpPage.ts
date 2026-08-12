import { Page, Locator } from '@playwright/test';
import { checkboxNear, pickUnselectedCheckbox } from '../utils/navigation';

export class VolunteerRsvpPage {
  readonly page: Page;
  readonly backToEventLink: Locator;
  readonly heading: Locator;
  readonly totalVolunteersText: Locator;
  readonly cancelButton: Locator;
  readonly nextButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.backToEventLink = page.getByRole('link', { name: 'Back to Event' });
    this.heading = page.getByRole('heading', { name: 'Join as Volunteer' });
    this.totalVolunteersText = page.getByText(/Total Volunteers: \d+/);
    // Verified live: "Cancel" renders as a <link>, not a <button>, on this screen.
    this.cancelButton = page.getByRole('link', { name: 'Cancel', exact: true });
    this.nextButton = page.getByRole('button', { name: 'Next', exact: true });
  }

  /** See FoodRsvpPage for why this uses a layout-based locator instead of getByLabel. */
  volunteerCheckbox(name: string): Locator {
    return checkboxNear(this.page, name);
  }

  /** Volunteer checkboxes not yet selected - see FoodRsvpPage.unselectedAttendeeCheckboxes. */
  get unselectedVolunteerCheckboxes(): Locator {
    return this.page.locator('button[role="checkbox"][aria-checked="false"]');
  }

  /** Fixed-position unselected checkbox, safe to click twice - see utils/navigation.pickUnselectedCheckbox. */
  async pickUnselectedCheckbox(): Promise<Locator> {
    return pickUnselectedCheckbox(this.page.locator('button[role="checkbox"]'));
  }

  /**
   * A fixed-position checkbox plus its current state, preferring an
   * unselected one but falling back to a selected one (e.g. every family
   * member is already a registered volunteer from earlier test runs against
   * this shared account) - lets a test verify the toggle delta either way.
   */
  async pickAnyCheckbox(): Promise<{ checkbox: Locator; wasSelected: boolean } | null> {
    const all = this.page.locator('button[role="checkbox"]');
    const count = await all.count();
    if (count === 0) return null; // e.g. every family member is already a registered volunteer
    for (let i = 0; i < count; i++) {
      if ((await all.nth(i).getAttribute('aria-checked')) === 'false') return { checkbox: all.nth(i), wasSelected: false };
    }
    return { checkbox: all.nth(0), wasSelected: true };
  }

  async totalVolunteers(): Promise<number> {
    const text = await this.totalVolunteersText.textContent();
    return Number(text?.match(/\d+/)?.[0] ?? 0);
  }
}
