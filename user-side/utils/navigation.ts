import { Page, Locator, expect } from '@playwright/test';
import { HomePage } from '../pages/HomePage';
import { EventDetailPage } from '../pages/EventDetailPage';

/**
 * Waits for a transient "Loading X..." text to disappear after a cold-start
 * fetch. Shared by every page that shows one of these on `goto()`/refetch
 * (BhaktiPage, HomePage, EventDetailPage) - see this project's README lesson
 * on why `isVisible({ timeout })` is unsafe here (it doesn't poll).
 */
export async function waitForLoadingGone(page: Page, loadingText: string | RegExp, timeout = 30_000): Promise<void> {
  await expect(page.getByText(loadingText)).toHaveCount(0, { timeout });
}

/**
 * A fixed-position unselected `button[role="checkbox"]` among `scope`,
 * safe to click twice in a row (select, then deselect) - unlike re-querying
 * "currently unselected" on every action, which lands on a different
 * checkbox once the first one becomes checked. Shared by FoodRsvpPage and
 * VolunteerRsvpPage.
 */
export async function pickUnselectedCheckbox(scope: Locator): Promise<Locator> {
  const count = await scope.count();
  for (let i = 0; i < count; i++) {
    if ((await scope.nth(i).getAttribute('aria-checked')) === 'false') return scope.nth(i);
  }
  throw new Error('No unselected checkbox found.');
}

/**
 * Locates the nearest `button[role="checkbox"]` to a label's text by layout
 * distance, for lists where the checkbox has no aria-label/for tying it to
 * its label. Shared by FoodRsvpPage.attendeeCheckbox and
 * VolunteerRsvpPage.volunteerCheckbox.
 */
export function checkboxNear(page: Page, labelText: string): Locator {
  return page.locator(`button[role="checkbox"]:near(:text("${labelText}"), 40)`).first();
}

/**
 * Clicking the header "Logout" button opens a Cancel/Logout confirmation
 * dialog - this clicks the header button, then the dialog's own "Logout"
 * button (the last one in DOM order) to actually confirm.
 */
export async function logout(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Logout' }).click();
  await page.getByRole('button', { name: 'Logout', exact: true }).last().click();
}

export async function openFirstEvent(page: Page): Promise<EventDetailPage> {
  const home = new HomePage(page);
  await home.goto();
  await home.waitForFeaturedEventsLoaded();
  await home.firstEventDetailsLink.click();
  const detail = new EventDetailPage(page);
  await detail.waitForLabhsLoaded();
  return detail;
}
