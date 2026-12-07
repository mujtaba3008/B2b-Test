import { expect, Locator } from '@playwright/test';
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

  // ---------------- Phase 2 (sulman.tariq, after the CEO approval; no approval chain) ----------------

  /** Picks the option whose text matches (options have spaces around their text, so select by index). */
  private async pick(select: Locator, re: RegExp) {
    const i = await select.evaluate((s: HTMLSelectElement, src: string) => [...s.options].findIndex((o) => new RegExp(src, 'i').test(o.text.trim())), re.source);
    if (i < 0) throw new Error(`no option ${re} in ${await select.evaluate((s: HTMLSelectElement) => [...s.options].map((o) => o.text.trim()).join(' | '))}`);
    await select.selectOption({ index: i });
  }

  /** Disbursement List row of the institution's facility (Islamic / Conventional). */
  async facilityRow(institution: string, type?: 'Islamic' | 'Conventional') {
    await this.page.goto('/disbursement');
    await this.waitIdle();
    await this.page.getByPlaceholder(/search/i).first().fill(institution);
    await this.waitIdle();
    const all = this.page.locator('main tbody tr').filter({ hasText: new RegExp(`\\b${institution}\\b`, 'i') });
    await expect(all.first(), `"${institution}" has no facility in the Disbursement List (CEO approval missing?)`).toBeVisible({ timeout: 30_000 });
    // A given facility type; otherwise the newest facility (not Active yet); otherwise the first one.
    if (type) {
      const typed = all.filter({ hasText: new RegExp(type, 'i') }).first();
      await expect(typed, `"${institution}" has no ${type} facility`).toBeVisible();
      return typed;
    }
    const notActive = all.filter({ hasNotText: /\bactive\b/i }).first();
    return (await notActive.count()) ? notActive : all.first();
  }

  /** Disbursement List -> Edit Facility -> Status Active (Kibor reset Nil, disbursement allowed Yes when empty) -> Save. */
  async activateFacility(institution: string): Promise<'Islamic' | 'Conventional'> {
    const row = await this.facilityRow(institution);
    const text = (await row.innerText()).replace(/\s+/g, ' ');
    const type = /conventional/i.test(text) ? 'Conventional' : 'Islamic';
    if (/\bactive\b/i.test(text)) { console.log(`  - facility already Active (${type})`); return type; }
    await row.getByTitle(/edit facility/i).click();
    await this.waitIdle();
    const sel = (has: string) => this.page.locator('select:visible').filter({ has: this.page.locator('option', { hasText: has }) }).first();
    await this.pick(sel('Restructured'), /^active$/i);
    const allowed = sel('Select Disbursement Allowed');
    if (await allowed.evaluate((s: HTMLSelectElement) => s.selectedIndex === 0)) await this.pick(allowed, /^yes$/i);
    const kibor = sel('Select Kibor Reset Period');
    if (await kibor.evaluate((s: HTMLSelectElement) => s.selectedIndex === 0)) await this.pick(kibor, /^nil$/i);
    const saved = this.page.waitForResponse((r) => /\/api\/facilities/.test(r.url()) && r.request().method() !== 'GET', { timeout: 30_000 });
    await this.page.getByRole('button', { name: /^\s*save\s*$/i }).last().click();
    const res = await saved;
    if (res.status() >= 400 || /"error"/.test(await res.text())) throw new Error(`Activate facility failed: ${(await res.text()).slice(0, 200)}`);
    await expect((await this.facilityRow(institution, type))).toContainText(/\bactive\b/i);
    console.log(`  ✓ facility Active (${type})`);
    return type;
  }

  /** Setup > GL > Client GL Code -> client, facility type, Active, 3 GL codes -> Save (skipped if one exists). */
  async addClientGlCode(institution: string, type: 'Islamic' | 'Conventional') {
    await this.page.goto('/client-gl-code');
    await this.waitIdle();
    await this.page.getByPlaceholder(/search/i).first().fill(institution);
    await this.waitIdle();
    const existing = this.page.locator('main tbody tr').filter({ hasText: new RegExp(`\\b${institution}\\b`, 'i') }).filter({ hasText: new RegExp(type, 'i') });
    if (await existing.count()) { console.log(`  - client GL code already there (${type})`); return false; }
    await this.click(/add client gl code/i);
    const client = this.page.locator('#clientSeq');
    await client.click();
    const list = client.locator('xpath=..');
    await list.getByPlaceholder('Search...').fill(institution);
    await list.locator('li').filter({ hasText: new RegExp(`^\\s*${institution}\\s*$`, 'i') }).first().click();
    const sel = (has: string) => this.page.locator('select:visible').filter({ has: this.page.locator('option', { hasText: has }) }).last();
    await this.pick(sel('Select Facility Type'), new RegExp(`^${type}$`, 'i'));
    await this.pick(sel('Select Status'), /^active$/i);
    const n = String(Date.now()).slice(-4);
    const prefix = type === 'Islamic' ? ['01.06.02', '02.06.01', '08.01.01'] : ['01.06.01', '02.03.03', '07.01.01'];
    await this.page.locator('[formcontrolname=glPrincipal], #glPrincipal').first().fill(`${prefix[0]}.${n}`);
    await this.page.locator('[formcontrolname=glAccruedMarkup], #glAccruedMarkup').first().fill(`${prefix[1]}.${n}`);
    await this.page.locator('[formcontrolname=glProfitLoss], #glProfitLoss').first().fill(`${prefix[2]}.${n}`);
    const saved = this.page.waitForResponse((r) => /\/api\/setup\/save-typs/.test(r.url()), { timeout: 30_000 });
    await this.page.getByRole('button', { name: /^\s*save\s*$/i }).last().click();
    const res = await saved;
    if (res.status() >= 400 || /"error"/.test(await res.text())) throw new Error(`Client GL code not saved: ${(await res.text()).slice(0, 200)}`);
    console.log(`  ✓ client GL code added (${type}: ${prefix.map((p) => `${p}.${n}`).join(' / ')})`);
    return true;
  }

  /**
   * Phase 2: Disbursement List -> "Disbursement" -> Facility Disbursement (Awaiting Payment, dates, amount, quarterly) -> Save.
   * Returns the server's answer. The website shows nothing when it refuses (e.g. "Please add the gl entry in setup").
   */
  async facilityDisbursement(institution: string, type?: 'Islamic' | 'Conventional'): Promise<{ ok: boolean; text: string }> {
    const row = await this.facilityRow(institution, type);
    const amount = ((await row.innerText()).match(/\d{1,3}(,\d{3})+/) || ['10,000,000'])[0].replace(/,/g, '');
    await row.getByTitle(/^disbursement$/i).click();
    await this.waitIdle();
    const sel = (has: string) => this.page.locator('select:visible').filter({ has: this.page.locator('option', { hasText: has }) }).last();
    await this.pick(sel('Awaiting Payment'), /awaiting payment/i);
    await this.pick(sel('Select Frequency'), /quarterly/i);
    // Repayment as in the credit proposal / FOL: Jun 2027 - Mar 2030 (6 months grace, 12 quarterly instalments).
    const dates = this.page.locator('input[type=date]');
    const set = (i: number, v: string) => dates.nth(i).evaluate((e: HTMLInputElement, val: string) => { e.value = val; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, v);
    const n = await dates.count();
    await set(n - 2, process.env.DISB_FIRST_INSTALMENT ?? '2027-06-01');
    await set(n - 1, process.env.DISB_LAST_INSTALMENT ?? '2030-03-01');
    await this.page.getByText(/disbursement amount/i).locator('xpath=following::input[1]').fill(amount);
    const saved = this.page.waitForResponse((r) => /\/api\/disbursement$/.test(r.url().split('?')[0]) && r.request().method() === 'POST', { timeout: 30_000 });
    await this.page.getByRole('button', { name: /^\s*save\s*$/i }).last().click();
    const res = await saved;
    const text = await res.text();
    const ok = res.status() < 400 && !/"error"/.test(text);
    if (!ok) await this.clickIfVisible(/^\s*cancel\s*$/i);
    return { ok, text: text.slice(0, 300) };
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
