import { expect, test } from '@playwright/test';
import { S } from '../src/config/selectors';
import { LeadsPage } from '../src/pages/LeadsPage';
import { OnboardingPage } from '../src/pages/OnboardingPage';
import { addDays } from '../src/utils/dates';
import { signIn } from '../src/utils/session';

/**
 * Field validations from Leads_Module_Test_Cases v1.1 (Add Lead form)
 * and one onboarding date rule. Messages are taken from the expected results.
 */
type Case = { id: string; field: 'institution' | 'contactName' | 'contactNumber' | 'email' | 'none'; value: string; message: RegExp };
const F = S.fields.lead;
const M = S.messages;

const cases: Case[] = [
  { id: 'TC-L-007 empty form', field: 'none', value: '', message: M.required },
  { id: 'TC-L-009 institution required', field: 'institution', value: '', message: M.institutionRequired },
  { id: 'TC-L-010 institution only spaces', field: 'institution', value: '     ', message: M.institutionRequired },
  { id: 'TC-L-011 institution special chars', field: 'institution', value: '@#$%^&*', message: M.invalidInstitution },
  { id: 'TC-L-012 institution only numbers', field: 'institution', value: '123456', message: M.invalidInstitution },
  { id: 'TC-L-016 contact name required', field: 'contactName', value: '', message: M.contactNameRequired },
  { id: 'TC-L-017 contact name numbers', field: 'contactName', value: 'Ali123', message: M.alphabetsOnly },
  { id: 'TC-L-018 contact name special chars', field: 'contactName', value: 'Ali@#', message: M.alphabetsOnly },
  { id: 'TC-L-021 contact number required', field: 'contactNumber', value: '', message: M.contactNumberRequired },
  { id: 'TC-L-022 contact number alphabets', field: 'contactNumber', value: '03ab1234567', message: M.digitsOnly },
  { id: 'TC-L-023 contact number special chars', field: 'contactNumber', value: '0300-123456', message: M.digitsOnly },
  { id: 'TC-L-024 contact number < 11 digits', field: 'contactNumber', value: '0300123456', message: M.elevenDigits },
  { id: 'TC-L-025 contact number > 11 digits', field: 'contactNumber', value: '030012345678', message: M.elevenDigits },
  { id: 'TC-L-026 contact number not 03', field: 'contactNumber', value: '04001234567', message: M.invalidMobile },
  { id: 'TC-L-029 email required', field: 'email', value: '', message: M.emailRequired },
  { id: 'TC-L-030 email without @', field: 'email', value: 'alikhan.example.com', message: M.invalidEmail },
  { id: 'TC-L-031 email without domain', field: 'email', value: 'alikhan@', message: M.invalidEmail },
  { id: 'TC-L-032 email without username', field: 'email', value: '@example.com', message: M.invalidEmail },
  { id: 'TC-L-033 email without extension', field: 'email', value: 'ali@example', message: M.invalidEmail },
  { id: 'TC-L-034 email with two @', field: 'email', value: 'ali@@example.com', message: M.invalidEmail },
  { id: 'TC-L-035 email with spaces', field: 'email', value: 'ali khan@example.com', message: M.invalidEmail },
  { id: 'TC-L-036 email invalid chars', field: 'email', value: 'ali#$%@example.com', message: M.invalidEmail },
];

const valid = { institution: 'Validation Test Institution', contactName: 'Ali Khan', contactNumber: '03001234567', email: 'ali@example.com' };

test.describe('Leads: Add Lead field validations', () => {
  let leads: LeadsPage;

  test.beforeEach(async ({ page }) => {
    await signIn(page, 'RO');
    leads = new LeadsPage(page);
    await leads.openNewLeadForm();
  });

  for (const c of cases) {
    test(c.id, async ({ page }) => {
      if (c.field !== 'none') {
        for (const [k, v] of Object.entries(valid)) {
          await leads.fill(F[k as keyof typeof valid], k === c.field ? c.value : v);
        }
      }
      await page.getByRole('button', { name: S.buttons.save }).first().click().catch(() => {}); // Save may be disabled; both are valid
      await expect(page.getByText(c.message).first(), `expected message ${c.message}`).toBeVisible();
    });
  }
});

test.describe('Onboarding validations', () => {
  test('TC-O-019: Date of Incorporation cannot be in the future', async ({ page }) => {
    const institution = process.env.E2E_INSTITUTION;
    test.skip(!institution, 'set E2E_INSTITUTION to an institution whose onboarding is in Draft');
    await signIn(page, 'RO');
    const ob = new OnboardingPage(page, String(Date.now()));
    await ob.open(institution!);
    await ob.openTab(S.tabs.corporate);
    await ob.fillDate(S.fields.onboarding.incorporationDate, addDays(1));
    await page.getByRole('button', { name: S.buttons.save }).first().click().catch(() => {});
    await expect(page.getByText(S.messages.futureDate).first()).toBeVisible();
  });
});
