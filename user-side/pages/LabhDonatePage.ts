import { Page, Locator } from '@playwright/test';

/**
 * Covers the shared /donate/:labhId?eventId=... route, used for both:
 *  - Biddable labhs ("Place Bid" CTA) - verified against the live app (TS_12)
 *  - Fixed-price labhs ("Donate - $x" CTA) - selectors inferred from the sheet's
 *    TS_13 description ("Complete Your Donation" / "Confirm Donation"); not
 *    click-tested live since it processes a real fixed donation. Verify with
 *    codegen before relying on these for CI.
 */
export class LabhDonatePage {
  readonly page: Page;
  readonly backToEventButton: Locator;

  // Biddable variant
  readonly bidHeading: Locator;
  readonly bidAmountInput: Locator;
  readonly anonymousBidCheckbox: Locator;
  readonly bidMessageInput: Locator;
  readonly confirmBidButton: Locator;
  readonly currentHighestBidText: Locator;
  readonly minimumNextBidText: Locator;

  // Fixed-price variant
  readonly fixedHeading: Locator;
  readonly anonymousDonationCheckbox: Locator;
  readonly donationMessageInput: Locator;
  readonly confirmDonationButton: Locator;

  // Shared summary panel
  readonly summaryHeading: Locator;
  readonly yourBidSummaryText: Locator;
  readonly anonymousSummaryText: Locator;

  constructor(page: Page) {
    this.page = page;
    this.backToEventButton = page.getByRole('button', { name: 'Back to Event' })
      .or(page.getByRole('link', { name: 'Back to Event' }));

    this.bidHeading = page.getByRole('heading', { name: 'Place Your Bid' });
    this.bidAmountInput = page.getByPlaceholder('Enter amount');
    this.anonymousBidCheckbox = page.getByRole('checkbox', { name: /make this bid anonymous/i });
    this.bidMessageInput = page.getByPlaceholder('Add a message with your bid');
    this.confirmBidButton = page.getByRole('button', { name: 'Confirm Bid' });
    this.currentHighestBidText = page.getByText(/Current highest bid: \$/);
    this.minimumNextBidText = page.getByText(/Minimum next bid: \$/);

    this.fixedHeading = page.getByRole('heading', { name: 'Complete Your Donation' });
    this.anonymousDonationCheckbox = page.getByRole('checkbox', { name: /make this donation anonymous/i });
    this.donationMessageInput = page.getByPlaceholder(/message/i);
    this.confirmDonationButton = page.getByRole('button', { name: 'Confirm Donation' });

    this.summaryHeading = page.getByRole('heading', { name: 'Summary' });
    this.yourBidSummaryText = page.getByText('Your Bid:').locator('..');
    this.anonymousSummaryText = page.getByText('Anonymous:').locator('..');
  }

  /** Reads the numeric minimum next bid, e.g. "Minimum next bid: $803" -> 803 */
  async minimumNextBid(): Promise<number> {
    const text = await this.minimumNextBidText.textContent();
    return Number(text?.match(/\$([\d,.]+)/)?.[1]?.replace(/,/g, '') ?? NaN);
  }

  /** Validation/error toasts render in the notifications region, not inline. */
  toast(textOrPattern: string | RegExp): Locator {
    return this.page.getByText(textOrPattern);
  }
}
