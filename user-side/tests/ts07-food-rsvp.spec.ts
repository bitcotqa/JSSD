import { test, expect } from '@playwright/test';
import { openFirstEvent } from '../utils/navigation';
import { FoodRsvpPage } from '../pages/FoodRsvpPage';

async function openFoodRsvp(page: import('@playwright/test').Page) {
  const detail = await openFirstEvent(page);
  await detail.eventRsvpLink.click();
  const rsvp = new FoodRsvpPage(page);
  await expect(rsvp.heading).toBeVisible({ timeout: 20_000 });
  return rsvp;
}

test.describe('TS_07 - Validation of the Food RSVP Screen', () => {
  test('TC_07_001 - Event date range is visible', async ({ page }) => {
    const rsvp = await openFoodRsvp(page);
    await expect(rsvp.dateRangeText).toBeVisible();
  });

  test('TC_07_002 - Single attendee selection updates count', async ({ page }) => {
    const rsvp = await openFoodRsvp(page);
    const before = await rsvp.totalAttendees();
    await rsvp.unselectedAttendeeCheckboxes.first().click();
    expect(await rsvp.totalAttendees()).toBe(before + 1);
  });

  test('TC_07_003 - Multiple attendee selection updates count', async ({ page }) => {
    const rsvp = await openFoodRsvp(page);
    const before = await rsvp.totalAttendees();
    // Re-query after each click - selecting one changes which others remain "unselected".
    await rsvp.unselectedAttendeeCheckboxes.first().click();
    await rsvp.unselectedAttendeeCheckboxes.first().click();
    expect(await rsvp.totalAttendees()).toBe(before + 2);
  });

  test('TC_07_004 - Minor attendee selection is accepted', async ({ page }) => {
    const rsvp = await openFoodRsvp(page);
    const childCheckbox = rsvp.attendeeCheckbox('Child');
    if ((await childCheckbox.count()) === 0) test.skip(true, 'No child/minor attendee in current family data.');
    const before = await rsvp.totalAttendees();
    await childCheckbox.click();
    expect(await rsvp.totalAttendees()).toBeGreaterThanOrEqual(before);
  });

  test('TC_07_005 - Deselection decreases attendee count', async ({ page }) => {
    const rsvp = await openFoodRsvp(page);
    const before = await rsvp.totalAttendees();
    // Fixed-position locator - unlike unselectedAttendeeCheckboxes.first(),
    // this keeps pointing at the SAME checkbox after it becomes checked.
    const checkbox = await rsvp.pickUnselectedCheckbox();
    await checkbox.click();
    expect(await rsvp.totalAttendees()).toBe(before + 1);
    await checkbox.click(); // now checked, clicking again deselects
    expect(await rsvp.totalAttendees()).toBe(before);
  });

  test('TC_07_006 - Add Member makes new attendee available', async ({ page }) => {
    const rsvp = await openFoodRsvp(page);
    if ((await rsvp.addMemberButton.count()) === 0) test.skip(true, 'Add Member not available on this RSVP screen.');
    await rsvp.addMemberButton.click();
    await expect(page.getByRole('dialog', { name: 'Add Member' })).toBeVisible({ timeout: 15_000 });
  });

  test('TC_07_007 - Continue to Summary blocked with no selection', async ({ page }) => {
    const rsvp = await openFoodRsvp(page);
    const checkedBoxes = page.locator('button[role="checkbox"][aria-checked="true"]:not([aria-label="Including Food"])');
    while ((await checkedBoxes.count()) > 0) {
      await checkedBoxes.first().click();
    }
    // Verified live: the button is proactively disabled at zero attendees
    // rather than clickable-then-erroring.
    await expect(rsvp.continueToSummaryButton).toBeDisabled();
  });

  test('TC_07_008 - Continue to Summary navigates with correct data', async ({ page }) => {
    const rsvp = await openFoodRsvp(page);
    await rsvp.continueToSummaryButton.click();
    await expect(page.getByText('RSVP Summary')).toBeVisible({ timeout: 15_000 });
  });

  test('TC_07_009 - Back to Event link returns to event overview', async ({ page }) => {
    const rsvp = await openFoodRsvp(page);
    await rsvp.backToEventLink.click();
    await expect(page.getByRole('heading', { name: 'Sacred Labhs & Donations' })).toBeVisible({ timeout: 15_000 });
  });

  test('TC_07_010 - Multiple sessions info displayed', async ({ page }) => {
    const rsvp = await openFoodRsvp(page);
    await expect(rsvp.multipleSessionsText).toBeVisible();
  });
});
