import { expect, Locator } from '@playwright/test';
import { BasePage } from '../../shared/BasePage';
import { S } from '../../shared/config/selectors';
import { FINANCING_TYPE } from '../../shared/config/constants';
import { addDays } from '../../shared/utils/dates';

/**
 * Credit Proposal (Credit_Proposal_Test_Cases v1.1).
 * CP is created automatically after onboarding approval (LST-02), status Initiated,
 * and filled by the maker (FLOW.CP_MAKER = RO, confirmed) in a 23-section Document Builder (DBC-01..17).
 */
export class CreditProposalPage extends BasePage {
  async openCreditList() {
    const sub = this.page.getByRole('link', { name: S.nav.creditList }).or(this.page.getByRole('menuitem', { name: S.nav.creditList })).first();
    // The "Credit" parent in the sidebar is plain text (not a link/button): click it to expand.
    if (!(await sub.isVisible().catch(() => false))) await this.page.getByText(S.nav.creditParent).first().click();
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

    // Highlights: the site requires every highlight title (License, Year of Inception, CEO, ...): add until none is left.
    // Each "+ Add Highlight" adds a card with its own "Select Title" <select> and a content editor.
    if (/highlights/i.test(title) && (await has(btn(/add highlight/i)))) {
      const titleSel = () => p.locator('main').last().locator('select').filter({ has: p.locator('option', { hasText: /^\s*select title\s*$/i }) });
      for (let k = 0; k < 30; k++) {
        const used = await titleSel().evaluateAll((es) => es.map((e) => (e as HTMLSelectElement).selectedOptions[0]?.text.trim() ?? ''));
        const all = (await titleSel().count()) ? (await titleSel().first().locator('option').allTextContents()).map((o) => o.trim()) : [];
        const left = all.filter((o) => o && !/^select title$/i.test(o) && !used.includes(o));
        if (all.length && !left.length) break; // every title added
        const empty = used.findIndex((u) => !u || /^select title$/i.test(u));
        if (empty < 0) {
          // The site disables "+ Add Highlight" when no more highlights are allowed: stop adding.
          if (!(await btn(/add highlight/i).isEnabled().catch(() => false))) break;
          await btn(/add highlight/i).click();
          await this.waitIdle();
          continue; // re-read the cards, then fill the new one
        }
        const pick = left[0] ?? (await titleSel().nth(empty).locator('option').allTextContents()).map((o) => o.trim()).find((o) => !/^select title$/i.test(o));
        if (!pick) break;
        await titleSel().nth(empty).selectOption({ label: pick });
      }
      await this.fillEditors(p.locator('main').last(), 'Automation highlight content.');
    }
    if (/repayment terms/i.test(title) && (await has(btn(/add repayment term/i)))) {
      const terms = FINANCING_TYPE === 'ISLAMIC' ? [/conventional/i, /islamic/i] : [/conventional/i];
      const main = await p.locator('main').last().innerText().catch(() => '');
      for (const t of terms) {
        if (t.test(main) && !/no repayment terms added/i.test(main)) continue; // already added (retry)
        await btn(/add repayment term/i).click();
        // Popup "Add Repayment Term": its own <select> (a tab button shares the name), then "Add Term".
        const select = p.locator('select').filter({ has: p.locator('option', { hasText: /select repayment term/i }) }).first();
        await this.chooseIn(select, t).catch(() => this.chooseIn(select));
        // The popup (<app-popup>) then shows the term details (disbursement, KIBOR, guarantor, renewable, prime): fill them all.
        // Innermost visible box holding the popup heading and its "Add Term" button (<app-popup> itself has no size).
        const dlg = p.locator('div')
          .filter({ has: p.getByRole('heading', { name: /add repayment term/i }) })
          .filter({ has: p.getByRole('button', { name: /^\s*add term\s*$/i }) })
          .last();
        // The detail fields render a moment after the term is chosen.
        await expect(dlg.getByText(/disbursement amount/i).first()).toBeVisible({ timeout: 10_000 });
        await this.autoFill(dlg, [
          [/start date/i, new Date()], [/end date/i, addDays(365)], [/spread|rate|%|markup/i, '3'],
          [/amount|limit/i, '10000000'], [/tenor|tenure|months|period|installment/i, '36'],
        ]);
        await this.saveStep(/^\s*add term\s*$/i, 'repayment term added', dlg);
      }
      // Section limits from the site: fee < 1, grace 0-999, installments 1-999, exposure a number.
      // Site rule (Dec-2026): repayment starts in the disbursement month (this month) + grace (6) months,
      // and ends after 12 quarterly instalments (start + 33 months).
      const now = new Date();
      const rpStart = new Date(now.getFullYear(), now.getMonth() + 6, 1);
      const rpEnd = new Date(now.getFullYear(), now.getMonth() + 6 + 33, 1);
      await this.autoFill(p.locator('main').last(), [
        [/repayment start|first repayment|start date/i, rpStart],
        [/repayment end|end date|maturity/i, rpEnd],
        [/ensurance|insurance|fee/i, '0.5'], [/grace/i, '6'], [/installment/i, '12'],
        [/exposure|amount|limit/i, '10000000'], [/rate|spread|%|markup/i, '3'], [/tenor|tenure|months/i, '36'],
      ]);
      // Site rules: Submit needs exposure >= running exposure of ALL terms; section save needs exposure <= total disbursement.
      // So "Proposed Exposure" = sum of all terms' Disbursement Amount.
      const area = p.locator('main').last();
      const amounts = await area.locator('input[formcontrolname=disbursementAmount]').evaluateAll((es) =>
        es.reduce((s, e) => s + Number((e as HTMLInputElement).value.replace(/[^\d.]/g, '') || 0), 0));
      const limit = area.locator('input[formcontrolname=proposedExposure]'); // label "Proposed Exposure *"
      for (let i = 0; i < (await limit.count()); i++) await limit.nth(i).fill(String(amounts));
      console.log(`  - Proposed Exposure = total disbursement ${amounts}`);
    }
    if (/^.*financial(?! analysis| performance)/i.test(title)) {
      // Financial Information: Reporting Currency, Financial Year End (date), Consolidated (Yes/No), then the year grid.
      await this.autoFill(p.locator('main').last(), [[/year end/i, new Date(new Date().getFullYear() - 1, 5, 30)]]);
      if (await has(btn(/add year/i))) {
        await btn(/add year/i).click();
        await this.waitIdle();
        const cats = p.getByRole('checkbox');
        for (let i = 0; i < (await cats.count()); i++) await cats.nth(i).check({ force: true }).catch(() => {});
        await this.autoFill(p.locator('main').last(), [[/.*/, '5000000']]);
      }
      return;
    }
    if (/repayment plan/i.test(title) && !/calculate|consolidated|tentative/i.test(title)) {
      await this.clickIfVisible(/refresh/i);
      // "+ Add Disbursement" -> popup: Repayment Term -> "Add Term"; once per term not yet listed.
      const terms = FINANCING_TYPE === 'ISLAMIC' ? [/conventional/i, /islamic/i] : [/conventional/i];
      for (const t of terms) {
        if (!(await has(btn(/add disbursement/i)))) break;
        const listed = await p.locator('main').last().locator('table').allInnerTexts().catch(() => [] as string[]);
        if (listed.some((x) => t.test(x))) continue;
        await btn(/add disbursement/i).click();
        const select = p.locator('select').filter({ has: p.locator('option', { hasText: /conventional|islamic/i }) }).last();
        await this.chooseIn(select, t).catch(() => this.chooseIn(select));
        await this.click(/^\s*add term\s*$/i);
      }
      // Each added disbursement row: year/month + amount (= the term's disbursement amount).
      await this.autoFill(p.locator('main').last(), [[/amount|pkr/i, '10000000']]);
      // Amount cells start at "0" (not empty), so autoFill skips them: set them directly.
      const cells = p.locator('main').last().locator('table input[type=number], table input[type=text], table input:not([type])');
      for (let i = 0; i < (await cells.count()); i++) {
        const c = cells.nth(i);
        if (!(await c.isEditable().catch(() => false)) || (await c.getAttribute('readonly')) !== null) continue;
        if (/^(0|0\.0+)?$/.test((await c.inputValue()).trim())) await c.fill('10000000');
      }
      return;
    }
    if (/summary terms/i.test(title)) {
      await this.clickIfVisible(/add all defaults/i);
      // "Covenants" is required but not among the defaults: pick it in the parameter list -> "Add Selected".
      const select = p.locator('select').filter({ has: p.locator('option', { hasText: /select summary terms parameter/i }) }).first();
      const added = await p.locator('main').last().getByText(/^\s*covenants\s*$/i).and(p.locator(':not(option)')).count();
      if (!added && (await select.locator('option', { hasText: /covenants/i }).count())) {
        await this.chooseIn(select, /covenants/i);
        await this.click(/add selected/i);
        // Popup "Covenants Questions": tick the first three covenants -> Save.
        const pop = p.locator('div')
          .filter({ has: p.getByRole('heading', { name: /covenants questions/i }) })
          .filter({ has: p.getByRole('button', { name: /^\s*save\s*$/i }) })
          .last();
        await expect(pop, 'Covenants Questions popup did not open').toBeVisible({ timeout: 10_000 });
        const boxes = pop.locator('input[type=checkbox]');
        for (let i = 0; i < Math.min(3, await boxes.count()); i++) await boxes.nth(i).check({ force: true });
        await this.saveStep(/^\s*save\s*$/i, 'covenants added', pop);
      }
    }
    const main = p.locator('main').last();
    const fillPh = async (ph: RegExp, value: string) => {
      const f = main.getByPlaceholder(ph);
      for (let i = 0; i < (await f.count()); i++) if (!(await f.nth(i).inputValue())) await f.nth(i).fill(value);
    };
    // Section 10 "Score on Institutional Rating System Summary": builder starts empty ("No IRS content added").
    // Adds Heading + Paragraph + Table (one main header, two rows).
    if (/rating system summary/i.test(title) && (await has(main.getByText(/no irs content added/i)))) {
      await btn(/^\s*\+\s*heading\s*$/i).click();
      await btn(/^\s*\+\s*paragraph\s*$/i).click();
      await btn(/^\s*\+\s*table\s*$/i).click();
      await btn(/^\s*\+\s*main header\s*$/i).click();
      await btn(/^\s*\+\s*row\s*$/i).click();
      await btn(/^\s*\+\s*row\s*$/i).click();
      await fillPh(/rating on institutional rating system/i, 'Rating on Institutional Rating System (IRS)');
      await fillPh(/optional title/i, 'IRS Summary');
      await fillPh(/optional table title/i, 'IRS Score Summary');
      await fillPh(/optional note/i, 'Source: PMIC IRS model (automation)');
      await fillPh(/^main header$/i, 'IRS Rating');
      const cells = main.getByPlaceholder(/^enter value$/i);
      const vals = ['A (Current)', 'A- (Previous)'];
      for (let i = 0; i < (await cells.count()); i++) await cells.nth(i).fill(vals[i % 2]);
      await this.fillEditors(main, 'The institution is rated A on the Institutional Rating System, improved from A- last year (automation).');
    }
    // Section 15 "Score on Institutional Rating System": Credit Rating Scorecard needs category rows + final score.
    if (/credit rating scorecard/i.test(title)) {
      const rows = [['Governance', '30', '3.5', 'A', '3.2', 'A-'], ['Financial Performance', '40', '3.8', 'A', '3.6', 'A'], ['Operations', '30', '3.4', 'A-', '3.1', 'B+']];
      const existing = await main.getByPlaceholder(/^category$/i).count();
      for (let r = existing; r < rows.length; r++) await btn(/add row/i).click();
      const cat = main.getByPlaceholder(/^category$/i);
      for (let r = 0; r < Math.min(rows.length, await cat.count()); r++) {
        const tr = cat.nth(r).locator('xpath=ancestor::tr[1]');
        const ins = tr.locator('input'); // no type attribute on these inputs
        for (let c = 0; c < Math.min(6, await ins.count()); c++) {
          const cur = await ins.nth(c).inputValue();
          if (!cur || /automation test data/i.test(cur)) await ins.nth(c).fill(rows[r][c]); // generic filler is not a valid score
        }
      }
      // Final Score row (placeholders "Current Score" etc.): numbers/ratings, not free text.
      for (const [ph, v] of [[/^current score$/i, '3.6'], [/^current rating$/i, 'A'], [/^previous score$/i, '3.3'], [/^previous rating$/i, 'A-']] as const) {
        const f = main.getByPlaceholder(ph);
        for (let i = 0; i < (await f.count()); i++) {
          const cur = await f.nth(i).inputValue();
          if (!cur || /automation test data/i.test(cur)) await f.nth(i).fill(v);
        }
      }
    }
    if (/financial performance/i.test(title)) await this.clickIfVisible(/\+?\s*paragraph|narrative/i);
    if (/attachments/i.test(title)) {
      // Two sub-tabs (buttons, not role=tab): "Document" and "Attachments"; each has its own upload list.
      for (const [tab, prefix] of [[S.tabs.cpDocumentTab, 'cp_document'], [S.tabs.cpAttachmentsTab, 'cp_attachment']] as const) {
        const sub = p.locator('main').last().getByRole('button', { name: tab }).or(p.getByRole('tab', { name: tab })).first();
        if (!(await has(sub))) { console.log(`  ! CP sub-tab ${tab} not found`); continue; }
        await sub.click();
        await this.waitIdle();
        if (await has(btn(/^\s*upload (document|attachment)s?\s*$/i))) await this.uploadEachDocumentType(prefix);
        else console.log(`  ! no upload button under ${tab}`);
      }
      return; // S20-10: Continue -> next section
    }
    if (/calculate repayment plan/i.test(title)) {
      await this.clickIfVisible(/calculate/i);
      return;
    }
    // Key Risks: at least one risk is required ("No Risks Added").
    if (/no risks added/i.test(title)) {
      await this.clickIfVisible(/add (new )?risk/i);
      const pop = p.locator('div').filter({ has: p.getByRole('heading', { name: /risk/i }) }).filter({ has: p.getByRole('button', { name: /^\s*(save|add|add risk)\s*$/i }) }).last();
      if (await pop.isVisible().catch(() => false) && (await pop.locator('input, select, textarea, [contenteditable=true]').count())) {
        await this.autoFill(pop);
        await this.fillEditors(pop, 'Risk: concentration in microfinance. Response: diversified portfolio and covenants.');
        await this.saveStep(/^\s*(save|add|add risk)\s*$/i, 'risk added', pop);
      }
    }
    // Narrative sections start empty: "Add Paragraph" creates the editor.
    if (!(await p.locator(S.common.editor).first().isVisible().catch(() => false))) await this.clickIfVisible(/add paragraph/i);
    await this.fillEditors(p, 'Automation test narrative for this section.');
    // Grid sections (Extra Terms, ...): a row's inputs unlock when its checkbox is ticked; at least one row is required.
    const boxes = p.locator('main').last().locator('input[type=checkbox]');
    if ((await boxes.count()) && !(await p.locator('main').last().locator('input[type=checkbox]:checked').count())) {
      const first = boxes.first();
      const id = await first.getAttribute('id');
      const label = id ? p.locator(`label[for="${id}"]`) : first.locator('xpath=ancestor::label[1]');
      if (await label.count()) await label.first().click();
      else await first.check({ force: true });
      await this.waitIdle();
    }
    await this.autoFill(p.locator('main').last(), [[/amount|limit|pkr/i, '10000000'], [/rate|%|percent/i, '12'], [/tenor|tenure|months/i, '36'], [/enter value/i, '1000']]);
    // Summary Terms: covenant answers must be saved with their own button first.
    if (await p.getByRole('button', { name: /^\s*save covenants\s*$/i }).isVisible().catch(() => false))
      await this.saveStep(/^\s*save covenants\s*$/i, 'covenants saved');
  }

