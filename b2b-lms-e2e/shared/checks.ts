import fs from 'fs';
import path from 'path';
import { Browser, expect, Locator, Page, test } from '@playwright/test';
import { BASE_URL, Role } from './config/constants';
import { S } from './config/selectors';
import { BasePage } from './BasePage';
import { isoDate } from './utils/dates';
import { asUser } from './utils/session';

/**
 * Helpers for negative / validation test cases. A check never needs the exact message text:
 * it asks "did the site refuse this?" (input blocked, field marked invalid, message shown, save refused).
 */

export type Verdict = { rejected: boolean; how: string };

const MSG = /required|invalid|must|only|not allowed|allowed|cannot|can't|should|digits|characters|future|before|after|age|18|exceed|maximum|minimum|greater|less|format|valid/i;

/** Message text shown next to a control (its container minus the label), plus its ng-invalid state. */
async function fieldState(field: Locator) {
  return field.evaluate((e) => {
    const input = e as HTMLInputElement;
    let box: HTMLElement | null = e.parentElement;
    for (let i = 0; i < 3 && box && !box.querySelector('label, p.question'); i++) box = box.parentElement;
    const label = box?.querySelector('label, p.question')?.textContent ?? '';
    const text = (box?.innerText ?? '').replace(label, '').replace(input.value ?? '', '').replace(/\s+/g, ' ').trim();
    return { invalid: e.classList.contains('ng-invalid') && (e.classList.contains('ng-touched') || e.classList.contains('ng-dirty')), text, value: input.value ?? '' };
  });
}

/**
 * Puts `value` into `field` ('' = leave empty, Date = date picker, null = select placeholder), leaves the
 * field, and reports whether the site rejected it. With `save`, also clicks it when the field itself shows nothing.
 */
export async function probe(page: Page, field: Locator, value: string | Date | null, save?: Locator): Promise<Verdict> {
  const tag = await field.evaluate((e) => e.tagName.toLowerCase());
  const isDatePicker = await field.evaluate((e) => (e as HTMLInputElement).readOnly && !!e.parentElement?.querySelector('input[type=date]'));
  let typed = '';
  if (tag === 'select') {
    await field.selectOption({ index: 0 });
  } else if (isDatePicker || value instanceof Date) {
    const iso = value instanceof Date ? isoDate(value) : '';
    await field.locator('xpath=..').locator('input[type=date]').first().evaluate((el: HTMLInputElement, v: string) => {
      el.value = v;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }, iso);
  } else {
    typed = value ?? '';
    await field.fill('');
    if (typed) await field.pressSequentially(typed, { delay: 5 }); // typing (not paste) so input masks/maxlength apply
  }
  await field.evaluate((e) => {
    e.dispatchEvent(new Event('blur', { bubbles: true }));
    (e as HTMLElement).blur();
  });
  await page.waitForTimeout(300);

  const st = await fieldState(field);
  if (typed && st.value !== typed) return { rejected: true, how: `input blocked: typed ${JSON.stringify(typed)}, field kept ${JSON.stringify(st.value)}` };
  if (MSG.test(st.text)) return { rejected: true, how: `message: "${st.text.slice(0, 120)}"` };
  if (st.invalid) return { rejected: true, how: 'field marked invalid (no message)' };
  if (!save) return { rejected: false, how: 'accepted: no message, field valid' };

  const url = page.url();
  await save.click();
  await page.waitForTimeout(1500);
  const toast = page.locator(S.common.toastError).first();
  if (await toast.isVisible().catch(() => false)) return { rejected: true, how: `on save: "${(await toast.innerText()).replace(/[×\s]+/g, ' ').trim()}"` };
  const after = await fieldState(field).catch(() => null);
  if (after && MSG.test(after.text)) return { rejected: true, how: `on save, message: "${after.text.slice(0, 120)}"` };
  if (after?.invalid) return { rejected: true, how: 'on save: field marked invalid' };
  const saved = page.url() !== url || !(await save.isVisible().catch(() => false));
  return { rejected: false, how: saved ? 'ACCEPTED: the form was saved with this value' : 'accepted: no message, field valid' };
}

/** Asserts the site refused the value; the reason (or the defect) is printed either way. */
export async function expectRejected(id: string, v: Verdict) {
  console.log(`${v.rejected ? 'PASS' : 'FAIL'} ${id}: ${v.how}`);
  expect(v.rejected, `${id}: site accepted the value (${v.how})`).toBe(true);
}

