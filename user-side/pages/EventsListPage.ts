import { Page, Locator, expect } from '@playwright/test';

export class EventsListPage {
  readonly page: Page;
  readonly heading: Locator;
  readonly eventCards: Locator;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.getByRole('heading', { name: /events/i }).first();
    this.eventCards = page.getByRole('link', { name: 'View Event Details' });
  }

  async goto() {
    await this.page.goto('/events');
  }

  async openFirstEvent() {
    await this.eventCards.first().click();
  }

  async eventCount() {
    return this.eventCards.count();
  }
}
