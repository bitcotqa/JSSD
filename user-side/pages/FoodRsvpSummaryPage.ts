import { Page, Locator, expect } from '@playwright/test';

export class FoodRsvpSummaryPage {
  readonly page: Page;
  readonly heading: Locator;
  readonly attendeesText: Locator;
  readonly attendeeDetailsSection: Locator;
  readonly makeDonationButton: Locator;
  readonly backButton: Locator;
  readonly confirmButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.getByText('RSVP Summary');
    this.attendeesText = page.getByText(/Attendees:/).locator('..').first();
    this.attendeeDetailsSection = page.getByText('Attendee Details:').locator('..');
    this.makeDonationButton = page.getByRole('button', { name: 'Make a Donation' });
    this.backButton = page.getByRole('button', { name: 'Back', exact: true });
    this.confirmButton = page.getByRole('button', { name: 'Confirm Event RSVP' });
  }
}