  /** Walk all 23 sections with Save and Continue (DBC-07/08). */
  private async sectionNo(): Promise<number> {
    const t = await this.page.getByText(/section \d+ of \d+/i).first().innerText().catch(() => '');
    return Number(t.match(/section (\d+)/i)?.[1] ?? 0);
  }

  /** Walk the sections by their "Section N of 23" number (DBC-07/08); stops with the site's message if one is stuck. */
  async fillAllSections() {
    let stuck = 0;
    let lastError = '';
    for (let guard = 0; guard < 40; guard++) {
      const no = await this.sectionNo();
      const title = await this.sectionTitle();
      console.log(`  CP section ${no}: ${title.replace(/^Credit Proposal \| /, '').slice(0, 60)}`);
      // Fast path: a section already marked "Saved" is skipped with the "Next Section" arrow.
      // E2E_CP_REFILL=1 re-fills every section; E2E_CP_REFILL=<text> re-fills only sections whose title contains it.
      const refill = process.env.E2E_CP_REFILL ?? '';
      const force = refill === '1' || (!!refill && title.toLowerCase().includes(refill.toLowerCase()));
      const nextArrow = this.page.getByRole('button', { name: /next section/i }).first();
      const saved = await this.page.getByText(/^\s*âœ“?\s*saved\s*$/i).first().isVisible().catch(() => false);
      if (saved && !force && no < 23 && (await nextArrow.isEnabled().catch(() => false))) {
        await nextArrow.click();
        await this.waitIdle();
        if ((await this.sectionNo()) !== no) continue;
      }
      await this.fillSection(title);
      const next = this.page.getByRole('button', { name: S.buttons.saveAndContinue }).or(this.page.getByRole('button', { name: /^\s*continue\s*$/i })).first();
      if (!(await next.isVisible().catch(() => false)) || !(await next.isEnabled())) {
        await this.clickIfVisible(S.buttons.saveDraft);
        break; // last section: Submit comes next
      }
      await next.click();
      await this.waitIdle();
      const err = this.page.locator(`${S.common.toastError}, .toast-warning, .ngx-toastr.toast-warning`).first(); // orange warnings too
      if (await this.appears(err, 1_500)) {
        lastError = (await err.innerText()).replace(/[Ã—\s]+/g, ' ').trim();
        // Also list the red inline messages, so one run shows every missing field of the section.
        const red = await this.page.evaluate(() => [...new Set(Array.from(document.querySelectorAll('main *'))
          .filter((e) => e.children.length === 0 && /text-red|error|invalid/.test(String((e as HTMLElement).className)) && /required|must|invalid|select|enter|cannot/i.test(e.textContent ?? ''))
          .map((e) => (e.textContent ?? '').trim()))].slice(0, 12));
        console.log(`    ! section ${no} save: ${lastError}${red.length ? `\n      fields: ${red.join(' | ')}` : ''}`);
      }
      if ((await this.sectionNo()) === no) {
        if (++stuck >= 2) throw new Error(`CP section ${no} (${title}) does not save: ${lastError || 'no message'}`);
      } else stuck = 0;
    }
  }

