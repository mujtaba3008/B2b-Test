import { expect } from '@playwright/test';
import { BasePage } from './BasePage';
import { S } from '../config/selectors';
import { ONBOARDING_PEOPLE } from '../config/constants';
import { addDays } from '../utils/dates';

/** Onboarding module (Onboarding_Module_Test_Cases v1.1). */
export class OnboardingPage extends BasePage {
  constructor(page: import('@playwright/test').Page, private stamp: string) {
    super(page);
  }

  /** TC-O-001: the record exists in Draft after the lead's final approval. */
  async open(institution: string) {
    await this.openRecord(institution, S.nav.onboarding);
  }

  /** TC-O-005 */
  async fillCorporateInfo() {
    await this.openTab(S.tabs.corporate);
    const f = S.fields.onboarding;
    await this.fillIf(f.registrationNo, `1${this.stamp.slice(-14).padStart(14, '0')}`); // 15 digits
    await this.fillDate(f.incorporationDate, addDays(-365 * 8));
    await this.fillIf(f.ntn, `1${this.stamp.slice(-12).padStart(12, '0')}`); // 13 digits
    await this.fillIf(f.registeredAddress, 'Office 12, Main Boulevard, Gulberg, Lahore');
    await this.fillIf(f.mailingAddress, 'Office 12, Main Boulevard, Gulberg, Lahore');
    await this.fillIf(f.licenceNo, `LIC${this.stamp.slice(-6)}`);
    await this.fillDate(f.licenceDate, addDays(-365 * 3));
    await this.chooseAllEmpty(); // Legal Status, Company, Type, NBFC Type, City, Residential Status, Mailing City, Province
    await this.fillEmptyInputs(); // anything else still empty (Designation, etc.)
    await this.click(S.buttons.save);
    await this.expectSuccess('Onboarding: Corporate Information saved');
  }

  /** TC-O-044 */
  async fillRiskAndFatca() {
    await this.openTab(S.tabs.riskFatca);
    const groups = this.page.getByRole('radiogroup');
    for (let i = 0; i < (await groups.count()); i++) {
      const g = groups.nth(i);
      const no = g.getByRole('radio', { name: /^no$/i });
      await ((await no.count()) ? no.first() : g.getByRole('radio').first()).check({ force: true });
    }
    const f = S.fields.onboarding;
    await this.fillIf(f.bankName, 'Meezan Bank');
    await this.fillIf(f.iban, 'PK36MEZN0001230104567890'); // 24 chars
    await this.fillIf(f.noOfDirectors, String(ONBOARDING_PEOPLE.directors));
    await this.fillIf(f.noOfKeyMgmt, String(ONBOARDING_PEOPLE.keyManagement));
    await this.chooseAllEmpty();
    await this.fillEmptyInputs(this.page, '5000000'); // financial amounts
    await this.click(S.buttons.save);
    await this.expectSuccess('Onboarding: Risk & FATCA saved');
  }

