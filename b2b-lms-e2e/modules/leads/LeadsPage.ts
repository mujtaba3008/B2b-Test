import { expect } from '@playwright/test';
import { BasePage } from '../../shared/BasePage';
import { S } from '../../shared/config/selectors';
import { RunState } from '../../shared/utils/state';

/** Leads module (Leads_Module_Test_Cases v1.1), calibrated to the live site on 01-Dec-2026. */
export class LeadsPage extends BasePage {
  async openNewLeadForm() {
    await this.nav(S.nav.leads);
    await this.click(S.buttons.addLead);
  }

  /** TC-L-004: create lead -> status Draft. */
  async create(run: RunState) {
    await this.openNewLeadForm();
    const f = S.fields.lead;
    await this.fill(f.institution, run.institution);
    await this.fill(f.contactName, run.contactName);
    await this.fill(f.contactNumber, run.contactNumber);
    await this.fill(f.email, run.email);
    await this.fillDate(f.date, new Date()); // "Date *" is required on the form
    await this.click(S.buttons.save);
    await this.expectSuccess(`Lead created: ${run.institution}`);
  }

  /** True if a lead with exactly this institution name is already in the Leads list (lets a retry continue it). */
  async exists(institution: string): Promise<boolean> {
    await this.nav(S.nav.leads);
    await this.search(institution);
    const exact = new RegExp(`^\\s*${institution.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`, 'i');
    const row = this.page.getByRole('row').filter({ has: this.page.getByRole('cell', { name: exact }) });
    return this.appears(row, 5_000);
  }

  /** Opens the lead in EDIT mode (row button "Edit Leads"; "View" opens a read-only screen). */
  async openForEdit(institution: string) {
    await this.nav(S.nav.leads);
    await this.search(institution);
    const row = this.row(institution);
    await expect(row, `lead "${institution}" not found in the Leads list`).toBeVisible({ timeout: 30_000 });
    await this.clickAction(row, /^\s*edit leads?\s*$/i, 'Edit Leads');
  }

  /** TC-L-047: Documents tab -> one upload per Document Type (site: CNIC, Leads Note, NBFC License). */
  async uploadDocuments() {
    await this.openTab(S.tabs.leadDocuments);
    await this.uploadEachDocumentType('lead');
  }

  /** TC-L-055: Term Sheet -> "+ Add New Section" -> Section Code + Description -> Save. */
  async saveTermSheet() {
    await this.openTab(S.tabs.termSheet);
    await this.clickIfVisible(/add new section/i);
    // "Section Code" has no linked label: it is the first <select> in the page body (the editor toolbar selects come after it).
    if (!(await this.choose(S.fields.lead.termCode))) {
      await this.chooseIn(this.page.locator('main select').first());
    }
    await this.fillEditors(this.page, 'Facility: Term Finance PKR 20,000,000; Tenure: 36 months; Pricing: KIBOR + 3%; Security: Hypothecation of receivables.');
    await this.click(S.buttons.save);
    await this.expectSuccess('Term sheet saved');
  }

  /** TC-L-058: Submit -> "Pending approval Team Lead". */
  async submit() {
    // The site shows no toast after Submit: it returns to the Leads list. Accept either; report an error toast;
    // if nothing at all happens (slow server), press Submit once more.
    const done = this.page.locator(S.common.toastSuccess).or(this.page.getByText(S.common.successText)).or(this.page.getByRole('button', { name: S.buttons.addLead })).first();
    const err = this.page.locator(S.common.toastError).first();
    for (let attempt = 1; attempt <= 2; attempt++) {
      await this.click(S.buttons.submit);
      await this.confirmIfAsked();
      const result = await Promise.race([
        done.waitFor({ state: 'visible', timeout: 15_000 * attempt }).then(() => 'ok'),
        err.waitFor({ state: 'visible', timeout: 15_000 * attempt }).then(() => 'error'),
      ]).catch(() => 'nothing');
      if (result === 'ok') return console.log('  ✓ Lead submitted');
      if (result === 'error') throw new Error(`Lead submit failed: ${(await err.innerText()).replace(/[×\s]+/g, ' ').trim()}`);
      if (!(await this.page.getByRole('button', { name: S.buttons.submit }).isVisible().catch(() => false))) break;
    }
    throw new Error('Lead submit did not complete (no message, still on the Term Sheet)');
  }

  /** Full maker step: create, documents, term sheet, submit. */
  async createAndSubmit(run: RunState) {
    if (await this.exists(run.institution)) console.log(`  - lead "${run.institution}" already exists: continuing it (no duplicate)`);
    else await this.create(run);
    await this.openForEdit(run.institution);
    await this.uploadDocuments();
    await this.saveTermSheet();
    await this.submit();
  }

  /** TC-L-080/081: RO resubmits a sent-back lead (status "Need More Clarification"); chain restarts at TL. */
  async correctAndResubmit(run: RunState) {
    await this.openForEdit(run.institution);
    // TC-L-080: the RO really corrects data (Contact Name) before resubmitting, then checks it stuck.
    const corrected = `${run.contactName} Corrected`;
    await this.fill(S.fields.lead.contactName, corrected);
    await this.saveStep(/^\s*(save|update)\s*$/i, 'Lead: correction saved (Contact Name)'); // edit mode button: "Update"
    await this.openTab(/^\s*demographic\s*$/i);
    await expect(this.field(S.fields.lead.contactName), 'corrected Contact Name was not saved').toHaveValue(corrected);
    await this.openTab(S.tabs.termSheet);
    // Submit sits on the Term Sheet tab once a section exists; save first if it is not offered yet.
    if (!(await this.appears(this.page.getByRole('button', { name: S.buttons.submit }), 3_000))) await this.click(S.buttons.save);
    await this.submit();
  }
}
