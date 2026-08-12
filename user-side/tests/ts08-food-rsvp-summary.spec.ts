import { test, expect } from '@playwright/test';
import { openFirstEvent } from '../utils/navigation';
import { FoodRsvpPage } from '../pages/FoodRsvpPage';
import { FoodRsvpSummaryPage } from '../pages/FoodRsvpSummaryPage';

async function openSummary(page: import('@playwright/test').Page, extraAttendees = 0) {
  const detail = await openFirstEvent(page);
  await detail.eventRsvpLink.click();
  const rsvp = new FoodRsvpPage(page);
  await expect(rsvp.heading).toBeVisible({ timeout: 20_000 });

  const before = await rsvp.totalAttendees();
  for (let i = 0; i < extraAttendees; i++) {
    await rsvp.unselectedAttendeeCheckboxes.first().click();
  }
  const totalAttendees = before + extraAttendees;
  await rsvp.continueToSummaryButton.click();

  const summary = new FoodRsvpSummaryPage(page);
  await expect(summary.heading).toBeVisible({ timeout: 15_000 });
  return { summary, totalAttendees };
}

test.describe('TS_08 - Validation of the Food RSVP Summary Screen', () => {
  test('TC_08_001 - Event date range displayed correctly', async ({ page }) => {
    await openSummary(page);
    await expect(page.getByText(/\d{4}-\d{2}-\d{2} - \d{4}-\d{2}-\d{2}/)).toBeVisible();
  });

  test('TC_08_002 - Attendee count accuracy', async ({ page }) => {
    const { summary, totalAttendees } = await openSummary(page, 2);
    await expect(summary.attendeesText).toContainText(String(totalAttendees));
  });

  test('TC_08_003 - Attendee details list all selected users', async ({ page }) => {
    const { summary } = await openSummary(page, 2);
    const rows = summary.attendeeDetailsSection.locator('..').getByText(/self|primary|child|secondary/i);
    await expect(rows.first()).toBeVisible();
  });

  test('TC_08_004 - Make a Donation redirects into the donation flow', async ({ page }) => {
    const { summary } = await openSummary(page);
    await summary.makeDonationButton.click();
    await expect(page.getByRole('combobox', { name: /donation category/i }).or(page.getByPlaceholder('Enter amount')))
      .toBeVisible({ timeout: 15_000 });
  });

  test('TC_08_005 - Back button preserves previous selections', async ({ page }) => {
    const { summary, totalAttendees } = await openSummary(page, 1);
    await summary.backButton.click();
    const rsvp = new FoodRsvpPage(page);
    await expect(rsvp.heading).toBeVisible({ timeout: 15_000 });
    expect(await rsvp.totalAttendees()).toBe(totalAttendees);
  });

  test('TC_08_006 - Confirm Food RSVP submission succeeds', async ({ page }) => {
    const { summary } = await openSummary(page);
    await summary.confirmButton.click();
    await expect(page.getByText(/success|confirmed|rsvp (received|submitted)/i).first())
      .toBeVisible({ timeout: 20_000 });
  });
});
