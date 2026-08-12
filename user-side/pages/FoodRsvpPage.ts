import { Page, Locator } from '@playwright/test';
import { checkboxNear, pickUnselectedCheckbox } from '../utils/navigation';

export class FoodRsvpPage {
  readonly page: Page;
  readonly backToEventLink: Locator;
  readonly heading: Locator;
  readonly dateRangeText: Locator;
  readonly multipleSessionsText: Locator;
  readonly addMemberButton: Locator;
  readonly totalAttendeesText: Locator;
  readonly backButton: Locator;
  readonly continueToSummaryButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.backToEventLink = page.getByRole('link', { name: 'Back to Event' });
    this.heading = page.getByRole('heading', { name: 'Event RSVP' });
    this.dateRangeText = page.getByText(/\d{4}-\d{2}-\d{2} - \d{4}-\d{2}-\d{2}/);
    this.multipleSessionsText = page.getByText('Multiple sessions');
    this.addMemberButton = page.getByRole('button', { name: 'Add Member' });
    this.totalAttendeesText = page.getByText(/Total Attendees: \d+/);
    this.backButton = page.getByRole('button', { name: 'Back', exact: true });
    this.continueToSummaryButton = page.getByRole('button', { name: 'Continue to Summary' });
  }

  /**
   * Attendee checkboxes in this list are not programmatically associated with
   * their label text (no aria-label/for), so we locate the nearest checkbox
   * to the label text by layout instead of by accessible name.
   */
  attendeeCheckbox(name: string): Locator {
    return checkboxNear(this.page, name);
  }

  /**
   * Attendee checkboxes that are not yet selected, excluding "Including
   * Food" (a per-attendee food sub-toggle, not a new attendee - it's the
   * only checkbox here with a real aria-label, which is how we exclude it).
   * Use this instead of positional nth() indexing: which attendee is
   * pre-selected by default is not guaranteed by index.
   */
  get unselectedAttendeeCheckboxes(): Locator {
    return this.page.locator('button[role="checkbox"][aria-checked="false"]:not([aria-label="Including Food"])');
  }

  /**
   * A specific unselected checkbox as a fixed-position locator (nth() over
   * ALL attendee checkboxes, not just unselected ones) - safe to click twice
   * in a row (select, then deselect). `unselectedAttendeeCheckboxes.first()`
   * is NOT safe for that: it re-queries "currently unselected" on every
   * action, so a second click lands on a different checkbox once the first
   * one becomes checked.
   */
  async pickUnselectedCheckbox(): Promise<Locator> {
    const all = this.page.locator('button[role="checkbox"]:not([aria-label="Including Food"])');
    return pickUnselectedCheckbox(all);
  }

  async totalAttendees(): Promise<number> {
    const text = await this.totalAttendeesText.textContent();
    return Number(text?.match(/\d+/)?.[0] ?? 0);
  }
}
