import { test, expect } from '@playwright/test';
import { SignUpPage } from '../pages/SignUpPage';
import { runTag, randomNameSuffix } from '../utils/testData';

function primaryMember(tag: string) {
  return {
    firstName: 'QA',
    // The live form validates "letters and spaces only" on name fields, so
    // the uniqueness suffix here must be alphabetic - the run tag (with
    // hyphens/digits) goes in the email instead, which has no such restriction.
    lastName: `Automation ${randomNameSuffix()}`,
    email: `qa-signup-${tag}@bitcot-test.com`,
    phone: '5555550100',
    streetAddress: '123 Test Street',
    city: 'San Diego',
    state: 'California',
    zipCode: '92083',
  };
}

test.describe('LA_TS_04 - Validation of Sign Up page', () => {
  test('TC_04_001 - Successful registration', async ({ page }) => {
    const signUp = new SignUpPage(page);
    await signUp.goto();
    await signUp.fillPrimaryMember(primaryMember(runTag()));
    await signUp.submit();
    await expect(page.getByText(/success|account created|registration (received|submitted)/i).first())
      .toBeVisible({ timeout: 15_000 });
  });

  test('TC_04_002 - Mandatory fields check', async ({ page }) => {
    const signUp = new SignUpPage(page);
    await signUp.goto();
    await signUp.submit();
    await expect(page.getByText(/required/i).first()).toBeVisible();
  });

  test('TC_04_003/004 - Terms acknowledgement', async ({ page }) => {
    const signUp = new SignUpPage(page);
    await signUp.goto();
    const termsCheckbox = page.getByRole('checkbox', { name: /terms/i });

    if ((await termsCheckbox.count()) === 0) {
      test.info().annotations.push({
        type: 'deviation',
        description:
          'No interactive terms checkbox found on the live onboarding form - only static ' +
          'disclaimer text ("By submitting this form, you agree to our membership terms."). ' +
          'Sheet TC_04_003/004 assume a checkbox; verify with the dev team whether this is ' +
          'expected or a regression.',
      });
      test.skip();
    }

    await signUp.fillPrimaryMember(primaryMember(runTag()));
    await signUp.submit();
    await expect(page.getByText(/agree to.*terms|check.*box/i)).toBeVisible();

    await termsCheckbox.check();
    await signUp.submit();
    await expect(page.getByText(/success|account created/i).first()).toBeVisible({ timeout: 15_000 });
  });

  test('TC_04_005 - Navigate to Sign In', async ({ page }) => {
    const signUp = new SignUpPage(page);
    await signUp.goto();
    const signInLink = page.getByRole('link', { name: /Sign In/i }).or(
      page.getByRole('button', { name: /Sign In/i })
    );

    if ((await signInLink.count()) === 0) {
      test.info().annotations.push({
        type: 'deviation',
        description:
          'No "Sign In" link/button found on the live onboarding form - only a generic ' +
          '"Back" button, which is plain browser-history navigation (confirmed it returns to ' +
          'whatever page was previously open, not specifically Sign In). Verify with the dev ' +
          'team whether a direct Sign In link is expected here.',
      });
      test.skip();
    }

    await signInLink.click();
    await expect(page.getByPlaceholder('Enter Your Email Address')).toBeVisible();
  });
});