  /** TC-O-057 / TC-O-058 */
  async addPerson(kind: 'director' | 'key', index: number, total: number) {
    await this.click(kind === 'director' ? S.buttons.addDirector : S.buttons.addKeyManagement);
    const d = await this.scope();
    const f = S.fields.onboarding;
    const n = kind === 'director' ? index : 50 + index;
    const name = `${kind === 'director' ? 'Director' : 'Manager'} ${String.fromCharCode(65 + index)}`;
    await this.fill(f.fullName, `Auto ${name}`, d);
    await this.fillIf(f.fatherName, 'Muhammad Akram', d);
    await this.fill(f.cnic, `35202${this.stamp.slice(-6)}${String(n).padStart(2, '0')}`, d); // unique 13 digits
    await this.fillDate(/cnic issue date/i, addDays(-365 * 2), d);
    await this.fillDate(/cnic expiry date/i, addDays(365 * 8), d);
    await this.fillIf(f.passport, `AB${this.stamp.slice(-5)}${String(n).padStart(2, '0')}`, d);
    await this.fillDate(/passport issue date/i, addDays(-365), d);
    await this.fillDate(/passport expiry date/i, addDays(365 * 4), d);
    await this.fillDate(f.dob, new Date(1980, 0, 15), d);
    await this.fillIf(f.hod, 'Head of Finance', d);
    await this.fillIf(f.experience, 'Senior management in microfinance', d);
    await this.fillIf(f.years, '15', d);
    if (kind === 'director') await this.fillIf(f.shareholding, String(Math.floor(100 / Math.max(total, 1))), d);
    await this.fillIf(f.residentialAddress, 'House 5, Street 10, DHA Lahore', d);
    // Designation must differ between people (TC-O-061): pick option by index.
    const desig = d.getByLabel(/designation/i).or(d.getByRole('combobox', { name: /designation/i })).first();
    if (await desig.isVisible().catch(() => false)) await this.chooseIn(desig, undefined, n % 10);
    await this.chooseAllEmpty(d); // Nationality, Department, Qualification, Country/State/District/Tehsil/City
    await this.setFile(`cnic_${kind}_${index + 1}`, d);
    await this.click(S.buttons.save, d);
    await this.expectSuccess(`Onboarding: ${name} saved`);
  }

  async addDirectorsAndKeyManagement() {
    await this.openTab(S.tabs.directors);
    const { directors, keyManagement } = ONBOARDING_PEOPLE;
    for (let i = 0; i < directors; i++) await this.addPerson('director', i, directors);
    for (let i = 0; i < keyManagement; i++) await this.addPerson('key', i, keyManagement);
  }

  /** TC-O-095 */
  async addCommittee() {
    await this.openTab(S.tabs.committees);
    await this.click(S.buttons.addCommittee);
    const d = await this.scope();
    await this.fill(S.fields.onboarding.committeeName, 'Audit and Risk Committee', d);
    const boxes = d.getByRole('checkbox');
    if (await boxes.count()) {
      for (let i = 0; i < (await boxes.count()); i++) await boxes.nth(i).check({ force: true }).catch(() => {});
    } else {
      const members = d.getByLabel(/member/i).or(d.getByRole('combobox', { name: /member/i })).first();
      await this.chooseIn(members);
      await this.page.keyboard.press('Escape').catch(() => {});
    }
    await this.click(S.buttons.save, d);
    await this.expectSuccess('Onboarding: committee saved');
  }

  /** TC-O-103 */
  async uploadDocuments() {
    await this.openTab(S.tabs.onboardingDocuments);
    await this.uploadAllDocumentRows('onboarding_doc');
    await this.clickIfVisible(S.buttons.save);
  }

  /** TC-O-108: Submit -> comment -> Confirm -> "Pending Approval". */
  async submit(comment = 'All KYC documents attached (automation)') {
    await this.click(S.buttons.submit);
    await this.comment(comment);
    await this.confirmIfAsked();
    await this.expectSuccess('Onboarding submitted');
  }

  async completeAndSubmit(institution: string) {
    await this.open(institution);
    await this.fillCorporateInfo();
    await this.fillRiskAndFatca();
    await this.addDirectorsAndKeyManagement();
    await this.addCommittee();
    await this.uploadDocuments();
    await this.submit();
  }

  /** TC-O-133/134: Creator corrects a rejected onboarding and resubmits. */
  async correctAndResubmit(institution: string) {
    await this.open(institution);
    await this.openTab(S.tabs.corporate);
    await this.fillIf(S.fields.onboarding.registeredAddress, 'Office 14, Main Boulevard, Gulberg, Lahore (corrected)');
    await this.clickIfVisible(S.buttons.save);
    await this.submit('Corrected as per rejection comments (automation)');
    await expect(this.page.locator('body')).toBeVisible();
  }
}
