import { expect, Locator, Page } from '@playwright/test';
import { BasePage } from '../../shared/BasePage';
import { S } from '../../shared/config/selectors';
import { ONBOARDING_PEOPLE } from '../../shared/config/constants';
import { addDays } from '../../shared/utils/dates';
import { pdfFile } from '../../shared/utils/pdf';

type Person = 'ubo' | 'director' | 'key';
const T = S.tabs.ob;

/**
 * Onboarding module (Onboarding_Module_Test_Cases v1.1), calibrated to the live site on 01-Dec-2026.
 * Tabs: Corporate, KYC, UBOs, Directors, Key Management, Committee Members, Documents, Review (Submit).
 * Every step skips work already done, so a run can be repeated on the same institution.
 */
export class OnboardingPage extends BasePage {
  constructor(page: Page, private stamp: string) {
    super(page);
  }

  private main() {
    return this.page.locator('main');
  }

  /** Opens the client in EDIT mode (row button "Edit Client"; "View Client" is read-only). */
  async open(institution: string) {
    await this.nav(S.nav.onboarding);
    await this.search(institution);
    const row = this.row(institution);
    await expect(row, `"${institution}" not found in the Onboarding list`).toBeVisible({ timeout: 30_000 });
    await this.clickAction(row, /^\s*edit client\s*$/i, 'Edit Client');
  }

  /** TC-O-005: Corporate Information -> Save & Continue. */
  async fillCorporateInfo() {
    await this.openTab(T.corporate);
    await this.autoFill(this.main(), [
      [/incorporation \/ reg|reg(istration)? no/i, this.digits(7)],
      [/date of incorporation/i, addDays(-365 * 8)],
      [/license number/i, `LIC${this.digits(6)}`],
      [/license issue date/i, addDays(-365 * 3)],
      [/contact person/i, 'Ali Khan'],
      [/designation/i, 'Chief Financial Officer'],
    ], this.stamp);
    await this.saveStep(/save & continue/i, 'Onboarding: Corporate Information saved');
  }

  /** TC-O-044: KYC / Risk & FATCA questionnaire -> Save & Continue ("No" to every Yes/No question). */
  async fillKyc() {
    await this.openTab(T.kyc);
    await this.autoFill(this.main(), [
      [/total count of directors/i, String(ONBOARDING_PEOPLE.directors)],
      [/total count of key management/i, String(ONBOARDING_PEOPLE.keyManagement)],
      [/bank name/i, 'Meezan Bank'],
      [/modes of transactions/i, '10'], // site field: maxlength 2
      [/purpose/i, 'Term finance for onward lending to micro enterprises'],
    ], this.stamp);
    await this.saveStep(/save & continue/i, 'Onboarding: KYC saved');
  }

  /** TC-O-057/058 (+ UBOs): add people through the "+ Add …" popup unless the list already has rows. */
  async addPeople(kind: Person, count: number) {
    const tab = { ubo: T.ubos, director: T.directors, key: T.keyManagement }[kind];
    const button = { ubo: /add ubo/i, director: /add directors?/i, key: /add key management/i }[kind];
    await this.openTab(tab);
    const existing = await this.dataRows();
    if (existing >= count) return console.log(`  - ${kind}: ${existing} already added, skipping`);
    for (let i = existing; i < count; i++) {
      await this.click(button);
      const dialog = await this.popup('#flNm');
      const n = { ubo: 10, director: 20, key: 30 }[kind] + i;
      await this.chooseIn(dialog.locator('#dsgntn'), undefined, n % 3).catch(() => {}); // designations must differ (TC-O-061)
      // Site rule (Dec-2026): onboarding needs a ChairPerson (Corporate Person Type): the director; UBO / key management = Member.
      await this.chooseIn(dialog.locator('#crprtPrsnTyp'), kind === 'director' ? /chair\s*person/i : /member/i).catch(() => {});
      await this.autoFill(dialog, [
        [/full name/i, `Auto ${kind.toUpperCase()} ${String.fromCharCode(65 + i)}`],
        [/father|husband/i, 'Muhammad Akram'],
        [/cnic issue/i, addDays(-365 * 2)],
        [/cnic expiry/i, addDays(365 * 8)],
        [/passport issue/i, addDays(-365)],
        [/passport expiry/i, addDays(365 * 4)],
        [/birth/i, new Date(1980, 0, 15)],
        [/head of department/i, 'Head of Finance'],
        [/current profession/i, 'Senior management in microfinance'],
        [/experience/i, '15'],
        [/shareholding/i, String(Math.floor(100 / (count + 1)))],
        [/residential address/i, 'House 5, Street 10, DHA Lahore'],
      ], `${this.stamp}${n}`);
      await dialog.locator('input[type=file]').first().setInputFiles(pdfFile(`cnic_${kind}_${i + 1}`));
      await this.saveStep(/^\s*save\s*$/i, `Onboarding: ${kind} ${i + 1} saved`, dialog);
    }
  }

