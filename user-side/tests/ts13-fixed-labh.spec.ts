import { test, expect } from '@playwright/test';
import { openFirstEvent } from '../utils/navigation';
import { LabhDonatePage } from '../pages/LabhDonatePage';

/**
 * Not click-tested live (each run would create a real fixed-amount donation
 * on a "Taken"/sold-out labh in the current seed data, or consume an
 * available one). Locators follow the sheet's described copy for this
 * screen ("Complete Your Donation" / "Confirm Donation") - verify with
 * codegen once an available fixed-price labh exists to test against.
 */
async function openFixedLabh(page: import('@playwright/test').Page) {
  const detail = await openFirstEvent(page);
  const cta = detail.firstFixedDonateCta;
  if ((await cta.count()) === 0) {
    test.skip(true, 'No available (non-sold) fixed-price labh in current seed data.');
  }
  await cta.click();
  const donate = new LabhDonatePage(page);
  await expect(donate.fixedHeading).toBeVisible();
  return donate;
}

test.describe('TS_13 - Validation of the Fixed Labh Screen', () => {
  test('TC_13_001 - Summary shows event, amount, and anonymous state', async ({ page }) => {
    const donate = await openFixedLabh(page);
    await expect(donate.summaryHeading).toBeVisible();
    await expect(page.getByText(/\$\d/).first()).toBeVisible();
    await expect(donate.anonymousSummaryText).toBeVisible();
  });

  test('TC_13_002 - Optional message is accepted', async ({ page }) => {
    const donate = await openFixedLabh(page);
    await donate.donationMessageInput.fill('Automated Playwright test message.');
    await expect(donate.donationMessageInput).toHaveValue('Automated Playwright test message.');
  });

  test('TC_13_003 - Anonymous toggle syncs to the Summary', async ({ page }) => {
    const donate = await openFixedLabh(page);
    await expect(donate.anonymousSummaryText).toContainText('No');
    await donate.anonymousDonationCheckbox.check();
    await expect(donate.anonymousSummaryText).toContainText('Yes');
  });

  test('TC_13_004 - Time slot instructions are visible when applicable', async ({ page }) => {
    const donate = await openFixedLabh(page);
    const slotText = page.getByText(/choose your preferred time slot/i);
    if ((await slotText.count()) === 0) {
      test.skip(true, 'This labh has a single time slot - no slot selector expected.');
    }
    await expect(slotText).toBeVisible();
  });

  test('TC_13_005 - Confirm Donation processes the payment', async ({ page }) => {
    const donate = await openFixedLabh(page);
    await donate.confirmDonationButton.click();
    await expect(page.getByText(/success|thank you|receipt/i).first()).toBeVisible({ timeout: 30_000 });
  });

  test('TC_13_006 - Header and subheader text', async ({ page }) => {
    const donate = await openFixedLabh(page);
    await expect(donate.fixedHeading).toHaveText('Complete Your Donation');
    await expect(page.getByText('Review and confirm your donation details')).toBeVisible();
  });

  test('TC_13_007 - Back to Event navigation', async ({ page }) => {
    const donate = await openFixedLabh(page);
    await donate.backToEventButton.click();
    await expect(page.getByRole('heading', { name: 'Sacred Labhs & Donations' })).toBeVisible();
  });
});