  /** SUB-01: Submit with comment -> first approver. */
  async submit(comment = 'Credit proposal submitted for approval (automation)') {
    // The button sits on the last section (23) as "Submit Credit Proposal".
    await this.click(/^\s*submit credit proposal\s*$/i);
    await this.waitIdle();
    // Popup "Submit Credit Proposal": Comment -> Submit.
    const p = this.page;
    const pop = p.locator('div')
      .filter({ has: p.getByRole('heading', { name: /submit credit proposal/i }) })
      .filter({ has: p.getByRole('button', { name: /^\s*submit\s*$/i }) })
      .last();
    await expect(pop, 'Submit Credit Proposal popup did not open').toBeVisible({ timeout: 10_000 });
    await pop.locator('textarea').first().fill(comment);
    await this.saveStep(/^\s*submit\s*$/i, 'Credit proposal submitted', pop);
  }

  async fillAndSubmit(institution: string) {
    await this.openBuilder(institution);
    await this.fillAllSections();
    // E2E_CP_NO_SUBMIT=1: fill/save all 23 sections only, so the CP can be checked on the website before submitting.
    if (process.env.E2E_CP_NO_SUBMIT === '1') throw new Error('E2E_CP_NO_SUBMIT=1: all sections saved, CP NOT submitted (stopped on purpose)');
    await this.submit();
  }

  /** SBK-03/04: the maker (RO) opens the sent-back CP, edits, resubmits. */
  async correctAndResubmit(institution: string) {
    await this.openBuilder(institution);
    // Section 1 (Company Introduction): change the narrative and save it - a real correction.
    await this.fillEditors(this.page, `Updated as per send-back comments (automation ${Date.now()}).`);
    await this.saveStep(S.buttons.saveAndContinue, 'CP correction saved');
    // "Submit Credit Proposal" is only on the last section.
    await this.page.getByRole('tab', { name: /tentative disbursements/i }).first().click();
    await this.waitIdle();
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