/** Files for upload negatives: unsupported type, too large, empty. */
export function badFile(kind: 'exe' | 'txt' | 'big' | 'empty'): string {
  const dir = path.join(process.cwd(), 'test-results', 'files');
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, { exe: 'unsupported.exe', txt: 'unsupported.txt', big: 'too_large_30mb.pdf', empty: 'empty_0kb.pdf' }[kind]);
  if (!fs.existsSync(file)) {
    if (kind === 'big') fs.writeFileSync(file, Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(30 * 1024 * 1024, 32)]));
    else if (kind === 'empty') fs.writeFileSync(file, '');
    else fs.writeFileSync(file, kind === 'exe' ? 'MZ binary test file' : 'plain text test file');
  }
  return file;
}

/**
 * Uploads `file` through an open Upload Document popup and reports whether it was refused:
 * error toast / message, popup still open with nothing saved, or the file input refusing it (accept attribute).
 */
export async function probeUpload(page: Page, file: string): Promise<Verdict> {
  const input = page.locator('input[type=file]').first();
  const accept = (await input.getAttribute('accept')) ?? '';
  const ext = path.extname(file).toLowerCase();
  if (accept && !accept.split(',').some((a) => a.trim().toLowerCase() === ext || a.trim() === 'application/pdf' && ext === '.pdf')) {
    return { rejected: true, how: `file picker only accepts "${accept}"` };
  }
  await input.setInputFiles(file);
  await page.waitForTimeout(800);
  const toast = page.locator(S.common.toastError).first();
  if (await toast.isVisible().catch(() => false)) return { rejected: true, how: `on select: "${(await toast.innerText()).replace(/[×\s]+/g, ' ').trim()}"` };
  const msg = page.getByText(/not (allowed|supported)|invalid file|only .*(pdf|allowed)|size|too large|exceed|empty|0 ?kb/i).first();
  if (await msg.isVisible().catch(() => false)) return { rejected: true, how: `message: "${(await msg.innerText()).trim().slice(0, 120)}"` };
  await page.getByRole('button', { name: /^\s*save\s*$/i }).last().click();
  await page.waitForTimeout(2000);
  if (await toast.isVisible().catch(() => false)) return { rejected: true, how: `on save: "${(await toast.innerText()).replace(/[×\s]+/g, ' ').trim()}"` };
  if (await msg.isVisible().catch(() => false)) return { rejected: true, how: `on save, message: "${(await msg.innerText()).trim().slice(0, 120)}"` };
  const ok = page.locator(S.common.toastSuccess).or(page.getByText(S.common.successText)).first();
  if (await ok.isVisible().catch(() => false)) return { rejected: false, how: 'ACCEPTED: upload saved' };
  return { rejected: false, how: 'no error shown' };
}

/** Closes an open popup with Cancel / ✕ (used after negative checks). */
export async function closePopup(page: Page) {
  // Try Cancel, then ✕, then Escape, until no popup button is visible any more.
  for (const name of [/^\s*cancel\s*$/i, /^\s*(✕|×|close)\s*$/i]) {
    const btn = page.getByRole('button', { name }).filter({ visible: true });
    if (!(await btn.count())) continue;
    await btn.last().click({ force: true }).catch(() => {});
    if (await btn.last().waitFor({ state: 'hidden', timeout: 3_000 }).then(() => true).catch(() => false)) return;
  }
  await page.keyboard.press('Escape').catch(() => {});
  await page.waitForTimeout(500);
}

/**
 * Does `role` currently have `institution` waiting for action?
 * where = a module list with a "Pending Approvals" tab (Leads), or 'tasks' (Dashboard -> Tasks).
 */
export async function isPendingFor(browser: Browser, role: Role, institution: string, where: RegExp | 'tasks', type?: RegExp) {
  return asUser(browser, role, async (page) => {
    const p = new BasePage(page);
    if (where === 'tasks') await p.openTasks();
    else {
      await p.nav(where);
      await p.clickIfVisible(/pending approvals|client .*approval/i);
    }
    await p.search(institution);
    let row = page.getByRole('row').filter({ hasText: institution });
    if (type) row = row.filter({ hasText: type });
    const actionable = row.filter({ has: page.getByRole('button', { name: /^\s*(accept|approve)\s*$/i }) });
    return p.appears(actionable, 5_000);
  });
}

/** A check inside a bigger test: logs PASS/FAIL and records a soft failure so later checks still run. */
export async function check(id: string, fn: () => Promise<void | string>) {
  await test.step(id, async () => {
    try {
      const note = await fn();
      console.log(`PASS ${id}${note ? `: ${note}` : ''}`);
    } catch (e) {
      const msg = (e as Error).message.split('\n').filter((l) => l.trim() && !/^\s*(Call log|- |at )/.test(l)).slice(0, 3).join(' | ');
      console.log(`FAIL ${id}: ${msg}`);
      expect.soft(false, `${id}: ${msg}`).toBe(true);
    }
  });
}

export const NOT_LOGGED_IN_URL = (p: string) => `${BASE_URL.replace(/\/$/, '')}/${p}`;
