import { expect, Locator } from '@playwright/test';
import { BasePage } from './BasePage';
import { S } from '../config/selectors';
import { addDays } from '../utils/dates';

/**
 * Facility Offer Letter (FOL-Test-Cases, flow confirmed 30-Nov-2026).
 * Status path (TC-FOL-085): Initiated -> Pending RO -> With AM -> Printed ->
 * Pending RO Acceptance -> Financing Doc Pending -> Pending SAC Review ->
 * CP Docs Pending -> Pending Legal Opinion -> Approved.
 */
export class FolPage extends BasePage {
  /** Open the FOL list on a given tab. */
  async openTabList(tab: RegExp) {
    await this.nav(S.nav.fol);
    await this.openTab(tab);
  }

  private async letterRow(institution: string, tab: RegExp): Promise<Locator> {
    await this.openTabList(tab);
    await this.search(institution);
    const row = this.row(institution);
    await expect(row, `"${institution}" not in ${tab}`).toBeVisible({ timeout: 30_000 });
    return row;
  }

  /** Open a client's documents from a review tab (Pending FOL, Client Approval, SA Review, Financing Docs Review). */
  private async openClientDocs(institution: string, tab: RegExp, actionName?: RegExp) {
    const row = await this.letterRow(institution, tab);
    const act = actionName ? this.action(row, actionName) : null;
    // TC-FOL-026: the eye icon is read-only; open the client normally (click its name).
    const nameCell = row.getByText(institution).first();
    if (await nameCell.isVisible().catch(() => false)) await nameCell.click();
    else if (act && (await act.isVisible().catch(() => false))) await act.click();
    else await row.click();
    await this.waitIdle();
  }

  /** Rows inside the open documents page/popup that have a given action. */
  private async rowsWithAction(name: RegExp, filter?: RegExp): Promise<Locator[]> {
    const scope = await this.scope();
    const rows = scope.getByRole('row');
    const out: Locator[] = [];
    for (let i = 0; i < (await rows.count()); i++) {
      const r = rows.nth(i);
      if (filter && !filter.test(await r.innerText().catch(() => ''))) continue;
      if (await this.action(r, name).isVisible().catch(() => false)) out.push(r);
    }
    return out;
  }

  private async openAmDocuments(institution: string, tab: RegExp = S.tabs.allLetters) {
    const row = await this.letterRow(institution, tab);
    await this.clickAction(row, S.buttons.uploadOfferLetterDocs, 'Upload Offer Letter Documents');
  }

  async expectLetterStatus(institution: string, status: RegExp) {
    await this.expectStatus(() => this.openTabList(S.tabs.allLetters), institution, status);
  }

  // ---- 1. AM uploads the draft (TC-FOL-011) ----
  async amUploadDraft(institution: string) {
    await this.openAmDocuments(institution);
    await this.click(S.buttons.uploadDocument);
    await this.completeUploadDialog('facility_offer_letter_draft');
    await this.expectLetterStatus(institution, S.status.folPendingRo);
  }

  // ---- 2. RO draft review (TC-FOL-021 approve / TC-FOL-025 recommendation) ----
  async roApproveDraft(institution: string) {
    await this.openClientDocs(institution, S.tabs.pendingFol, S.buttons.viewDraftDocuments);
    const [doc] = await this.rowsWithAction(S.buttons.approve, /facility offer letter/i);
    if (!doc) throw new Error('No Approve action on the Facility Offer Letter draft');
    await this.action(doc, S.buttons.approve).click();
    await this.confirmIfAsked();
    await this.expectSuccess('RO approved FOL draft');
  }

  async roRecommendDraft(institution: string, comment = 'Please review the spread on Facility 1 (automation)') {
    await this.openClientDocs(institution, S.tabs.pendingFol, S.buttons.viewDraftDocuments);
    const [doc] = await this.rowsWithAction(S.buttons.recommendations, /facility offer letter/i);
    if (!doc) throw new Error('No Recommendations action on the draft');
    await this.action(doc, S.buttons.recommendations).click();
    await this.comment(comment);
    await this.click(S.buttons.save, await this.scope());
    await this.expectSuccess('RO recommendation sent to VCM');
  }

