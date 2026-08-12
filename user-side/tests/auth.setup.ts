import { test as setup, expect } from '@playwright/test';
import { SignInPage } from '../pages/SignInPage';
import { users } from '../utils/testData';

const authFile = 'playwright/.auth/user.json';

setup('authenticate as standard member', async ({ page }) => {
  const signIn = new SignInPage(page);
  await signIn.goto();
  await signIn.login(users.standard.email, users.standard.password);

  // Post-login landing shows the authenticated header (Logout button + Profile link).
  // The backend has noticeable cold-start latency, so this needs a generous timeout.
  await expect(page.getByRole('button', { name: 'Logout' })).toBeVisible({ timeout: 30_000 });

  await page.context().storageState({ path: authFile });
});
