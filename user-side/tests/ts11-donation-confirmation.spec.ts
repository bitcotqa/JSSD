import { test, expect } from '@playwright/test';
import { openFirstEvent } from '../utils/navigation';
import { DonationModal } from '../pages/DonationModal';

/**
 * Verified live: after "Continue" on the general Donation modal, a
 * "Confirm Donation" dialog shows a single text block -
 * "Category: X Amount: $Y Event Name: Z" - plus the disclaimer paragraph and
 * a "Confirm Donation" button. There is no "Anonymous" field on this general
 * donation flow (that field only appears on per-labh donations/bids - see
 * TS_12/TS_13) - TC_11_003 is skipped here for that reason.
 */
async function proceedToConfirmation(page: import('@playwright/test').Page, amount = 25) {
  const detail = await openFirstEvent(page);
  await detail.openDonationModal();
  const modal = new DonationModal(page);
  await modal.selectCategory('General Donation');
  await modal.fillAmount(amount);
  await modal.continueButton.click();
  await expect(page.getByRole('dialog', { name: 'Confirm Donation' })).toBeVisible({ timeout: 10_000 });
}

test.describe('TS_11 - Validation of the Donation Confirmation Screen', () => {
  test('TC_11_001 - Category and amount are displayed correctly', async ({ page }) => {
    await proceedToConfirmation(page, 25);
    await expect(page.getByText(/Category:\s*General Donation/)).toBeVisible();
    await expect(page.getByText(/Amount:\s*\$25/)).toBeVisible();
  });

  test('TC_11_002 - Event name association is shown', async ({ page }) => {
    await proceedToConfirmation(page);
    await expect(page.getByText(/Event Name:/)).toBeVisible();
  });

  test('TC_11_003 - Anonymous field (not present on the general donation flow)', async () => {
    test.info().annotations.push({
      type: 'deviation',
      description:
        'The general Donation confirmation dialog has no "Anonymous" field - only Category, ' +
        'Amount, and Event Name. Anonymous only appears on per-labh donations/bids (TS_12/TS_13).',
    });
    test.skip();
  });

  test('TC_11_004 - Agreement disclaimer text is shown', async ({ page }) => {
    await proceedToConfirmation(page);
    await expect(page.getByText('By confirming, you agree to make this donation for the sacred ceremony.')).toBeVisible();
  });

  test('TC_11_005 - Confirm Donation processes the transaction', async ({ page }) => {
    await proceedToConfirmation(page, 10);
    await page.getByRole('button', { name: 'Confirm Donation' }).click();
    await expect(page.getByText(/success|receipt|thank you/i).first()).toBeVisible({ timeout: 30_000 });
  });
});
