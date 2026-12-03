import { expect, Locator } from '@playwright/test';
import { BasePage } from './BasePage';
import { S } from '../config/selectors';
import { FINANCING_TYPE } from '../config/constants';

/**
 * Credit Proposal (Credit_Proposal_Test_Cases v1.1).
 * CP is created automatically after onboarding approval (LST-02), status Initiated,
 * and filled by the maker (FLOW.CP_MAKER = RO, confirmed) in a 23-section Document Builder (DBC-01..17).
 */
export class CreditProposalPage extends BasePage {
  async openCreditList() {
    const sub = this.page.getByRole('link', { name: S.nav.creditList }).or(this.page.getByRole('menuitem', { name: S.nav.creditList })).first();
    if (!(await sub.isVisible().catch(() => false))) await this.nav(S.nav.creditParent);
    await this.nav(S.nav.creditList);
  }

  /** LST-06: Edit opens the Document Builder at Section 1 of 23. */
  async openBuilder(institution: string) {
    await this.openCreditList();
    await this.search(institution);
    const row = this.row(institution);
    await expect(row, `CP for "${institution}" not in Credit List`).toBeVisible({ timeout: 30_000 });
    await this.clickAction(row, 'Edit', 'Edit (Document Builder)');
    await expect(this.page.getByText(/section \d+ of \d+/i).first()).toBeVisible({ timeout: 30_000 });
  }

  private sectionTitle(): Promise<string> {
    return this.page.locator('h1,h2,h3,h4,.section-title,[class*="section-header"]').filter({ hasText: /\S/ }).allInnerTexts()
      .then((t) => t.join(' | '));
  }

  /** Section-specific inputs, based on the S1..S23 test cases. */
  private async fillSection(title: string) {
    const p = this.page;
    const btn = (n: RegExp) => p.getByRole('button', { name: n }).first();
    const has = (l: Locator) => l.isVisible().catch(() => false);

    if (/highlights/i.test(title) && (await has(btn(/add highlight/i)))) {
      await btn(/add highlight/i).click();
      await this.choose(/highlight title/i);
    }
    if (/repayment terms/i.test(title) && (await has(btn(/add repayment term/i)))) {
      const terms = FINANCING_TYPE === 'ISLAMIC' ? [/conventional/i, /islamic/i] : [/conventional/i];
      for (const t of terms) {
        await btn(/add repayment term/i).click();
        const d = await this.scope();
        await this.choose(/repayment term/i, t, d);
        await this.clickIfVisible(/^\s*add\s*$/i, d);
      }
      await this.chooseAllEmpty();
      await this.fillEmptyInputs(p, '10000000');
    }
    if (/^.*financial(?! analysis| performance)/i.test(title) && (await has(btn(/add year/i)))) {
      await this.choose(/year/i, new RegExp(String(new Date().getFullYear() - 1)));
      await btn(/add year/i).click();
      const cats = p.getByRole('checkbox');
      for (let i = 0; i < (await cats.count()); i++) await cats.nth(i).check({ force: true }).catch(() => {});
      await this.fillEmptyInputs(p, '5000000');
    }
    if (/repayment plan/i.test(title) && !/calculate|consolidated|tentative/i.test(title)) {
      await this.clickIfVisible(/refresh/i);
      if (await has(btn(/add disbursement|add/i))) {
        await this.chooseAllEmpty();
        await this.fillIf(/amount/i, '2500000');
        await this.clickIfVisible(/add disbursement|^\s*add\s*$/i);
      }
    }
    if (/summary terms/i.test(title)) await this.clickIfVisible(/add all defaults/i);
    if (/irs summary|financial performance/i.test(title)) await this.clickIfVisible(/\+?\s*paragraph|narrative/i);
    if (/score on irs/i.test(title) && (await has(btn(/add row/i)))) {
      await btn(/add row/i).click();
      await this.chooseAllEmpty();
    }
    if (/attachments/i.test(title)) {
      for (const tab of [S.tabs.cpDocumentTab, S.tabs.cpAttachmentsTab]) {
        if (!(await has(p.getByRole('tab', { name: tab })))) continue;
        await this.openTab(tab);
        if (await has(btn(/upload document/i))) {
          await btn(/upload document/i).click();
          await this.completeUploadDialog('cp_attachment');
        }
      }
      return; // S20-10: Continue -> next section
    }
    if (/calculate repayment plan/i.test(title)) {
      await this.clickIfVisible(/calculate/i);
      return;
    }
    await this.fillEditors(p, 'Automation test narrative for this section.');
    await this.fillEmptyInputs(p, '1000');
  }

  /** Walk all 23 sections with Save and Continue (DBC-07/08). */
  async fillAllSections(max = 23) {
    for (let i = 1; i <= max; i++) {
      const title = await this.sectionTitle();
      console.log(`  CP section ${i}: ${title.slice(0, 60)}`);
      await this.fillSection(title);
      const next = this.page.getByRole('button', { name: S.buttons.saveAndContinue }).or(this.page.getByRole('button', { name: /^\s*continue\s*$/i })).first();
      if (await next.isVisible().catch(() => false) && (await next.isEnabled())) {
        await next.click();
        await this.waitIdle();
      } else {
        await this.clickIfVisible(S.buttons.saveDraft);
        break;
      }
    }
  }

  /** SUB-01: Submit with comment -> first approver. */
  async submit(comment = 'Credit proposal submitted for approval (automation)') {
    await this.click(S.buttons.submit);
    await this.comment(comment);
    await this.confirmIfAsked();
    await this.expectSuccess('Credit proposal submitted');
  }

  async fillAndSubmit(institution: string) {
    await this.openBuilder(institution);
    await this.fillAllSections();
    await this.submit();
  }

  /** SBK-03/04: the maker (RO) opens the sent-back CP, edits, resubmits. */
  async correctAndResubmit(institution: string) {
    await this.openBuilder(institution);
    await this.fillEditors(this.page, 'Updated as per send-back comments (automation).');
    await this.clickIfVisible(S.buttons.saveDraft);
    await this.submit('Resubmitted after corrections (automation)');
  }

  /** REJ-04/05 (optional, E2E_RECREATE=1): RO clicks Recreate CP on the rejected CP. */
  async recreate(institution: string) {
    await this.openCreditList();
    await this.search(institution);
    const row = this.page.getByRole('row').filter({ hasText: institution }).filter({ hasText: S.status.rejected }).first();
    await expect(row, `rejected CP for "${institution}" not found`).toBeVisible({ timeout: 30_000 });
    const btn = this.action(row, S.buttons.recreateCp);
    if (await btn.isVisible().catch(() => false)) await btn.click();
    else { await this.clickAction(row, /view/i, 'View'); await this.click(S.buttons.recreateCp); }
    await this.confirmIfAsked();
    await this.expectSuccess('CP recreated');
  }
}
