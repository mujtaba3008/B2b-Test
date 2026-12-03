import { Locator, Page } from '@playwright/test';
import fs from 'fs';
import path from 'path';

/**
 * Field validation probe: for every visible, editable field of a screen it types a set of
 * empty / invalid values, leaves the field (Tab) and records what the website does:
 * a validation message, an input restriction (value cut / blocked) or nothing.
 * Original values are put back afterwards. Nothing is saved.
 */

export type Kind = 'text' | 'name' | 'email' | 'phone' | 'cnic' | 'number' | 'date' | 'textarea' | 'select';

export interface Finding {
  screen: string;
  field: string;
  kind: Kind;
  required: boolean;
  probe: string; // what was tried, e.g. "empty", "digits only"
  input: string;
  kept: string; // value left in the field by the website
  message: string; // validation message shown ('' = none)
  outcome: 'message' | 'restricted' | 'accepted' | 'not typeable';
  ok: boolean; // true = the website reacted (message or restriction) where it should
  shot?: string; // screenshot file (relative to the report folder)
}

export interface ScreenResult {
  screen: string;
  shot?: string;
  findings: Finding[];
  note?: string;
}

const LONG = 'A'.repeat(260);

/** Values tried per field kind. [probe name, value, should the site react?] */
const PROBES: Record<Kind, Array<[string, string]>> = {
  text: [['empty', ''], ['spaces only', '   '], ['special characters', '@#$%^&*'], ['too long (260 chars)', LONG]],
  name: [['empty', ''], ['spaces only', '   '], ['digits only', '123456'], ['special characters', '@#$%^&*'], ['too long (260 chars)', LONG]],
  email: [['empty', ''], ['no @', 'abc.example.com'], ['no domain', 'abc@'], ['spaces inside', 'ab c@x.com']],
  phone: [['empty', ''], ['letters', 'abcdefghijk'], ['too short', '0300123'], ['too long', '030012345678901'], ['not starting 03', '12345678901']],
  cnic: [['empty', ''], ['letters', 'abcdefghijklm'], ['too short', '12345']],
  number: [['empty', ''], ['letters', 'abc'], ['negative', '-5'], ['special characters', '@#$']],
  textarea: [['empty', ''], ['spaces only', '   '], ['too long (2100 chars)', 'A'.repeat(2100)]],
  date: [['empty', '']],
  select: [['nothing selected', '']],
};

/** Reads label, kind and required flag of a control in the page. */
async function describe(el: Locator) {
  return el.evaluate((e: HTMLElement) => {
    const input = e as HTMLInputElement;
    const clean = (t: string | null | undefined) => (t ?? '').replace(/\s+/g, ' ').trim();
    let label = '';
    if (input.id) label = clean(document.querySelector(`label[for="${CSS.escape(input.id)}"]`)?.textContent);
    if (!label) label = clean(e.getAttribute('aria-label'));
    for (let p: HTMLElement | null = e.parentElement, i = 0; !label && p && i < 4; p = p.parentElement, i++) {
      const l = p.querySelector('label');
      if (l && !l.contains(e)) label = clean(l.textContent);
    }
    if (!label) label = clean(input.placeholder) || clean(e.getAttribute('formcontrolname')) || clean(input.name) || e.tagName.toLowerCase();
    const required = /\*/.test(label) || input.required || e.getAttribute('aria-required') === 'true';
    return {
      label: label.replace(/\s*\*\s*$/, '').replace(/\*/g, '').trim(),
      required,
      tag: e.tagName.toLowerCase(),
      type: (input.type || '').toLowerCase(),
      placeholder: input.placeholder || '',
      readOnly: !!input.readOnly,
    };
  });
}

