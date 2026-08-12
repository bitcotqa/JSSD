import { Page, Locator } from '@playwright/test';
import { waitForLoadingGone } from '../utils/navigation';

export class HomePage {
  readonly page: Page;
  readonly homeLink: Locator;
  readonly eventsLink: Locator;
  readonly pathshalaLink: Locator;
  readonly informationLink: Locator;
  readonly bhaktiLink: Locator;
  readonly donateButton: Locator;
  readonly profileLink: Locator;
  readonly logoutButton: Locator;
  readonly seeMoreEventsLink: Locator;
  readonly featuredEventCards: Locator;

  // Contact Us form
  readonly contactFirstName: Locator;
  readonly contactLastName: Locator;
  readonly contactMessage: Locator;
  readonly contactSendButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.homeLink = page.getByRole('link', { name: 'Home', exact: true });
    this.eventsLink = page.getByRole('link', { name: 'Events', exact: true }).first();
    this.pathshalaLink = page.getByRole('link', { name: 'Pathshala', exact: true });
    this.informationLink = page.getByRole('link', { name: 'Information', exact: true });
    this.bhaktiLink = page.getByRole('link', { name: 'Bhakti', exact: true });
    this.donateButton = page.getByRole('button', { name: 'Donate', exact: true });
    this.profileLink = page.locator('a[href="/profile"]').first();
    this.logoutButton = page.getByRole('button', { name: 'Logout' });
    this.seeMoreEventsLink = page.getByRole('link', { name: 'See More Events' });
    this.featuredEventCards = page.locator('text=View Event Details').locator('..');

    this.contactFirstName = page.getByPlaceholder('First Name');
    this.contactLastName = page.getByPlaceholder('Last Name');
    this.contactMessage = page.getByPlaceholder('How can we help you?');
    this.contactSendButton = page.getByRole('button', { name: 'Send Message' });
  }

  async goto() {
    await this.page.goto('/');
  }

  async waitForFeaturedEventsLoaded() {
    await waitForLoadingGone(this.page, 'Loading Featured Events...');
  }

  async sendContactMessage(firstName: string, lastName: string, message: string) {
    await this.contactFirstName.fill(firstName);
    await this.contactLastName.fill(lastName);
    await this.contactMessage.fill(message);
    await this.contactSendButton.click();
  }

  eventDetailsLinkFor(eventTitle: string): Locator {
    return this.page
      .locator('main')
      .getByRole('heading', { name: eventTitle })
      .locator('..')
      .getByRole('link', { name: 'View Event Details' });
  }

  get firstEventDetailsLink(): Locator {
    return this.page.getByRole('link', { name: 'View Event Details' }).first();
  }
}
