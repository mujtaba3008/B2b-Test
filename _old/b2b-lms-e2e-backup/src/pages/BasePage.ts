import { expect, Locator, Page } from '@playwright/test';
import { S } from '../config/selectors';
import { pdfFile } from '../utils/pdf';
import { isoDate, typedDate } from '../utils/dates';
import { trackRequests, waitForQuiet } from '../utils/network';

type Scope = Page | Locator;
const rx = (v: RegExp | string) => (typeof v === 'string' ? new RegExp(v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') : v);

/** Generic, reusable actions. Every page object extends this. */
export class BasePage {
  constructor(readonly page: Page) {
    trackRequests(page);
  }

  // ---------- waiting ----------
  /** Wait until the app's API calls have settled and no spinner is showing. */
  async waitIdle() {
    await waitForQuiet(this.page);
    await this.page.locator(S.common.spinner).first().waitFor({ state: 'hidden', timeout: 30_000 }).catch(() => {});
  }

  async appears(loc: Locator, timeout = 3_000): Promise<boolean> {
    return loc.first().waitFor({ state: 'visible', timeout }).then(() => true).catch(() => false);
  }

  /** The open dialog/modal if any, otherwise the page. */
  async scope(): Promise<Scope> {
    const d = this.page.locator(S.common.dialog).last();
    return (await d.isVisible().catch(() => false)) ? d : this.page;
  }

  // ---------- navigation ----------
  async nav(name: RegExp) {
    const p = this.page;
    const item = p
      .getByRole('link', { name })
      .or(p.getByRole('menuitem', { name }))
      .or(p.getByRole('treeitem', { name }))
      .or(p.getByRole('button', { name }))
      .first();
    await expect(item, `menu item ${name} not found`).toBeVisible();
    await item.click();
    await this.waitIdle();
  }

  /** Open a tab / accordion / step. */
  async openTab(name: RegExp, scope: Scope = this.page) {
    const tab = scope
      .getByRole('tab', { name })
      .or(scope.getByRole('button', { name }))
      .or(scope.getByRole('link', { name }))
      .or(scope.getByText(name))
      .first();
    await expect(tab, `tab ${name} not found`).toBeVisible();
    await tab.click();
    await this.waitIdle();
  }

  async search(text: string) {
    const box = this.page.locator(S.common.search).first();
    if (await box.isVisible().catch(() => false)) {
      await box.fill(text);
      await box.press('Enter');
      await this.waitIdle();
    }
  }

  /** A table row or card containing the text. */
  row(text: string | RegExp, scope: Scope = this.page): Locator {
    return scope.getByRole('row').filter({ hasText: text }).or(scope.locator(S.common.card).filter({ hasText: text })).first();
  }

  /** A button/link/icon in `scope` found by visible name, title, tooltip or aria-label. */
  action(scope: Scope, name: RegExp | string): Locator {
    const r = rx(name);
    const src = typeof name === 'string' ? name : name.source.replace(/\\b|\^|\$|\\s\*|\(\?.*?\)/g, '').split('|')[0];
    const attr = `[title*="${src}" i], [aria-label*="${src}" i], [mattooltip*="${src}" i], [ng-reflect-message*="${src}" i], [ptooltip*="${src}" i]`;
    return scope.getByRole('button', { name: r }).or(scope.getByRole('link', { name: r })).or(scope.locator(attr)).first();
  }

  async clickAction(scope: Scope, name: RegExp | string, what = String(name)) {
    const a = this.action(scope, name);
    await expect(a, `"${what}" not found`).toBeVisible({ timeout: 20_000 });
    await a.click();
    await this.waitIdle();
  }

  async openRecord(text: string, listMenu?: RegExp) {
    if (listMenu) await this.nav(listMenu);
    await this.search(text);
    const r = this.row(text);
    await expect(r, `record "${text}" not found in list`).toBeVisible({ timeout: 30_000 });
    const view = this.action(r, /view|open|details/i);
    if (await view.isVisible().catch(() => false)) await view.click();
    else await r.getByText(text).first().click().catch(() => r.click());
    await this.waitIdle();
  }

  /** Is there a pending item for this institution in My Tasks? */
  async hasTask(institution: string, type?: RegExp, timeout = 10_000): Promise<boolean> {
    await this.nav(S.nav.tasks);
    await this.search(institution);
    let t = this.page.getByRole('row').filter({ hasText: institution }).or(this.page.locator(S.common.card).filter({ hasText: institution }));
    if (type) t = t.filter({ hasText: type });
    return this.appears(t, timeout);
  }

  /**
   * Open the work item for an approver: from My Tasks, or from the module list
   * (Leads approvers work from the Leads list, TC-L-063).
   */
  async openPending(institution: string, o: { type?: RegExp; listMenu?: RegExp; via: 'tasks' | 'list' }) {
    if (o.via === 'list' && o.listMenu) return this.openRecord(institution, o.listMenu);
    await this.nav(S.nav.tasks);
    await this.search(institution);
    let task = this.page.getByRole('row').filter({ hasText: institution }).or(this.page.locator(S.common.card).filter({ hasText: institution }));
    if (o.type) task = task.filter({ hasText: o.type });
    const target = task.first();
    if (!(await this.appears(target, 20_000)) && o.listMenu) {
      console.log(`  (no task in My Tasks; trying the ${o.listMenu} list)`);
      return this.openRecord(institution, o.listMenu);
    }
    await expect(target, `no task for "${institution}" in this user's My Tasks`).toBeVisible();
    const act = this.action(target, /view|open|review|details/i);
    if (await act.isVisible().catch(() => false)) await act.click();
    else await target.click();
    await this.waitIdle();
  }

  // ---------- form helpers ----------
  field(label: RegExp | string, scope: Scope = this.page): Locator {
    return scope.getByLabel(label).or(scope.getByPlaceholder(label)).or(scope.getByRole('textbox', { name: label })).first();
  }

  async fill(label: RegExp | string, value: string, scope: Scope = this.page) {
    const f = this.field(label, scope);
    await expect(f, `field ${label} not found`).toBeVisible();
    await f.fill(value);
  }

  /** Fill only if the field exists on this screen. */
  async fillIf(label: RegExp | string, value: string, scope: Scope = this.page) {
    const f = this.field(label, scope);
    if (await f.isVisible().catch(() => false)) await f.fill(value);
  }

  async fillDate(label: RegExp | string, date: Date, scope: Scope = this.page) {
    const f = this.field(label, scope);
    if (!(await f.isVisible().catch(() => false))) return;
    const type = await f.getAttribute('type');
    await f.fill(type === 'date' ? isoDate(date) : typedDate(date));
    await f.press('Tab').catch(() => {});
  }

  /** Works for native <select>, mat-select, p-dropdown and ng-select. */
  async choose(label: RegExp, option?: RegExp, scope: Scope = this.page) {
    const ctrl = scope.getByLabel(label).or(scope.getByRole('combobox', { name: label })).first();
    if (!(await ctrl.isVisible().catch(() => false))) return false;
    await this.chooseIn(ctrl, option);
    return true;
  }

  async chooseIn(ctrl: Locator, option?: RegExp, index = 0) {
    const tag = await ctrl.evaluate((e) => e.tagName.toLowerCase());
    if (tag === 'select') {
      const opts = (await ctrl.locator('option').allTextContents()).map((o) => o.trim());
      const usable = opts.filter((o) => o && !/^(select|--|choose)/i.test(o));
      const pick = option ? usable.find((o) => option.test(o)) : usable[Math.min(index, usable.length - 1)];
      if (!pick) throw new Error(`no option ${option ?? '(any)'} available`);
      await ctrl.selectOption({ label: pick });
    } else {
      await ctrl.click();
      const opts = this.page.getByRole('option');
      await opts.first().waitFor({ state: 'visible', timeout: 10_000 });
      const pick = option ? opts.filter({ hasText: option }).first() : opts.nth(Math.min(index, (await opts.count()) - 1));
      await pick.click();
    }
    await this.waitIdle();
  }

  /** Choose the first option in every visible dropdown that has no value yet (runs twice for cascades). */
  async chooseAllEmpty(scope: Scope = this.page) {
    for (let pass = 0; pass < 3; pass++) {
      const ctrls = scope.locator(S.common.select);
      const n = await ctrls.count();
      let changed = false;
      for (let i = 0; i < n; i++) {
        const c = ctrls.nth(i);
        if (!(await c.isVisible().catch(() => false)) || !(await c.isEnabled().catch(() => false))) continue;
        const empty = await c.evaluate((e) => {
          if (e instanceof HTMLSelectElement) return !e.value || /^(select|--)/i.test(e.selectedOptions[0]?.text ?? '');
          const t = (e.textContent ?? '').trim();
          return !t || /^(select|choose|--)/i.test(t) || e.classList.contains('mat-mdc-select-empty') || !!e.querySelector('.mat-mdc-select-placeholder, .p-placeholder, .ng-placeholder');
        });
        if (!empty) continue;
        await this.chooseIn(c).catch(() => {});
        changed = true;
      }
      if (!changed) break;
    }
  }

  /** Fills every visible, empty, editable input (useful for long forms and financial grids). */
  async fillEmptyInputs(scope: Scope = this.page, numberValue = '1000', textValue = 'Automation test data') {
    const inputs = scope.locator(
      'input:not([type=hidden]):not([type=file]):not([type=checkbox]):not([type=radio]):not([readonly]):not([disabled])',
    );
    const count = await inputs.count();
    for (let i = 0; i < count; i++) {
      const el = inputs.nth(i);
      if (!(await el.isVisible().catch(() => false))) continue;
      if ((await el.inputValue().catch(() => 'x')) !== '') continue;
      const type = (await el.getAttribute('type')) ?? 'text';
      const role = (await el.getAttribute('role')) ?? '';
      if (role === 'combobox') continue;
      if (type === 'date') await el.fill(isoDate(new Date()));
      else if (type === 'email') await el.fill('auto@example.com');
      else if (type === 'number' || (await el.getAttribute('inputmode')) === 'numeric') await el.fill(numberValue);
      else await el.fill(textValue);
    }
    await this.fillEditors(scope);
  }

  /** Type into every empty rich-text editor / textarea. */
  async fillEditors(scope: Scope = this.page, text = 'Automation test content.') {
    const eds = scope.locator(S.common.editor);
    const n = await eds.count();
    for (let i = 0; i < n; i++) {
      const e = eds.nth(i);
      if (!(await e.isVisible().catch(() => false))) continue;
      const tag = await e.evaluate((x) => x.tagName.toLowerCase());
      if (tag === 'textarea') {
        if ((await e.inputValue()) === '') await e.fill(text);
      } else if (((await e.innerText()).trim() === '')) {
        await e.click();
        await this.page.keyboard.type(text);
      }
    }
  }

  async click(name: RegExp, scope: Scope = this.page) {
    const btn = scope.getByRole('button', { name }).first();
    await expect(btn, `button ${name} not found`).toBeVisible();
    await expect(btn, `button ${name} is disabled`).toBeEnabled();
    await btn.click();
    await this.waitIdle();
  }

  async clickIfVisible(name: RegExp, scope: Scope = this.page): Promise<boolean> {
    const btn = scope.getByRole('button', { name }).first();
    if (!(await btn.isVisible().catch(() => false))) return false;
    await btn.click();
    await this.waitIdle();
    return true;
  }

  async confirmIfAsked() {
    const dialog = this.page.locator(S.common.dialog).last();
    if (await this.appears(dialog, 2_500)) {
      const btn = dialog.getByRole('button', { name: S.buttons.confirm }).last();
      if (await btn.isVisible().catch(() => false)) await btn.click();
    }
    await this.waitIdle();
  }

  // ---------- uploads ----------
  async setFile(fileName: string, scope: Scope = this.page) {
    const input = scope.locator('input[type="file"]').first();
    await expect(input, 'no file input found').toBeAttached({ timeout: 10_000 });
    await input.setInputFiles(pdfFile(fileName));
    await this.waitIdle();
  }

  /**
   * In an open upload dialog: attach file, fill empty dates with today, pick
   * empty dropdowns, then Save. Used by Leads/Onboarding/CP/FOL documents.
   */
  async completeUploadDialog(fileName: string, extra?: (dialog: Scope) => Promise<void>) {
    const dialog = await this.scope();
    await this.setFile(fileName, dialog);
    if (extra) await extra(dialog);
    const dates = dialog.locator('input[type="date"], input[placeholder*="date" i], input[formcontrolname*="date" i], input[formcontrolname*="Dt" i]');
    for (let i = 0; i < (await dates.count()); i++) {
      const d = dates.nth(i);
      if ((await d.isVisible().catch(() => false)) && (await d.isEditable().catch(() => false)) && (await d.inputValue()) === '') {
        const type = await d.getAttribute('type');
        await d.fill(type === 'date' ? isoDate(new Date()) : typedDate(new Date()));
        await d.press('Tab').catch(() => {});
      }
    }
    await this.chooseAllEmpty(dialog);
    await this.click(S.buttons.save, dialog);
    await this.expectSuccess(`Uploaded ${fileName}`);
  }

  /**
   * Upload a file for every document row that still has an "Upload" action
   * (Lead Documents tab TC-L-047, Onboarding TC-O-103, FOL financing docs).
   */
  async uploadAllDocumentRows(prefix: string, actionName: RegExp | string = S.buttons.upload, max = 25,
    extra?: (dialog: Scope, rowText: string) => Promise<void>) {
    let done = 0;
    for (let i = 0; i < max; i++) {
      const candidates = this.page.getByRole('row');
      let target: Locator | null = null;
      const n = await candidates.count();
      for (let r = 0; r < n; r++) {
        const row = candidates.nth(r);
        if (await this.action(row, actionName).isVisible().catch(() => false)) { target = row; break; }
      }
      if (!target) break;
      const rowText = (await target.innerText()).split('\n')[0].trim();
      await this.action(target, actionName).click();
      await this.waitIdle();
      await this.completeUploadDialog(`${prefix}_${done + 1}`, extra ? (d) => extra(d, rowText) : undefined);
      done++;
    }
    if (done === 0) {
      // Inline file inputs (no per-row Upload button)
      const inputs = this.page.locator('input[type="file"]');
      const n = await inputs.count();
      for (let i = 0; i < n; i++) await inputs.nth(i).setInputFiles(pdfFile(`${prefix}_${i + 1}`));
      done = n;
    }
    console.log(`  ✓ ${done} document(s) uploaded (${prefix})`);
    return done;
  }

  // ---------- feedback ----------
  async expectSuccess(action: string) {
    const ok = this.page.locator(S.common.toastSuccess).or(this.page.getByText(S.common.successText));
    const err = this.page.locator(S.common.toastError);
    try {
      await ok.or(err).first().waitFor({ state: 'visible', timeout: 30_000 });
    } catch {
      throw new Error(`${action}: no success/error message appeared within 30s`);
    }
    if (await err.first().isVisible().catch(() => false)) {
      throw new Error(`${action} failed: ${(await err.first().innerText()).trim()}`);
    }
    console.log(`  ✓ ${action}`);
  }

  async comment(text: string) {
    const scope = await this.scope();
    const box = scope.getByLabel(S.fields.comment).or(scope.locator('textarea')).or(scope.locator(S.common.editor)).first();
    if (!(await this.appears(box))) return;
    const tag = await box.evaluate((e) => e.tagName.toLowerCase());
    if (tag === 'textarea' || tag === 'input') await box.fill(text);
    else { await box.click(); await this.page.keyboard.type(text); }
  }

  /** Approver decision: (Review) -> Approve/Reject/Send Back -> Comments -> Submit. */
  async decide(kind: 'approve' | 'reject' | 'sendBack', comment: string) {
    await this.clickIfVisible(S.buttons.review);
    const btn = { approve: S.buttons.approve, reject: S.buttons.reject, sendBack: S.buttons.sendBack }[kind];
    await this.click(btn);
    await this.comment(comment);
    await this.confirmIfAsked();
    await this.expectSuccess(comment);
  }

  async expectStatus(listMenu: RegExp | (() => Promise<void>), institution: string, status: RegExp) {
    if (typeof listMenu === 'function') await listMenu();
    else await this.nav(listMenu);
    await this.search(institution);
    await expect(this.row(institution), `status of "${institution}"`).toContainText(status, { timeout: 30_000 });
    console.log(`  ✓ status ${status} for ${institution}`);
  }
}