  /** TC-FOL-034: VCM edits term parameters and saves. */
  async vcmApproveRecommendation(institution: string) {
    const row = await this.letterRow(institution, S.tabs.clientRecommendation);
    await this.clickAction(row, S.buttons.editTermParameters, 'Edit Term Parameters');
    await this.click(S.buttons.save, await this.scope());
    await this.expectSuccess('VCM saved term parameters');
  }

  /** TC-FOL-035 */
  async vcmRejectRecommendation(institution: string) {
    const row = await this.letterRow(institution, S.tabs.clientRecommendation);
    await this.clickAction(row, S.buttons.reject, 'Reject');
    await this.comment('Terms stay as approved (automation)');
    await this.click(S.buttons.save, await this.scope());
    await this.expectSuccess('VCM rejected recommendation');
  }

  // ---- 3. AM prints (TC-FOL-036) ----
  async amPrint(institution: string) {
    await this.openAmDocuments(institution);
    const [doc] = await this.rowsWithAction(S.buttons.downloadOfferLetter, /facility offer letter/i);
    if (!doc) throw new Error('No download action on the Facility Offer Letter row');
    const download = this.page.waitForEvent('download', { timeout: 60_000 }).catch(() => null);
    await this.action(doc, S.buttons.downloadOfferLetter).click();
    await download;
    await this.expectSuccess('Offer letter printed');
    await this.expectLetterStatus(institution, S.status.folPrinted);
  }

  // ---- 4. AM uploads printed (CEO-signed) copy (TC-FOL-038) ----
  async amUploadPrinted(institution: string) {
    await this.openAmDocuments(institution);
    await this.click(S.buttons.uploadDocument);
    await this.completeUploadDialog('facility_offer_letter_printed_signed');
    await this.expectLetterStatus(institution, S.status.folPendingAcceptance);
  }

  // ---- 5. RO uploads borrower-accepted copy (TC-FOL-042) ----
  async roUploadAcceptedCopy(institution: string) {
    await this.openClientDocs(institution, S.tabs.clientApproval);
    const [doc] = await this.rowsWithAction(S.buttons.uploadAcceptedCopy);
    if (!doc) throw new Error('No "Upload Accepted Copy" action');
    await this.action(doc, S.buttons.uploadAcceptedCopy).click();
    await this.completeUploadDialog('facility_offer_letter_accepted');
    await this.expectLetterStatus(institution, S.status.folFinancingPending);
  }

  // ---- 6. AM uploads financing documents (TC-FOL-043..047) ----
  async amUploadFinancingDocs(institution: string) {
    await this.openAmDocuments(institution, S.tabs.folDocuments);
    await this.openTab(S.tabs.financingDocuments);
    await this.uploadAllDocumentRows('financing_doc', S.buttons.upload, 8, async (d) => {
      await this.fillDate(S.fields.fol.approvingDate, new Date(), d);
      await this.fillDate(S.fields.fol.softCopyDate, new Date(), d);
    });
  }

  /** Approve or reject every document listed for the client in a review tab. */
  private async reviewAll(institution: string, tab: RegExp, decision: 'approve' | 'reject' | 'recommend', onlyFirst = false) {
    await this.openClientDocs(institution, tab);
    const name = decision === 'approve' ? S.buttons.approve : decision === 'reject' ? S.buttons.reject : S.buttons.recommendations;
    let count = 0;
    for (let i = 0; i < 10; i++) {
      const [doc] = await this.rowsWithAction(name);
      if (!doc) break;
      await this.action(doc, name).click();
      if (decision !== 'approve') await this.comment(decision === 'reject' ? 'Profit sharing ratio missing (automation)' : 'Wrong facility amount on page 2 (automation)');
      const dlg = await this.scope();
      if (!(await this.clickIfVisible(S.buttons.save, dlg))) await this.confirmIfAsked();
      await this.expectSuccess(`${tab.source}: document ${decision}`);
      count++;
      if (onlyFirst) break;
    }
    if (!count) throw new Error(`No documents to ${decision} for "${institution}" in ${tab}`);
    console.log(`  ✓ ${count} document(s) ${decision}d in ${tab.source}`);
  }

