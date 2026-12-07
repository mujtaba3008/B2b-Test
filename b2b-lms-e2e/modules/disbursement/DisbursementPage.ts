import { expect } from '@playwright/test';
import { BasePage } from '../../shared/BasePage';

/**
 * Disbursement (live site, 03-Dec-2026):
 *   Disbursement > Proposed Disbursement (one row per tentative disbursement of the approved CP)
 *   -> "Disbursement Note" -> tabs Disbursement Note / Covenants / Latest Financials / Guarantor Share / Attachments
 *   -> "SUBMIT DISBURSEMENT NOTE" -> approval chain.
 */
export class DisbursementPage extends BasePage {
  async openList() {
    await this.page.goto('/proposed-disbursement');
    await this.waitIdle();
  }

  /** First (latest) proposed disbursement row of the institution. */
  async proposedRow(institution: string) {
    await this.openList();
    await this.page.getByPlaceholder(/search/i).first().fill(institution);
    await this.waitIdle();
    const all = this.page.locator('main tbody tr').filter({ hasText: new RegExp(`\\s${institution}\\s`, 'i') });
    // Prefer a request the RO can still work on (Proposed / sent back); otherwise the first one.
    const open = all.filter({ hasText: /\bproposed\b|need more clarification/i }).first();
    const row = (await open.count()) ? open : all.first();
    await expect(row, `no proposed disbursement for ${institution}`).toBeVisible();
    return row;
  }

  private async tab(name: RegExp) {
    await this.page.locator('main').last().getByRole('button', { name }).first().click();
    await this.waitIdle();
  }

  /** RO fills the disbursement note, goes through every tab, uploads attachments and submits. */
  async initiate(institution: string) {
    const row = await this.proposedRow(institution);
    console.log(`  - proposed disbursement: ${(await row.innerText()).replace(/\s+/g, ' ').trim()}`);
    await row.getByTitle(/disbursement note/i).or(row.getByRole('button', { name: /disbursement note/i })).first().click();
    await this.waitIdle();
    const main = this.page.locator('main').last();
    await expect(main.getByText(/agreement date/i).first()).toBeVisible();

    const date = this.page.getByPlaceholder('dd/mm/yyyy').first();
    if (!(await date.inputValue().catch(() => ''))) await this.setDate(date, new Date());
    const amount = this.page.getByPlaceholder('0', { exact: true }).first();
    if ((await amount.isVisible().catch(() => false)) && !(await amount.inputValue())) await amount.fill(process.env.DISB_AMOUNT ?? '1000000');
    const comments = this.page.getByPlaceholder(/rating, repayment behaviour/i);
    if (await comments.isVisible().catch(() => false)) await comments.fill('Repayment behaviour satisfactory, covenants compliant (automation).');
    await this.saveStep(/^\s*save\s*$/i, 'Disbursement note saved');

    for (const t of [/^\s*covenants\s*$/i, /^\s*latest financials\s*$/i, /^\s*guarantor share\s*$/i, /^\s*attachments\s*$/i]) await this.tab(t);
    if (await main.getByText(/no documents uploaded yet/i).isVisible().catch(() => false)) await this.uploadEachDocumentType('disb_doc');

    const submit = /^\s*submit disbursement note\s*$/i;
    await this.click(submit);
    const pop = this.page.locator('div').filter({ has: this.page.getByRole('button', { name: /^\s*(submit|confirm|yes)\s*$/i }) })
      .filter({ has: this.page.locator('textarea, h1, h2, h3, h4, h5') }).last();
    if (await pop.isVisible({ timeout: 3_000 }).catch(() => false)) {
      const ta = pop.locator('textarea').first();
      if (await ta.isVisible().catch(() => false)) await ta.fill('Submitted for approval (automation)');
      await this.saveStep(/^\s*(submit|confirm|yes)\s*$/i, 'Disbursement note submitted', pop);
    } else {
      await this.expectSuccess('Disbursement note submitted');
    }
  }

  /**
   * AVP (CAD) must answer the CAD checklist (17 items) on the note before Approve / Send Back do anything.
   * Tasks -> row -> View -> CAD tab -> fill empty answers (positive option) + remarks -> SAVE.
   */
  async cadChecklist(institution: string) {
    console.log('  - AVP: filling CAD checklist');
    await this.openTasks();
    await this.search(institution);
    const row = this.page.getByRole('row').filter({ hasText: institution }).filter({ hasText: /disbursement/i }).first();
    await row.getByTitle(/^view$/i).click();
    await this.waitIdle();
    await this.page.getByRole('button', { name: /^\s*cad\s*$/i }).click();
    await this.waitIdle();
    const main = this.page.locator('main').last();
    const selects = main.locator('select:visible');
    for (let i = 0; i < (await selects.count()); i++) {
      const s = selects.nth(i);
      if (await s.evaluate((e: HTMLSelectElement) => e.selectedIndex > 0)) continue;
      const opts = (await s.locator('option').allTextContents()).map((o) => o.trim());
      const pick = opts.find((o) => /^(yes|valid|pari passu)$/i.test(o)) ?? opts.find((o) => !/^select/i.test(o));
      if (pick) await s.selectOption({ label: pick });
    }
    const inputs = main.locator('table input:visible');
    for (let i = 0; i < (await inputs.count()); i++) {
      const f = inputs.nth(i);
      if (!(await f.isEditable().catch(() => false)) || (await f.inputValue())) continue;
      const ph = (await f.getAttribute('placeholder')) ?? '';
      await f.fill(/status/i.test(ph) ? 'Yes' : 'Checked (automation)');
    }
    await this.saveStep(/^\s*save\s*$/i, 'CAD checklist saved');
    // Business flow (confirmed 04-Dec-2026): AVP also adds a comment to every covenant (Covenants tab) and saves.
    await this.page.getByRole('button', { name: /^\s*covenants\s*$/i }).click();
    await this.waitIdle();
    const comments = main.getByPlaceholder(/^\s*comment\s*$/i);
    let filled = 0;
    for (let i = 0; i < (await comments.count()); i++) {
      const f = comments.nth(i);
      if ((await f.isEditable().catch(() => false)) && !(await f.inputValue())) { await f.fill('Reviewed by CAD, compliant as reported (automation)'); filled++; }
    }
    // Saving with nothing new gives "No covenant changes to save": only save when a comment was added.
    if (filled) await this.saveStep(/^\s*save\s*$/i, `Covenant comments saved (${filled})`);
    else console.log('  - covenant comments already saved');
    // Business flow (confirmed 03-Dec-2026): after saving the CAD, AVP goes "‹ Back" to Tasks and approves the same request.
    await this.clickIfVisible(/back/i);
    await this.waitIdle();
  }

  /** The institution has several proposed disbursements: one of them must show the status. */
  async expectAnyStatus(institution: string, status: RegExp) {
    await this.openList();
    await this.page.getByPlaceholder(/search/i).first().fill(institution);
    await this.waitIdle();
    const row = this.page.locator('main tbody tr').filter({ hasText: new RegExp(`\\s${institution}\\s`, 'i') }).filter({ hasText: status }).first();
    await expect(row, `no disbursement of "${institution}" with status ${status}`).toBeVisible({ timeout: 30_000 });
    console.log(`  ✓ ${(await row.innerText()).replace(/\s+/g, ' ').trim()}`);
  }

  /** After a send back: RO re-opens the note, updates the comments and submits again. */
  async correctAndResubmit(institution: string) {
    await this.initiate(institution);
  }
}