function kindOf(d: { label: string; tag: string; type: string; placeholder: string }): Kind {
  const l = `${d.label} ${d.placeholder}`.toLowerCase();
  if (d.tag === 'select') return 'select';
  if (d.tag === 'textarea') return 'textarea';
  if (d.type === 'date' || /date|dd\/mm/.test(l)) return 'date';
  if (d.type === 'email' || /e-?mail/.test(l)) return 'email';
  if (/phone|mobile|contact (no|number)|cell/.test(l)) return 'phone';
  if (/cnic|nic\b/.test(l)) return 'cnic';
  if (d.type === 'number' || /amount|count|number of|no\. of|years|percent|%|shareholding|rate|ratio|ntn|registration (no|number)/.test(l)) return 'number';
  if (/name|designation|father|husband|person/.test(l)) return 'name';
  return 'text';
}

/** Validation message shown next to the field (closest error-looking text in its container). */
async function messageNear(el: Locator): Promise<string> {
  return el.evaluate((e: HTMLElement) => {
    const looksError = (n: Element) => {
      const c = `${n.className || ''}`.toLowerCase();
      return /error|invalid|danger|text-red|mat-error|validation|warn/.test(c) || n.getAttribute('role') === 'alert' || n.tagName.toLowerCase() === 'mat-error';
    };
    const visible = (n: Element) => {
      const r = (n as HTMLElement).getBoundingClientRect();
      const s = getComputedStyle(n as HTMLElement);
      return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none';
    };
    for (let p: HTMLElement | null = e.parentElement, i = 0; p && i < 4; p = p.parentElement, i++) {
      const hits = Array.from(p.querySelectorAll('*')).filter((n) => n !== e && !n.contains(e) && looksError(n) && visible(n));
      const text = hits.map((n) => (n.textContent ?? '').replace(/\s+/g, ' ').trim()).filter((t) => t && t.length < 200);
      if (text.length) return [...new Set(text)].join(' | ');
    }
    return '';
  });
}

/** The field's container (label + field + message), for a small screenshot. */
function container(el: Locator) {
  return el.locator('xpath=ancestor::*[.//label][1]');
}

function safe(s: string) {
  return s.replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '').slice(0, 50) || 'field';
}

/**
 * Probes all fields inside `scope`. Screenshots go to `<dir>/screenshots`.
 * Fields in `skip` (label regex) are left alone (search boxes etc.).
 */
