import { expect, Locator, Page } from '@playwright/test';
import { S } from './config/selectors';
import { pdfFile, pngFile } from './utils/pdf';
import { addDays, isoDate, typedDate } from './utils/dates';
import { trackRequests, waitForQuiet } from './utils/network';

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
    await this.openTasks();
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
    await this.openTasks();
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
    await this.setDate(f, date);
  }

  /**
   * Sets a date on any date field: native <input type="date">, a typeable text box, or the site's
   * <app-date-input> (readonly dd/mm/yyyy box backed by a hidden <input type="date">).
   */
  async setDate(f: Locator, date: Date) {
    if ((await f.getAttribute('type')) === 'date') {
      await f.fill(isoDate(date));
      return;
    }
    if (await f.isEditable().catch(() => false)) {
      await f.fill(typedDate(date));
      await f.press('Tab').catch(() => {});
      return;
    }
    const picker = f.locator('xpath=..').locator('input[type="date"]').first();
    if (await picker.count()) {
      await picker.evaluate((el: HTMLInputElement, v: string) => {
        el.value = v;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }, isoDate(date));
    }
    if (!(await f.inputValue().catch(() => ''))) {
      // Last resort: open the calendar and press "Today".
      // Non-fatal: a readonly date outside the form (or one without a calendar) must not stop the run.
      await f.click({ timeout: 3_000 }).catch(() => {});
      const today = this.page.getByText(/^\s*today\s*$/i).first();
      if (await today.isVisible({ timeout: 2_000 }).catch(() => false)) await today.click();
      else await this.page.keyboard.press('Escape').catch(() => {});
    }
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

  /** "My Tasks" on this site: Dashboard -> "Tasks" tab (Onboarding, Credit Proposal, Disbursement approvals). */
  async openTasks() {
    await this.nav(/^s*dashboards*$/i);
    await this.click(/^s*taskss*$/i);
  }

  // ---------- generic form filling (site forms: labelled inputs, native selects, app-date-input pickers) ----------
  /**
   * Fills every visible, enabled, EMPTY control in `scope` with a value that fits its label/format.
   * `values` overrides by label (first matching regex wins). Native selects get their first real option
   * (run in passes so cascades like Country -> State -> District -> Tehsil -> City fill in order).
   * Radio groups: "No" when offered, else the first option. Checkboxes are left alone.
   */
  async autoFill(scope: Scope = this.page, values: Array<[RegExp, string | Date]> = [], uniq = String(Date.now())) {
    const src = uniq.replace(/\D/g, '');
    const digits = (n: number) => src.padStart(n, '7').slice(-n); // trailing digits: unique per run / person
    const pick = (label: string, max: number, numeric: boolean): string | Date => {
      for (const [rx, v] of values) if (rx.test(label)) return v;
      if (/e-?mail/i.test(label)) return `auto${digits(8)}@example.com`;
      if (/mobile|phone|contact no/i.test(label)) return `03${digits(9)}`;
      if (/cnic/i.test(label)) return `35202${digits(8)}`;
      if (/ntn/i.test(label)) return digits(Math.min(max || 13, 13));
      if (/iban/i.test(label)) return 'PK36MEZN0001230104567890';
      if (/date|dd\/mm/i.test(label)) return /birth|dob/i.test(label) ? new Date(1980, 0, 15) : /expiry/i.test(label) ? addDays(365 * 5) : addDays(-365);
      if (/experience/i.test(label) && max <= 2) return '10';
      if (/count|number of|no\. of/i.test(label)) return '1';
      if (/shareholding|%/i.test(label)) return '50';
      if (/income|turnover|equity|assets|amount|pkr/i.test(label)) return '5000000';
      if (/passport/i.test(label)) return `AB${digits(7)}`;
      if (/address/i.test(label)) return 'Office 12, Main Boulevard, Gulberg, Lahore';
      if (numeric) return digits(max && max < 16 ? max : 7);
      if (/reg(istration)? n|reg\. ?no/i.test(label)) return digits(7);
      if (/name/i.test(label)) return 'Ali Raza';
      return 'Automation test data'.slice(0, max || 100);
    };

    for (let pass = 0; pass < 4; pass++) {
      // One round-trip: tag every candidate control and read what we need about it.
      const fields = await this.describeControls(scope);
      let changed = false;
      for (const f of fields) {
        const el = this.page.locator(`[data-af="${f.key}"]`);
        try {
          if (f.kind === 'select') {
            await this.chooseIn(el);
          } else if (f.kind === 'date') {
            const v = pick(f.label, 0, false);
            await this.setDate(el, v instanceof Date ? v : new Date());
          } else if (f.kind === 'radio') {
            const no = this.page.locator(`[data-afg="${f.key}"][data-afno="1"]`);
            const radio = ((await no.count()) ? no : this.page.locator(`[data-afg="${f.key}"]`)).first();
            // Site radios are hidden <input>s styled through their <label for>: click the label.
            const id = await radio.getAttribute('id');
            const label = id ? this.page.locator(`label[for="${id}"]`) : null;
            const wrapping = radio.locator('xpath=ancestor::label[1]');
            if (label && (await label.count())) await label.first().click();
            else if (await wrapping.count()) await wrapping.click();
            else await radio.check({ force: true });
          } else {
            const v = pick(f.label, f.max, f.numeric);
            await el.fill(v instanceof Date ? typedDate(v) : v.slice(0, f.max || undefined));
          }
          changed = true;
        } catch {
          /* option list not loaded yet (cascade) or control changed: retried next pass */
        }
      }
      if (!changed) break;
      await this.waitIdle();
    }
    await this.fillEditors(scope);
  }

  /** Reads all empty, visible, enabled controls in scope and tags them with data-af / data-afg attributes. */
  private async describeControls(scope: Scope) {
    const root = scope === this.page ? this.page.locator('body') : (scope as Locator);
    return root.evaluate((rootEl) => {
      for (const old of Array.from(document.querySelectorAll('[data-af], [data-afg]'))) {
        old.removeAttribute('data-af');
        old.removeAttribute('data-afg');
        old.removeAttribute('data-afno');
      }
      const vis = (e: Element) => !!((e as HTMLElement).offsetWidth || (e as HTMLElement).offsetHeight || e.getClientRects().length);
      const labelOf = (e: HTMLElement) => {
        const id = e.id;
        const byFor = id ? document.querySelector(`label[for="${CSS.escape(id)}"]`) : null;
        let t = byFor?.textContent || e.getAttribute('aria-label') || '';
        for (let p: HTMLElement | null = e.parentElement; !t && p && p !== rootEl; p = p.parentElement) {
          const l = p.querySelector('label, p');
          if (l && !l.contains(e)) t = l.textContent || '';
        }
        return (t || e.getAttribute('placeholder') || '').replace(/\s+/g, ' ').trim();
      };
      const out: Array<{ key: string; kind: 'text' | 'select' | 'date' | 'radio'; label: string; max: number; numeric: boolean }> = [];
      let n = 0;
      const radiosDone = new Set<string>();
      for (const e of Array.from(rootEl.querySelectorAll<HTMLElement>('input, select, textarea'))) {
        const input = e as HTMLInputElement;
        // Styled radios hide the real <input>: judge them by their label instead.
        const shown = input.type === 'radio' ? vis(e) || (!!input.labels?.[0] && vis(input.labels[0])) || (!!e.parentElement && vis(e.parentElement)) : vis(e);
        if (!shown || input.disabled || input.type === 'hidden' || input.type === 'file' || input.type === 'checkbox' || input.type === 'date') continue;
        if (input.type === 'radio') {
          // Group by name, else by id prefix (typ1_0 / typ1_1), else by the enclosing radio-group container (KYC).
          const groupKey = (r: HTMLInputElement) => {
            if (r.name) return r.name;
            if (r.id) return r.id.replace(/_\d+$/, '');
            const box = r.closest('.radio-group, .radio-toggle-group, [role=radiogroup]') ?? r.parentElement?.parentElement;
            if (!box) return '';
            if (!box.getAttribute('data-afbox')) box.setAttribute('data-afbox', `b${Math.random().toString(36).slice(2, 8)}`);
            return box.getAttribute('data-afbox')!;
          };
          const name = groupKey(input);
          if (!name || radiosDone.has(name)) continue;
          radiosDone.add(name);
          const group = Array.from(rootEl.querySelectorAll<HTMLInputElement>('input[type=radio]')).filter((r) => groupKey(r) === name);
          if (group.some((r) => r.checked)) continue;
          const key = `r${n++}`;
          group.forEach((r) => {
            r.setAttribute('data-afg', key);
            const txt = (r.labels?.[0]?.textContent || r.parentElement?.textContent || '').trim();
            if (/^no$/i.test(txt)) r.setAttribute('data-afno', '1');
          });
          out.push({ key, kind: 'radio', label: '', max: 0, numeric: false });
          continue;
        }
        const isDate = input.readOnly && !!e.parentElement?.querySelector('input[type=date]');
        if (input.readOnly && !isDate) continue;
        if (e.tagName === 'SELECT') {
          const s = e as HTMLSelectElement;
          const empty = !s.value || /^\d+: null$/.test(s.value) || /^(select|--|choose)/i.test(s.selectedOptions[0]?.text.trim() ?? '');
          if (!empty) continue;
        } else if (input.value) continue;
        const key = `f${n++}`;
        e.setAttribute('data-af', key);
        out.push({
          key,
          kind: e.tagName === 'SELECT' ? 'select' : isDate ? 'date' : 'text',
          label: labelOf(e),
          max: input.maxLength > 0 ? input.maxLength : 0,
          numeric: input.type === 'number' || input.inputMode === 'numeric',
        });
      }
      return out;
    });
  }

  /**
   * Clicks a save-type button and waits until it worked: success toast, URL change or the popup closing.
   * Fails with the site's own validation messages ("... is required") if they show up instead.
   */
  async saveStep(button: RegExp, what: string, scope: Scope = this.page) {
    const url = this.page.url();
    const popup = scope === this.page ? null : (scope as Locator);
    await this.click(button, scope);
    const ok = this.page.locator(S.common.toastSuccess).or(this.page.getByText(S.common.successText)).first();
    const err = this.page.locator(S.common.toastError).first();
    const invalid = this.page.getByText(/is required|must be|invalid|not valid|only .* allowed|please correct/i);
    let state = '';
    await expect
      .poll(async () => {
        if (await err.isVisible().catch(() => false)) return (state = 'error');
        if (await ok.isVisible().catch(() => false)) return (state = 'ok');
        if (this.page.url() !== url) return (state = 'ok');
        if (popup && !(await popup.isVisible().catch(() => false))) return (state = 'ok');
        if (await invalid.first().isVisible().catch(() => false)) return (state = 'invalid');
        return '';
      }, { timeout: 30_000, message: `${what}: nothing happened after clicking ${button}` })
      .not.toBe('');
    if (state === 'error') {
      // Angular marks the offending controls with ng-invalid: name them so one run shows everything that is missing.
      const bad = await this.page.evaluate(() =>
        Array.from(document.querySelectorAll('input.ng-invalid, select.ng-invalid, textarea.ng-invalid, [formcontrolname].ng-invalid'))
          .map((e) => `${e.id || e.getAttribute('formcontrolname') || e.tagName}=${JSON.stringify((e as HTMLInputElement).value ?? '')}`)
          .slice(0, 20),
      );
      throw new Error(`${what} failed: ${(await err.innerText()).replace(/[Ã—\s]+/g, ' ').trim()}${bad.length ? `\n  invalid fields: ${bad.join(', ')}` : ''}`);
    }
    if (state === 'invalid') {
      const msgs = [...new Set((await invalid.allInnerTexts()).map((m) => m.trim()))].slice(0, 15);
      const bad = await this.page.evaluate(() =>
        Array.from(document.querySelectorAll('input.ng-invalid, select.ng-invalid, textarea.ng-invalid'))
          .map((e) => `${e.id || e.getAttribute('formcontrolname') || e.getAttribute('placeholder') || e.tagName}=${JSON.stringify((e as HTMLInputElement).value)}`)
          .slice(0, 15),
      );
      throw new Error(`${what}: the form shows validation messages:\n  - ${msgs.join('\n  - ')}${bad.length ? `\n  invalid fields: ${bad.join(', ')}` : ''}`);
    }
    await this.waitIdle();
    console.log(`  âœ“ ${what}`);
  }

  /**
   * Documents tab with one "Upload Document" button: upload a PDF once for every Document Type offered
   * (Leads: CNIC, Leads Note, NBFC License; Onboarding: license, BBFS Sheet, ...).
   */
  async uploadEachDocumentType(prefix: string, max = 20) {
    const done = new Set<string>();
    // Types already in the documents table are skipped, so a repeated run does not upload duplicates.
    const already = (await this.page.locator('main table').allInnerTexts().catch(() => [])).join(' ').toLowerCase();
    for (let i = 0; i < max; i++) {
      await this.click(/^\s*upload (document|attachment)s?\s*$/i);
      const type = this.page.locator('#docTyp').or(this.page.getByLabel(/document type/i)).first();
      await expect(type, 'Document Type dropdown not found').toBeVisible();
      const options = (await type.locator('option').allTextContents()).map((o) => o.trim()).filter((o) => o && !/^select/i.test(o));
      const next = options.find((o) => !done.has(o) && !already.includes(o.toLowerCase()));
      if (!next) {
        await this.click(/^\s*cancel\s*$/i);
        break;
      }
      await type.selectOption({ label: next });
      const name = `${prefix}_${next.replace(/\W+/g, '_')}`;
      const dropZone = this.page.getByText(/click to upload file/i).first();
      if (await dropZone.isVisible().catch(() => false)) {
        // CP attachments: no <input type=file> in the popup; the drop zone opens a chooser that only takes .png/.jpg.
        const [chooser] = await Promise.all([this.page.waitForEvent('filechooser'), dropZone.click()]);
        await chooser.setFiles(pngFile(name));
      } else {
        const input = this.page.locator('input[type=file]').first();
        const accept = ((await input.getAttribute('accept')) ?? '').toLowerCase();
        await input.setInputFiles(accept && !accept.includes('pdf') ? pngFile(name) : pdfFile(name));
      }
      const docName = this.page.getByLabel(/^\s*document name/i).or(this.page.locator('#docNm, input[formcontrolname=docNm], input[formcontrolname=documentName]')).first();
      if ((await docName.isEditable().catch(() => false)) && !(await docName.inputValue().catch(() => 'x'))) await docName.fill(name);
      const popupDates = this.page.locator('input.date-input-display');
      for (let k = 0; k < (await popupDates.count()); k++) {
        const d = popupDates.nth(k);
        if ((await d.isVisible().catch(() => false)) && !(await d.inputValue())) await this.setDate(d, new Date());
      }
      // Click Save inside the popup (the page behind may have its own "Save", e.g. Disbursement Note).
      const pop = this.page.locator('div').filter({ has: type }).filter({ has: this.page.getByRole('button', { name: S.buttons.save }) }).last();
      await this.click(S.buttons.save, (await pop.count()) ? pop : this.page);
      await this.expectSuccess(`Uploaded ${next}`);
      await expect(type, `upload popup for ${next} did not close`).toBeHidden({ timeout: 15_000 });
      done.add(next);
    }
    console.log(`  âœ“ ${done.size} document(s) uploaded: ${[...done].join(', ')}`);
    return done.size;
  }

  /**
   * Approver acts from a module list: "Pending Approvals" / "Client ... Approval" tab -> row ->
   * Accept | "Reject or Send Back" / "Cancel / Reject" -> popup choice -> Continue/confirm.
   */
  async decideFromList(listMenu: RegExp | 'tasks', institution: string, kind: 'approve' | 'reject' | 'sendBack', comment: string, type?: RegExp) {
    if (listMenu === 'tasks') {
      await this.openTasks();
    } else {
      await this.nav(listMenu);
      await this.clickIfVisible(/pending approvals|client .*approval/i);
    }
    await this.search(institution);
    const row = type ? this.page.getByRole('row').filter({ hasText: institution }).filter({ hasText: type }).first() : this.row(institution);
    await expect(row, `"${institution}" is not in this user's pending approvals`).toBeVisible({ timeout: 30_000 });
    const before = (await row.innerText()).replace(/\s+/g, ' ');
    const action = kind === 'approve' ? /^\s*(accept|approve)\s*$/i : /reject or send back|cancel \/ reject|^\s*reject\s*$/i;
    await this.clickAction(row, action, kind === 'approve' ? 'Accept' : 'Reject or Send Back');

    if (kind !== 'approve') {
      const option = this.page.getByText(kind === 'sendBack' ? /send back to/i : /permanent reject/i).first();
      if (await this.appears(option, 2_000)) await option.click();
    }
    // Up to 3 popup screens: fill an empty comment box, press the popup's confirm button (never a row button).
    const confirmName = /^\s*(continue|yes|confirm|ok|submit|save|send|send back|accept|approve|reject)\s*$/i;
    for (let step = 0; step < 3; step++) {
      await this.waitIdle();
      const box = this.page.locator('textarea:visible').first();
      if ((await box.isVisible().catch(() => false)) && (await box.inputValue()) === '') await box.fill(comment);
      const buttons = this.page.getByRole('button', { name: confirmName });
      let clicked = false;
      for (let k = (await buttons.count()) - 1; k >= 0; k--) {
        const btn = buttons.nth(k);
        if (!(await btn.isVisible().catch(() => false)) || (await btn.evaluate((e) => !!e.closest('tr')))) continue;
        await btn.click();
        clicked = true;
        break;
      }
      if (!clicked) {
        // Popup still open with a filled comment but no role=button match (e.g. disbursement "Send Back to RO"): click by text.
        const byText = this.page.locator('button:visible, [role=button]:visible').filter({ hasText: kind === 'sendBack' ? /^\s*send back\s*$/i : kind === 'reject' ? /^\s*(reject|permanent reject)\s*$/i : /^\s*(accept|approve)\s*$/i });
        if (step < 2 && (await box.isVisible().catch(() => false)) && (await byText.count())) { await byText.last().click(); continue; }
        break;
      }
    }
    await this.waitIdle();
    // If the confirm popup (comment box) is still open after a few seconds, the website did not act on the click
    // (seen at disbursement AVP: no request is sent). Fail clearly instead of reporting a false success.
    const box = this.page.locator('textarea:visible').first();
    if (await box.isVisible().catch(() => false)) {
      await this.page.waitForTimeout(8_000);
      if (await box.isVisible().catch(() => false)) {
        throw new Error(`${kind} on "${institution}" did nothing: the confirm popup stayed open (the website sent no request)`);
      }
    }
    const toast = this.page.locator(S.common.toastSuccess).or(this.page.getByText(S.common.successText)).first();
    const t0 = Date.now();
    let reloaded = false;
    await expect
      .poll(async () => {
        if ((await toast.isVisible().catch(() => false))
          || !(await row.isVisible().catch(() => false))
          || (await row.innerText().catch(() => before)).replace(/\s+/g, ' ') !== before) return true;
        // Some popups (disbursement "Send Back to RO") stay open without a toast although the action went through:
        // reload the list once and check the row again.
        if (!reloaded && Date.now() - t0 > 8_000) {
          reloaded = true;
          await this.page.reload();
          await this.waitIdle();
          await this.search(institution);
          // wait for the table to load, so an empty list while loading is not taken as "row gone"
          await this.page.locator('tbody tr').first().waitFor({ timeout: 10_000 }).catch(() => {});
        }
        return false;
      },
      { message: `${kind} on "${institution}" did not complete`, timeout: 30_000 })
      .toBe(true);
    console.log(`  âœ“ ${comment}`);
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
    const dates = dialog.locator(
      'input[type="date"], input[placeholder*="date" i], input[placeholder*="dd/mm" i], input.date-input-display, input[formcontrolname*="date" i], input[formcontrolname*="Dt" i]',
    );
    for (let i = 0; i < (await dates.count()); i++) {
      const d = dates.nth(i);
      if ((await d.isVisible().catch(() => false)) && (await d.isEnabled().catch(() => false)) && (await d.inputValue()) === '') {
        await this.setDate(d, new Date());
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
    console.log(`  âœ“ ${done} document(s) uploaded (${prefix})`);
    return done;
  }

  // ---------- feedback ----------
  async expectSuccess(action: string) {
    const ok = this.page.locator(S.common.toastSuccess).or(this.page.getByText(S.common.successText));
    const err = this.page.locator(S.common.toastError);
    try {
      await ok.or(err).first().waitFor({ state: 'visible', timeout: 30_000 });
    } catch {
      // The site's toast is short-lived and sometimes missed although the action went through.
      // If no popup is left open, carry on: every flow step checks the resulting status afterwards.
      const popupOpen = await this.page.locator(`${S.common.dialog}, app-popup .fixed`).filter({ visible: true }).count().catch(() => 0);
      if (popupOpen) throw new Error(`${action}: no success/error message appeared within 30s`);
      console.log(`  ? ${action}: no toast seen, popup closed - continuing (status check follows)`);
      return;
    }
    if (await err.first().isVisible().catch(() => false)) {
      throw new Error(`${action} failed: ${(await err.first().innerText()).trim()}`);
    }
    console.log(`  âœ“ ${action}`);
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
    const shown = ((await this.row(institution).innerText().catch(() => '')).match(status)?.[0] ?? '').trim();
    const cells = await this.row(institution).getByRole('cell').allInnerTexts().catch(() => [] as string[]);
    const statusCell = cells.map((c) => c.trim()).find((c) => status.test(c)) ?? shown;
    console.log(`  âœ“ status "${statusCell}" for ${institution}`); // prints the site's exact status text
  }
}
