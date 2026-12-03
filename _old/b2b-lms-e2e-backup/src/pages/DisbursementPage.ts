import { BasePage } from './BasePage';
import { S } from '../config/selectors';
import { DISBURSEMENT_AMOUNT } from '../config/constants';
import { textRx } from '../utils/dates';

/** Disbursement (Loanly Disbursement Module Test Cases). */
export class DisbursementPage extends BasePage {
  async openList() {
    await this.nav(S.nav.disbursement);
  }

  /** TC-DSB-001: RO creates and submits a request -> Pending at TL. */
  async initiate(institution: string) {
    await this.openList();
    const newReq = this.page.getByRole('link', { name: S.buttons.newRequest }).or(this.page.getByRole('button', { name: S.buttons.newRequest })).first();
    await newReq.click();
    await this.waitIdle();
    await this.choose(S.fields.disbursement.customer, textRx(institution));
    await this.fillIf(S.fields.disbursement.amount, DISBURSEMENT_AMOUNT);
    await this.chooseAllEmpty();
    await this.fillEmptyInputs(this.page, DISBURSEMENT_AMOUNT);
    if (await this.page.locator('input[type="file"]').count()) await this.uploadAllDocumentRows('disbursement_doc');
    await this.click(S.buttons.submit);
    await this.confirmIfAsked();
    await this.expectSuccess('Disbursement request submitted');
  }

  /** TC-DSB-027/028: RO edits the returned request and resubmits. */
  async correctAndResubmit(institution: string) {
    await this.openRecord(institution, S.nav.disbursement);
    await this.clickIfVisible(S.buttons.edit);
    if (await this.page.locator('input[type="file"]').count()) await this.setFile('missing_document');
    await this.click(S.buttons.submit);
    await this.comment('Resubmitted with the requested document (automation)');
    await this.confirmIfAsked();
    await this.expectSuccess('Disbursement resubmitted');
  }
}
