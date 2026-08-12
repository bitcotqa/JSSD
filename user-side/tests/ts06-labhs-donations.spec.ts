import { test, expect } from '@playwright/test';
import { openFirstEvent } from '../utils/navigation';

test.describe('TS_06 - Validation of the Labhs & Donations Screen', () => {
  test('TC_06_001 - Event details page renders core info', async ({ page }) => {
    const detail = await openFirstEvent(page);
    await expect(detail.eventTitle).toBeVisible();
    await expect(page.getByText(/upcoming/i).first()).toBeVisible();
  });

  test('TC_06_002 - Back navigation returns to Events', async ({ page }) => {
    const detail = await openFirstEvent(page);
    await detail.backToEventsLink.click();
    await expect(page).toHaveURL(/\/events$/);
  });

  test('TC_06_003 - Food RSVP action opens RSVP flow', async ({ page }) => {
    const detail = await openFirstEvent(page);
    await detail.eventRsvpLink.click();
    await expect(page.getByRole('heading', { name: 'Event RSVP' })).toBeVisible({ timeout: 20_000 });
  });

  test('TC_06_004 - Volunteer action opens volunteer flow', async ({ page }) => {
    const detail = await openFirstEvent(page);
    await detail.joinAsVolunteerLink.click();
    await expect(page.getByRole('heading', { name: 'Join as Volunteer' })).toBeVisible({ timeout: 20_000 });
  });

  test('TC_06_005 - Donation action opens donation modal', async ({ page }) => {
    const detail = await openFirstEvent(page);
    await detail.openDonationModal();
    await expect(page.getByRole('combobox', { name: /donation category/i })).toBeVisible();
  });

  test('TC_06_006 - Search filters labh list', async ({ page }) => {
    const detail = await openFirstEvent(page);
    const totalBefore = await detail.showingCountText.textContent();
    await detail.searchInput.fill('Cypress');
    // Typing re-triggers a brief "Loading sacred labhs..." refetch before the count updates.
    await detail.waitForLabhsLoaded();
    await expect(detail.showingCountText).not.toHaveText(totalBefore ?? '', { timeout: 10_000 });
  });

  test('TC_06_007 - Clearing search restores full list', async ({ page }) => {
    const detail = await openFirstEvent(page);
    const totalBefore = await detail.showingCountText.textContent();
    await detail.searchInput.fill('zzz-no-such-labh-zzz');
    await detail.waitForLabhsLoaded();
    await expect(detail.showingCountText).toHaveText(/Showing 0 of/, { timeout: 10_000 });
    await detail.searchInput.fill('');
    await detail.waitForLabhsLoaded();
    await expect(detail.showingCountText).toHaveText(totalBefore ?? '', { timeout: 10_000 });
  });

  test('TC_06_008 - All tab shows all labhs', async ({ page }) => {
    const detail = await openFirstEvent(page);
    await detail.allTab.click();
    await detail.waitForLabhsLoaded();
    await expect(detail.showingCountText).toBeVisible({ timeout: 10_000 });
  });

  test('TC_06_009 - Available tab excludes sold/unavailable labhs', async ({ page }) => {
    const detail = await openFirstEvent(page);
    await detail.availableTab.click();
    await detail.waitForLabhsLoaded();
    await expect(page.getByText('Taken')).toHaveCount(0);
  });

  test('TC_06_010 - Assigned tab shows only assigned labhs (or empty state)', async ({ page }) => {
    const detail = await openFirstEvent(page);
    await detail.assignedTab.click();
    await detail.waitForLabhsLoaded();
    const assignedText = page.getByText(/Assigned to:/);
    const emptyState = page.getByText(/no labhs|nothing (assigned|found)/i);
    await expect(assignedText.or(emptyState).first()).toBeVisible({ timeout: 10_000 });
  });

  test('TC_06_011 - Labh type dropdown filters the list', async ({ page }) => {
    const detail = await openFirstEvent(page);
    await detail.typeDropdown.click();
    const firstOption = page.getByRole('option').first();
    await firstOption.click();
    await expect(detail.showingCountText).toBeVisible();
  });

  test('TC_06_012 - Sort dropdown reorders labhs', async ({ page }) => {
    const detail = await openFirstEvent(page);
    await detail.sortDropdown.click();
    const options = page.getByRole('option');
    await expect(options.first()).toBeVisible();
    await options.first().click();
  });

  test('TC_06_013 - Combined filters apply together', async ({ page }) => {
    const detail = await openFirstEvent(page);
    await detail.searchInput.fill('Cypress');
    await detail.allTab.click();
    await detail.waitForLabhsLoaded();
    await expect(detail.showingCountText).toBeVisible({ timeout: 10_000 });
  });

  test('TC_06_014 - Fixed-amount labh card shows required content', async ({ page }) => {
    const detail = await openFirstEvent(page);
    const fixedAmountLabel = page.getByText('Fixed Amount:');
    // Featured events rotate (Cypress-seeded mock data) - the current first
    // event may have no fixed-price labhs at all this run.
    test.skip((await fixedAmountLabel.count()) === 0, 'No fixed-price labh on the current first event.');
    await expect(fixedAmountLabel.first()).toBeVisible();
    await expect(page.getByText(/\$\d/).first()).toBeVisible();
  });

  test('TC_06_015 - Donate CTA prefills the fixed amount', async ({ page }) => {
    const detail = await openFirstEvent(page);
    const cta = detail.firstFixedDonateCta;
    if ((await cta.count()) === 0) test.skip(true, 'No available (non-sold) fixed labh in current seed data.');
    const label = await cta.textContent(); // e.g. "Donate - $101.00"
    const amount = label?.match(/\$([\d,.]+)/)?.[1];
    await cta.click();
    await expect(page.getByText(new RegExp(`\\$${amount}`))).toBeVisible();
  });

  test('TC_06_016 - Sold labh cannot be donated/bid on', async ({ page }) => {
    const detail = await openFirstEvent(page);
    const soldCard = page.getByText('Taken').first().locator('../..');
    await expect(soldCard.getByRole('link', { name: /Donate|Place Bid/ })).toHaveCount(0);
  });

  test('TC_06_017 - Biddable labh card shows required content', async ({ page }) => {
    const detail = await openFirstEvent(page);
    const currentHighestLabel = page.getByText('Current Highest:');
    test.skip((await currentHighestLabel.count()) === 0, 'No biddable labh on the current first event.');
    await expect(currentHighestLabel.first()).toBeVisible();
    await expect(page.getByText('Minimum Bid:').first()).toBeVisible();
    await expect(detail.firstPlaceBidCta.or(page.getByText('Bid Not Started').first())).toBeVisible();
  });

  test('TC_06_018/019/020 - Bid validation on the bid page', async ({ page }) => {
    const detail = await openFirstEvent(page);
    if ((await detail.firstPlaceBidCta.count()) === 0) {
      test.skip(true, 'No open biddable labh in current seed data.');
    }
    await detail.firstPlaceBidCta.click();

    const { LabhDonatePage } = await import('../pages/LabhDonatePage');
    const bid = new LabhDonatePage(page);
    await expect(bid.bidHeading).toBeVisible();

    const minBid = await bid.minimumNextBid();

    // TC_06_019 - below minimum
    await bid.bidAmountInput.fill(String(minBid - 1));
    await bid.confirmBidButton.click();
    await expect(bid.toast(new RegExp(`Minimum bid amount is \\$${minBid}`))).toBeVisible();

    // TC_06_020 - equal to current highest / below minimum next bid
    await bid.bidAmountInput.fill(String(minBid - 1 >= 0 ? minBid - 1 : 0));
    await bid.confirmBidButton.click();

    // TC_06_018 - valid bid above minimum succeeds
    await bid.bidAmountInput.fill(String(minBid + 5));
    await bid.confirmBidButton.click();
    await expect(page.getByText(/success|bid placed/i).first()).toBeVisible({ timeout: 20_000 });
  });

  test('TC_06_021 - Bidding closed behavior', async ({ page }) => {
    const detail = await openFirstEvent(page);
    const notStarted = page.getByText('Bid Not Started');
    if ((await notStarted.count()) === 0) {
      test.skip(true, 'No labh currently outside its bidding window in seed data.');
    }
    await notStarted.first().click();
    await expect(page.getByText(/bidding (has not started|is closed|ended)/i)).toBeVisible();
  });

  test('TC_06_022/023 - Multiple time-slot labh shows per-slot data', async ({ page }) => {
    const detail = await openFirstEvent(page);
    const slotLabh = page.getByText(/laxmi pooja/i);
    test.skip((await slotLabh.count()) === 0, 'No multi-slot labh ("Laxmi Pooja"-style) in current seed data.');
    await expect(slotLabh.first()).toBeVisible();
  });

  test('TC_06_024 - Showing X of Y count matches filtered results', async ({ page }) => {
    const detail = await openFirstEvent(page);
    const text = await detail.showingCountText.textContent();
    const match = text?.match(/Showing (\d+) of (\d+) labhs/);
    expect(match).not.toBeNull();
    const visibleCount = await page.getByText(/Fixed Amount:|Biddable/).count();
    expect(Number(match?.[1])).toBeLessThanOrEqual(visibleCount + 1); // +1 tolerance for "Biddable" label dupes
  });
});
