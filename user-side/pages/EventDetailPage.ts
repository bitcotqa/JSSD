import { Page, Locator } from '@playwright/test';
import { waitForLoadingGone } from '../utils/navigation';

export class EventDetailPage {
  readonly page: Page;
  readonly backToEventsLink: Locator;
  readonly eventTitle: Locator;
  readonly eventRsvpLink: Locator;
  readonly joinAsVolunteerLink: Locator;
  readonly donationButton: Locator;

  readonly labhsHeading: Locator;
  readonly searchInput: Locator;
  readonly allTab: Locator;
  readonly availableTab: Locator;
  readonly assignedTab: Locator;
  readonly typeDropdown: Locator;
  readonly sortDropdown: Locator;
  readonly labhCards: Locator;
  readonly showingCountText: Locator;

  constructor(page: Page) {
    this.page = page;
    this.backToEventsLink = page.getByRole('link', { name: 'Back to Events' });
    this.eventTitle = page.locator('main').getByRole('heading').first();
    this.eventRsvpLink = page.getByRole('link', { name: 'Event RSVP' });
    this.joinAsVolunteerLink = page.getByRole('link', { name: 'Join as Volunteer' });
    this.donationButton = page.getByRole('button', { name: 'Donation', exact: true });

    this.labhsHeading = page.getByRole('heading', { name: 'Sacred Labhs & Donations' });
    this.searchInput = page.getByPlaceholder('Search labhs by name or description...');
    this.allTab = page.getByRole('tab', { name: 'All' });
    this.availableTab = page.getByRole('tab', { name: 'Available' });
    this.assignedTab = page.getByRole('tab', { name: 'Assigned' });
    this.typeDropdown = page.getByRole('combobox').first();
    this.sortDropdown = page.getByRole('combobox').nth(1);
    this.labhCards = page.locator('text=Fixed Amount:').locator('../..').or(page.locator('text=Biddable').locator('../..'));
    this.showingCountText = page.getByText(/Showing \d+ of \d+ labhs/);
  }

  async goto(eventId: string) {
    await this.page.goto(`/events/${eventId}`);
  }

  async waitForLabhsLoaded() {
    await waitForLoadingGone(this.page, 'Loading sacred labhs...');
  }

  async openDonationModal() {
    await this.donationButton.click();
  }

  /** First "Donate - $x" labh CTA (fixed-price, available). */
  get firstFixedDonateCta(): Locator {
    return this.page.getByRole('link', { name: /^Donate - \$/ }).first();
  }

  /** First "Place Bid" labh CTA (biddable, open). */
  get firstPlaceBidCta(): Locator {
    return this.page.getByRole('link', { name: 'Place Bid' }).first();
  }

  soldBadgeFor(labhCardText: string): Locator {
    return this.page.getByText(labhCardText).locator('..').getByText('Taken');
  }
}