export async function probeScreen(page: Page, scope: Locator, screen: string, dir: string, skip = /search/i): Promise<ScreenResult> {
  const shots = path.join(dir, 'screenshots');
  fs.mkdirSync(shots, { recursive: true });
  const findings: Finding[] = [];
  const controls = scope.locator('input:not([type=hidden]):not([type=file]):not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]), textarea, select');
  const n = await controls.count();
  const seen = new Set<string>();

  for (let i = 0; i < n; i++) {
    const el = controls.nth(i);
    if (!(await el.isVisible().catch(() => false))) continue;
    const d = await describe(el).catch(() => null);
    if (!d || skip.test(d.label) || skip.test(d.placeholder)) continue;
    if (d.tag === 'select' && /^(font|size|default font)/i.test(d.label)) continue; // rich-text editor toolbar
    let field = d.label;
    for (let k = 2; seen.has(field); k++) field = `${d.label} (${k})`;
    seen.add(field);
    const kind = kindOf(d);
    const editable = await el.isEditable().catch(() => false);
    const original = d.tag === 'select'
      ? await el.evaluate((s: HTMLSelectElement) => String(s.selectedIndex))
      : await el.inputValue().catch(() => '');
    let shotDone = false;

    for (const [probe, value] of PROBES[kind]) {
      let kept = '';
      let outcome: Finding['outcome'];
      if (kind === 'select') {
        await el.evaluate((s: HTMLSelectElement) => { s.selectedIndex = 0; s.dispatchEvent(new Event('change', { bubbles: true })); s.dispatchEvent(new Event('blur', { bubbles: true })); });
        kept = await el.evaluate((s: HTMLSelectElement) => s.selectedOptions[0]?.text.trim() ?? '');
        outcome = 'accepted';
      } else if (!editable || d.readOnly) {
        // e.g. date pickers: only "touch" the field to see a required message
        await el.focus().catch(() => {});
        await page.keyboard.press('Tab').catch(() => {});
        kept = original;
        outcome = 'not typeable';
      } else {
        const typed = await el.fill(value, { timeout: 3_000 }).then(() => true, () => false);
        await el.press('Tab').catch(() => {});
        kept = await el.inputValue().catch(() => '');
        outcome = !typed ? 'not typeable' : kept !== value ? 'restricted' : 'accepted';
      }
      await page.waitForTimeout(250);
      const message = await messageNear(el).catch(() => '');
      if (message) outcome = 'message';
      // "ok" = the site reacted. For an empty value that only matters when the field is required.
      const shouldReact = probe === 'empty' || probe === 'nothing selected' ? d.required : true;
      const ok = !shouldReact || outcome === 'message' || outcome === 'restricted';
      const f: Finding = { screen, field, kind, required: d.required, probe, input: value.length > 40 ? `${value.slice(0, 12)}… (${value.length} chars)` : value, kept: kept.length > 40 ? `${kept.slice(0, 12)}… (${kept.length} chars)` : kept, message, outcome, ok };
      if (message && !shotDone) {
        const file = `screenshots/${safe(screen)}__${safe(field)}.png`;
        const box = container(el);
        if (await box.screenshot({ path: path.join(dir, file), timeout: 5_000 }).then(() => true, () => false)) {
          f.shot = file;
          shotDone = true;
        }
      }
      findings.push(f);
    }

    // put the original value back
    if (kind === 'select') {
      await el.evaluate((s: HTMLSelectElement, idx: string) => { s.selectedIndex = Number(idx); s.dispatchEvent(new Event('change', { bubbles: true })); }, original).catch(() => {});
    } else if (editable && !d.readOnly) {
      await el.fill(original).catch(() => {});
    }
  }

  // One full screenshot of the screen with every field emptied, so all "required" messages show together.
  for (let i = 0; i < n; i++) {
    const el = controls.nth(i);
    if (!(await el.isVisible().catch(() => false)) || !(await el.isEditable().catch(() => false))) continue;
    if ((await el.evaluate((e) => e.tagName.toLowerCase())) === 'select') continue;
    const ph = (await el.getAttribute('placeholder')) ?? '';
    if (skip.test(ph)) continue;
    await el.fill('').catch(() => {});
    await el.press('Tab').catch(() => {});
  }
  await page.waitForTimeout(400);
  const file = `screenshots/${safe(screen)}__all_empty.png`;
  const shot = (await scope.screenshot({ path: path.join(dir, file), timeout: 10_000 }).then(() => true, () => false)) ? file : undefined;
  return { screen, shot, findings };
}

/** Suggestion for a finding (used only when the user asks for suggestions). */
export function suggestion(f: Finding): string {
  if (f.ok) return '';
  const name = f.field;
  switch (f.probe) {
    case 'empty':
    case 'nothing selected':
      return `Show "${name} is required" when the field is left empty.`;
    case 'spaces only':
      return `Trim input and treat only-spaces as empty ("${name} is required").`;
    case 'digits only':
      return `${name} should not be only numbers: allow letters and spaces (show "Only alphabets are allowed").`;
    case 'special characters':
      return `Block special characters in ${name} or show "Special characters are not allowed".`;
    case 'too long (260 chars)':
    case 'too long (2100 chars)':
      return `Add a maximum length to ${name} (e.g. 100 for names, 255 for text, 2000 for comments) and show the limit.`;
    case 'no @':
    case 'no domain':
    case 'spaces inside':
      return `Validate ${name} format (name@domain.com) and show "Invalid email address".`;
    case 'letters':
      return `${name} should accept digits only ("Only digits are allowed").`;
    case 'too short':
      return f.kind === 'cnic' ? `CNIC must be exactly 13 digits (show "Invalid CNIC").` : `${name} must be 11 digits (show "Must be 11 digits").`;
    case 'too long':
      return `Limit ${name} to 11 digits.`;
    case 'not starting 03':
      return `Mobile numbers must start with 03 (show "Must start with 03").`;
    case 'negative':
      return `${name} should not accept negative values.`;
    default:
      return `Add a validation message for "${f.probe}" on ${name}.`;
  }
}