  /** TC-O-095: "+ Add Committee" -> Committee Name -> Save (skipped if a committee exists). */
  async addCommittee() {
    await this.openTab(T.committees);
    if ((await this.dataRows()) > 0) {
      console.log('  - committee already added');
    } else {
      await this.click(/^\s*\+?\s*add committee\s*$/i);
      const dialog = await this.popup('#cmtNm');
      await dialog.locator('#cmtNm').fill('Audit and Risk Committee');
      await this.saveStep(/^\s*save\s*$/i, 'Onboarding: committee saved', dialog);
    }
    // Submit requires at least one active member per committee: row action "Select Members" -> tick people -> Save.
    const row = this.main().getByRole('row').filter({ hasText: /committee/i }).filter({ hasNot: this.page.getByRole('columnheader') }).first();
    await this.clickAction(row, /select members/i, 'Select Members');
    // Popup "Select Members": multi-select dropdown "Select Member(s)" -> pick the first person -> "Save Member".
    await this.page.getByText(/select member\(s\)/i).first().click();
    // The list items are plain elements with the people's names (added above as "Auto DIRECTOR A", ...).
    const option = this.page.getByRole('option').or(this.page.getByText(/^\s*Auto DIRECTOR A\s*$/)).first();
    const picked = await this.appears(option, 5_000);
    if (picked) {
      console.log(`  - committee member: ${(await option.innerText()).trim()}`);
      await option.click();
    } else {
      console.log('  - committee member list already chosen or empty');
    }
    await this.page.keyboard.press('Escape').catch(() => {}); // close the dropdown, keep the popup
    const saveMember = this.page.getByRole('button', { name: /^\s*save member\s*$/i }).first();
    if (!picked && !(await saveMember.isEnabled().catch(() => false))) {
      // Members were saved in an earlier run: nothing new to save.
      console.log('  - committee member already saved');
      await this.clickIfVisible(/^\s*cancel\s*$/i).catch(() => false);
      await this.page.keyboard.press('Escape').catch(() => {});
      return;
    }
    await this.saveStep(/^\s*save member\s*$/i, 'Onboarding: committee member saved');
  }

  /** TC-O-103: one upload per Document Type (license, BBFS Sheet, statement of disclosure, PEP, ECIB, ...). */
  async uploadDocuments() {
    await this.openTab(T.documents);
    await this.uploadEachDocumentType('onboarding');
  }

  /** TC-O-108: Review tab -> comment -> Submit (-> confirm popup if any). */
  async submit(comment = 'All KYC documents attached (automation)') {
    await this.openTab(T.review);
    const box = this.page.getByRole('textbox', { name: /share your thoughts|feedback|comment/i }).or(this.page.locator('main textarea')).first();
    if (await box.isVisible().catch(() => false)) await box.fill(comment);
    await this.saveStep(S.buttons.submit, 'Onboarding submitted');
    await this.confirmPopup();
  }

  async completeAndSubmit(institution: string) {
    await this.open(institution);
    await this.fillCorporateInfo();
    await this.fillKyc();
    await this.addPeople('ubo', 1);
    await this.addPeople('director', ONBOARDING_PEOPLE.directors);
    await this.addPeople('key', ONBOARDING_PEOPLE.keyManagement);
    await this.addCommittee();
    await this.uploadDocuments();
    await this.submit();
  }

  /** TC-O-133/134: maker resubmits after a send back / rejection. */
  async correctAndResubmit(institution: string) {
    await this.open(institution);
    // TC-O-133: the maker really corrects data before resubmitting (Registered Address), then checks it stuck.
    await this.openTab(T.corporate);
    const address = this.page.getByRole('textbox', { name: /registered address/i });
    // Site rule (Dec-2026): only letters, digits, spaces and # , - / . are allowed in the address.
    const corrected = `Office ${this.digits(3)}, Main Boulevard, Gulberg, Lahore - corrected`;
    await address.fill(corrected);
    await this.saveStep(/save & continue/i, 'Onboarding: correction saved (Registered Address)');
    await this.openTab(T.corporate);
    await expect(address, 'corrected Registered Address was not saved').toHaveValue(corrected);
    await this.submit('Corrected as per comments (automation)');
  }

  // ---------- helpers ----------
  private digits(n: number) {
    return this.stamp.replace(/\D/g, '').padStart(n, '7').slice(-n);
  }

  /** Number of real data rows in the tab's table (ignores "No matching records" / "No committees"). */
  private async dataRows() {
    await this.waitIdle();
    const rows = this.main().getByRole('row').filter({ hasNot: this.page.getByRole('columnheader') });
    const texts = await rows.allInnerTexts();
    return texts.filter((t) => t.trim() && !/no (matching )?records|no committees|no data/i.test(t)).length;
  }

  /** The innermost element that holds both the popup's first field and its Save button. */
  async popup(firstField: string): Promise<Locator> {
    const field = this.page.locator(firstField).first();
    await expect(field, `popup with ${firstField} did not open`).toBeVisible();
    return this.page
      .locator('div')
      .filter({ has: field })
      .filter({ has: this.page.getByRole('button', { name: /^\s*save\s*$/i }) })
      .last();
  }

  /** Presses a confirm-type button in a popup (never a table row button), if one is shown. */
  private async confirmPopup() {
    const btn = this.page.getByRole('button', { name: /^\s*(yes|confirm|ok|continue|submit)\s*$/i });
    for (let k = (await btn.count()) - 1; k >= 0; k--) {
      const b = btn.nth(k);
      if ((await b.isVisible().catch(() => false)) && !(await b.evaluate((e) => !!e.closest('tr') || !!e.closest('main')))) {
        await b.click();
        await this.waitIdle();
        return;
      }
    }
  }
}