  // ---- 7. SAC review (TC-FOL-054 / 055) ----
  sacApproveAll = (i: string) => this.reviewAll(i, S.tabs.saReview, 'approve');
  sacRejectOne = (i: string) => this.reviewAll(i, S.tabs.saReview, 'reject', true);

  // ---- 8. RO financing review (TC-FOL-058 / 059) ----
  roApproveAll = (i: string) => this.reviewAll(i, S.tabs.financingDocsReview, 'approve');
  roRecommendOne = (i: string) => this.reviewAll(i, S.tabs.financingDocsReview, 'recommend', true);

  /** TC-FOL-055 / 060: AM uploads again a rejected / returned document. */
  async amReuploadReturned(institution: string) {
    await this.openAmDocuments(institution, S.tabs.folDocuments);
    await this.openTab(S.tabs.financingDocuments);
    const done = await this.uploadAllDocumentRows('financing_doc_corrected', /re-?upload document|^\s*upload\s*$/i, 3, async (d) => {
      await this.fillDate(S.fields.fol.agreementDate, new Date(), d);
      await this.fillDate(S.fields.fol.softCopyDate, new Date(), d);
    });
    if (!done) throw new Error('No returned/rejected document to re-upload');
  }

  // ---- 9. AM signed copies (TC-FOL-061/062) ----
  async amUploadSignedCopies(institution: string) {
    await this.openAmDocuments(institution, S.tabs.folDocuments);
    await this.openTab(S.tabs.financingDocuments);
    await this.uploadAllDocumentRows('signed_copy', S.buttons.uploadSignedCopy, 8, async (d) => {
      await this.fillDate(S.fields.fol.agreementDate, new Date(), d);
      await this.fillDate(S.fields.fol.softCopyDate, new Date(), d);
      await this.fillDate(S.fields.fol.hardCopyDate, new Date(), d);
      await this.choose(S.fields.fol.chargeType, /pari passu/i, d);
    });
  }

  // ---- 10. AM CP documents (TC-FOL-070..072) ----
  async amUploadCpDocs(institution: string) {
    await this.openAmDocuments(institution, S.tabs.folDocuments);
    await this.openTab(S.tabs.cpDocuments);
    let uploaded = 0;
    for (let i = 0; i < 12; i++) {
      if (!(await this.clickIfVisible(S.buttons.upload))) break;
      const d = await this.scope();
      const typeCtrl = d.getByLabel(S.fields.fol.documentType).or(d.getByRole('combobox', { name: S.fields.fol.documentType })).first();
      await typeCtrl.click();
      const opts = this.page.getByRole('option');
      const required = opts.filter({ hasNotText: S.folOptionalCpDocs });
      if (!(await required.count())) { await this.page.keyboard.press('Escape'); await this.clickIfVisible(S.buttons.cancel, d); break; }
      await required.first().click();
      await this.completeUploadDialog(`cp_doc_${uploaded + 1}`);
      uploaded++;
    }
    console.log(`  ✓ ${uploaded} CP document(s) uploaded`);
    await this.expectLetterStatus(institution, S.status.folPendingLegal);
  }

  // ---- 11. AM legal opinion (TC-FOL-077) ----
  async amLegalOpinion(institution: string) {
    const row = await this.letterRow(institution, S.tabs.legalOpinion);
    await this.clickAction(row, S.buttons.edit, 'Edit');
    const d = await this.scope();
    await this.fillDate(S.fields.fol.effectiveDate, addDays(0), d);
    await this.comment('Legal opinion verified: facility documents are valid and enforceable (automation).');
    await this.setFile('legal_opinion', d);
    await this.click(S.buttons.save, d);
    await this.expectSuccess('Legal opinion submitted');
    await this.expectLetterStatus(institution, S.status.folApproved);
  }
}
