import { expect, test } from '@playwright/test';
import { S } from '../../shared/config/selectors';
import { addDays } from '../../shared/utils/dates';
import { signIn } from '../../shared/utils/session';
import { OnboardingPage } from './OnboardingPage';

// Run:  npm run onboarding:validation   (needs E2E_INSTITUTION with onboarding in Draft)
test.describe('Onboarding validations', () => {
  test('TC-O-019: Date of Incorporation cannot be in the future', async ({ page }) => {
    const institution = process.env.E2E_INSTITUTION;
    test.skip(!institution, 'set E2E_INSTITUTION to an institution whose onboarding is in Draft');
    await signIn(page, 'RO');
    const ob = new OnboardingPage(page, String(Date.now()));
    await ob.open(institution!);
    await ob.openTab(S.tabs.ob.corporate);
    await ob.fillDate(S.fields.onboarding.incorporationDate, addDays(1));
    await page.getByRole('button', { name: /save/i }).first().click().catch(() => {}); // "Save & Continue"
    await expect(page.getByText(S.messages.futureDate).first()).toBeVisible();
  });
});
