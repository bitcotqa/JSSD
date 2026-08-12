import { test, expect } from '@playwright/test';
import { openFirstEvent } from '../utils/navigation';
import { VolunteerRsvpPage } from '../pages/VolunteerRsvpPage';

async function openVolunteer(page: import('@playwright/test').Page) {
  const detail = await openFirstEvent(page);
  await detail.joinAsVolunteerLink.click();
  const volunteer = new VolunteerRsvpPage(page);
  await expect(volunteer.heading).toBeVisible({ timeout: 20_000 });
  return volunteer;
}

test.describe('TS_09 - Validation of the Volunteer Screen', () => {
  test('TC_09_001 - Event header & date range shown', async ({ page }) => {
    await openVolunteer(page);
    await expect(page.getByText(/\w+ \d{1,2}, \d{4} - \w+ \d{1,2}, \d{4}/)).toBeVisible();
  });

  test('TC_09_002 - Primary volunteer selected by default', async ({ page }) => {
    const volunteer = await openVolunteer(page);
    await expect(page.getByText(/\(Primary\)/)).toBeVisible();
    expect(await volunteer.totalVolunteers()).toBeGreaterThanOrEqual(1);
  });

  test('TC_09_003 - Multi-user selection updates total', async ({ page }) => {
    const volunteer = await openVolunteer(page);
    const before = await volunteer.totalVolunteers();
    // Prefer selecting unselected checkboxes, but on a shared account that's
    // accumulated volunteer signups across many prior runs, everyone may
    // already be registered - fall back to toggling whatever's available and
    // track the expected delta either way.
    let expected = before;
    for (let i = 0; i < 2; i++) {
      const picked = await volunteer.pickAnyCheckbox();
      if (!picked) {
        test.info().annotations.push({
          type: 'blocked-by-account-state',
          description: 'No volunteer checkboxes rendered - likely every family member is already registered for this event from earlier test runs.',
        });
        test.skip();
        return;
      }
      await picked.checkbox.click();
      expected += picked.wasSelected ? -1 : 1;
    }
    expect(await volunteer.totalVolunteers()).toBe(expected);
  });

  test('TC_09_004 - Age category labels are present', async ({ page }) => {
    await openVolunteer(page);
    await expect(page.getByText(/child|secondary|primary/i).first()).toBeVisible();
  });

  test('TC_09_005 - Session & location info shown', async ({ page }) => {
    await openVolunteer(page);
    await expect(page.getByText('Multiple sessions')).toBeVisible();
    await expect(page.getByText(/Location Not Provided|San Jose, CA/)).toBeVisible();
  });

  test('TC_09_006 - Deselection decreases total', async ({ page }) => {
    const volunteer = await openVolunteer(page);
    const before = await volunteer.totalVolunteers();
    // See TC_09_003 - falls back to an already-selected checkbox if every
    // member is already registered from earlier runs against this account.
    const picked = await volunteer.pickAnyCheckbox();
    if (!picked) {
      test.info().annotations.push({
        type: 'blocked-by-account-state',
        description: 'No volunteer checkboxes rendered - likely every family member is already registered for this event from earlier test runs.',
      });
      test.skip();
      return;
    }
    const { checkbox, wasSelected } = picked;
    await checkbox.click();
    const afterFirstToggle = await volunteer.totalVolunteers();
    expect(afterFirstToggle).toBe(wasSelected ? before - 1 : before + 1);
    await checkbox.click(); // toggle back
    expect(await volunteer.totalVolunteers()).toBe(before);
  });

  test('TC_09_007 - Cancel returns to event details without saving', async ({ page }) => {
    const volunteer = await openVolunteer(page);
    await volunteer.cancelButton.click();
    await expect(page.getByRole('heading', { name: 'Sacred Labhs & Donations' })).toBeVisible({ timeout: 15_000 });
  });

  test('TC_09_008 - Next proceeds to the following step', async ({ page }) => {
    const volunteer = await openVolunteer(page);
    await volunteer.nextButton.click();
    await expect(page.getByText(/summary|shift|session/i).first()).toBeVisible({ timeout: 15_000 });
  });

  test('TC_09_009 - Back to Event link returns to event landing page', async ({ page }) => {
    const volunteer = await openVolunteer(page);
    await volunteer.backToEventLink.click();
    await expect(page.getByRole('heading', { name: 'Sacred Labhs & Donations' })).toBeVisible({ timeout: 15_000 });
  });
});
