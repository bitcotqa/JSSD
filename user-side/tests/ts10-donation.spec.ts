import { test, expect } from '@playwright/test';
import { openFirstEvent } from '../utils/navigation';
import { DonationModal } from '../pages/DonationModal';

async function openDonationModal(page: import('@playwright/test').Page) {
  const detail = await openFirstEvent(page);
  await detail.openDonationModal();
  const modal = new DonationModal(page);
  await expect(modal.amountInput).toBeVisible();
  return modal;
}

test.describe('TS_10 - Validation of the Donation Screen', () => {
  test('TC_10_001 - Donation Category dropdown allows selection', async ({ page }) => {
    const modal = await openDonationModal(page);
    await modal.categoryDropdown.click();
    const firstOption = page.getByRole('option').first();
    await expect(firstOption).toBeVisible();
    await firstOption.click();
  });

  test('TC_10_002 - Valid numeric amount is accepted', async ({ page }) => {
    const modal = await openDonationModal(page);
    await modal.fillAmount(50);
    await expect(modal.amountInput).toHaveValue('50');
  });

  test('TC_10_003 - Optional message accepted and Continue proceeds', async ({ page }) => {
    const modal = await openDonationModal(page);
    await modal.selectCategory('General Donation'); // Continue stays disabled without a category too
    await modal.fillAmount(25);
    await modal.messageInput.fill('Automated Playwright test donation.');
    await modal.continueButton.click();
    await expect(page.getByText(/confirm|review your donation/i).first()).toBeVisible({ timeout: 15_000 });
  });

  test('TC_10_004 - Clicking outside the modal does not silently lose it', async ({ page }) => {
    const modal = await openDonationModal(page);
    await page.mouse.click(5, 5); // corner of the viewport, outside the modal
    // Financial modals typically stay open on backdrop click - assert it's
    // still present; if the app intentionally closes it, this documents that.
    await expect(modal.amountInput).toBeVisible();
  });

  test('TC_10_005 - Continue button disabled until a valid amount is entered', async ({ page }) => {
    const modal = await openDonationModal(page);
    await modal.selectCategory('General Donation'); // Continue also requires a category - amount is the variable under test
    await expect(modal.continueButton).toBeDisabled();
    await modal.fillAmount(10);
    await expect(modal.continueButton).toBeEnabled();
  });
});
