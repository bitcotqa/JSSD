import { test, expect } from '@playwright/test';
import { openFirstEvent } from '../utils/navigation';
import { LabhDonatePage } from '../pages/LabhDonatePage';

async function openBiddableLabh(page: import('@playwright/test').Page) {
  const detail = await openFirstEvent(page);
  if ((await detail.firstPlaceBidCta.count()) === 0) {
    test.skip(true, 'No open biddable labh in current seed data.');
  }
  await detail.firstPlaceBidCta.click();
  const bid = new LabhDonatePage(page);
  await expect(bid.bidHeading).toBeVisible();
  return bid;
}

test.describe('TS_12 - Validation of the Biddable Labh Screen', () => {
  test('TC_12_001 - Minimum next bid reflects current highest', async ({ page }) => {
    const bid = await openBiddableLabh(page);
    const highestText = await bid.currentHighestBidText.textContent();
    const highest = Number(highestText?.match(/\$([\d,.]+)/)?.[1]?.replace(/,/g, ''));
    const min = await bid.minimumNextBid();
    expect(min).toBe(highest + 1);
  });

  test('TC_12_002 - Bidding the current highest is rejected', async ({ page }) => {
    const bid = await openBiddableLabh(page);
    const min = await bid.minimumNextBid();
    await bid.bidAmountInput.fill(String(min - 1));
    await bid.confirmBidButton.click();
    await expect(bid.toast(new RegExp(`Minimum bid amount is \\$${min}`))).toBeVisible();
  });

  test('TC_12_003 - Bidding Overview lists the current leader', async ({ page }) => {
    await openBiddableLabh(page);
    await expect(page.getByText('HIGHEST BID')).toBeVisible();
  });

  test('TC_12_004 - Timestamp is shown under the highest bidder', async ({ page }) => {
    await openBiddableLabh(page);
    await expect(page.getByText(/\d{1,2}\/\d{1,2}\/\d{4},?\s+\d{1,2}:\d{2}/)).toBeVisible();
  });

  test('TC_12_005 - "Ends in" timer is displayed', async ({ page }) => {
    await openBiddableLabh(page);
    await expect(page.getByText(/Ends in \d+d \d+h/)).toBeVisible();
  });

  test('TC_12_006 - Summary "Your Bid" syncs with the typed amount', async ({ page }) => {
    const bid = await openBiddableLabh(page);
    const min = await bid.minimumNextBid();
    await bid.bidAmountInput.fill(String(min + 10));
    await expect(bid.yourBidSummaryText).toContainText(`$${min + 10}`);
  });

  test('TC_12_007 - Anonymous toggle updates the Summary label', async ({ page }) => {
    const bid = await openBiddableLabh(page);
    await expect(bid.anonymousSummaryText).toContainText('No');
    await bid.anonymousBidCheckbox.check();
    await expect(bid.anonymousSummaryText).toContainText('Yes');
  });

  test('TC_12_008 - Message textarea handles multi-line input', async ({ page }) => {
    const bid = await openBiddableLabh(page);
    const message = 'Line one.\nLine two.\nLine three.';
    await bid.bidMessageInput.fill(message);
    await expect(bid.bidMessageInput).toHaveValue(message);
  });

  test('TC_12_009 - Highest bid row is visually distinguished', async ({ page }) => {
    await openBiddableLabh(page);
    await expect(page.getByText('HIGHEST BID')).toBeVisible();
  });

  test('TC_12_010 - Back to Event returns without losing session', async ({ page }) => {
    const bid = await openBiddableLabh(page);
    await bid.backToEventButton.click();
    await expect(page.getByRole('heading', { name: 'Sacred Labhs & Donations' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Logout' })).toBeVisible({ timeout: 30_000 });
  });
});
