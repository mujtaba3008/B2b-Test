import { BasePage } from './BasePage';
import { S } from '../config/selectors';
import { RunState } from '../utils/state';

/** Leads module (Leads_Module_Test_Cases v1.1). */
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
    await this.click(S.buttons.save);
    await this.expectSuccess(`Lead created: ${run.institution}`);
  }

  /** TC-L-047: upload every required document (Issuance Date = today where asked). */
  async uploadDocuments() {
    await this.openTab(S.tabs.leadDocuments);
    await this.uploadAllDocumentRows('lead_doc');
    await this.clickIfVisible(S.buttons.save);
  }

  /** TC-L-055: Term Code + indicative terms. */
  async saveTermSheet() {
    await this.openTab(S.tabs.termSheet);
    await this.choose(S.fields.lead.termCode);
    await this.fillEditors(this.page, 'Facility: Term Finance PKR 20,000,000; Tenure: 36 months; Pricing: KIBOR + 3%; Security: Hypothecation of receivables.');
    await this.click(S.buttons.save);
    await this.expectSuccess('Term sheet saved');
  }

  /** TC-L-058: Submit -> "Pending with Team Lead". */
  async submit() {
    await this.click(S.buttons.submit);
    await this.confirmIfAsked();
    await this.expectSuccess('Lead submitted');
  }

  /** Full maker step: create, documents, term sheet, submit. */
  async createAndSubmit(run: RunState) {
    await this.create(run);
    await this.openRecord(run.institution, S.nav.leads);
    await this.uploadDocuments();
    await this.saveTermSheet();
    await this.submit();
  }

  /** TC-L-080/081: Creator edits a rejected lead and resubmits (chain restarts at TL). */
  async correctAndResubmit(run: RunState) {
    await this.openRecord(run.institution, S.nav.leads);
    await this.clickIfVisible(S.buttons.edit);
    await this.fillIf(S.fields.lead.contactName, `${run.contactName} Corrected`);
    await this.clickIfVisible(S.buttons.save);
    await this.submit();
  }
}
