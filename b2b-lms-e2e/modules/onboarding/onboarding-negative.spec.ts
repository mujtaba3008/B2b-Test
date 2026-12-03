import { Browser, expect, Locator, Page, test } from '@playwright/test';
import { S } from '../../shared/config/selectors';
import { badFile, check, closePopup, expectRejected, isPendingFor, NOT_LOGGED_IN_URL, probe, probeUpload } from '../../shared/checks';
import { addDays } from '../../shared/utils/dates';
import { pdfFile } from '../../shared/utils/pdf';
import { asUser } from '../../shared/utils/session';
import { OnboardingPage } from './OnboardingPage';

/**
 * Onboarding test cases that were "manual": field validations of every form, document rules,
 * submit pre-conditions, approval rules. Works on an institution whose onboarding is still open
 * (default TOMATA, or E2E_INSTITUTION) and ends by getting it approved.
 * Run:  npm run onboarding:negative
 */
const INST = process.env.E2E_INSTITUTION ?? 'TOMATA';
const RUN = String(process.env.E2E_RUN_ID ?? Date.now());
const T = S.tabs.ob;
const SAVE_CONTINUE = /save & continue/i;
let seq = 0;
const uniq = () => `${RUN}${String(++seq).padStart(2, '0')}`;
const asRO = (browser: Browser, fn: (o: OnboardingPage, page: Page) => Promise<void>) =>
  asUser(browser, 'RO', (page) => fn(new OnboardingPage(page, uniq()), page));

test.setTimeout(30 * 60_000);

// ---------------------------------------------------------------- access, list, record
test('Record, list and access (TC-O-002, 003, 004, 006, 007)', async ({ browser }) => {
  await check('TC-O-004 Onboarding page needs login', async () => {
    const ctx = await browser.newContext({ ignoreHTTPSErrors: true });
    const page = await ctx.newPage();
    await page.goto(NOT_LOGGED_IN_URL('onboard'));
    await expect(page.locator(S.login.username).first()).toBeVisible({ timeout: 20_000 });
    await ctx.close();
  });
  await asRO(browser, async (o, page) => {
    await check('TC-O-003 search and filter by status', async () => {
      await o.nav(S.nav.onboarding);
      await o.search(INST);
      await expect(o.row(INST)).toBeVisible();
      const filter = page.getByRole('combobox', { name: /status/i }).or(page.getByRole('button', { name: /filter|status/i })).first();
      await expect(filter, 'search works, but there is no status filter').toBeVisible({ timeout: 3_000 });
    });
    await o.open(INST);
    await check('TC-O-002 lead details carried over', async () => {
      await expect(page.getByRole('textbox', { name: /name of institution/i })).toHaveValue(INST);
    });
    await check('TC-O-007 mandatory fields show *', async () => {
      const missing = await page.locator('main label').evaluateAll((ls) =>
        ls.map((l) => l.textContent?.trim() ?? '').filter((t) => /reg no|ntn|license number|email|mobile|registered address/i.test(t) && !t.includes('*')));
      expect(missing, `labels without *: ${missing.join(', ')}`).toEqual([]);
    });
    await check('TC-O-006 empty Corporate Information cannot be saved', async () => {
      const filled = await page.locator('main input.form-input:not([disabled])').evaluateAll((es) => es.filter((e) => (e as HTMLInputElement).value).length);
      if (filled > 1) return 'skipped: form already has data';
      await page.getByRole('button', { name: SAVE_CONTINUE }).click();
      await expect(page.locator(S.common.toastError).or(page.getByText(/required/i)).first()).toBeVisible({ timeout: 10_000 });
    });
  });
});

// ---------------------------------------------------------------- Corporate Information
const corporate: Array<[string, RegExp, string | Date | null]> = [
  ['TC-O-010 Registration Number required', /incorporation \/ reg/i, ''],
  ['TC-O-011 Registration Number no alphabets', /incorporation \/ reg/i, 'ABC1234'],
  ['TC-O-012 Registration Number < 15 digits', /incorporation \/ reg/i, '12345'],
  ['TC-O-013 Registration Number > 15 digits', /incorporation \/ reg/i, '1234567890123456'],
  ['TC-O-014 NTN required', /^ntn/i, ''],
  ['TC-O-015 NTN no alphabets / special chars', /^ntn/i, 'AB#12'],
  ['TC-O-016 NTN < 13 digits', /^ntn/i, '12345'],
  ['TC-O-017 NTN > 13 digits', /^ntn/i, '12345678901234'],
  ['TC-O-018 Date of Incorporation required', /date of incorporation/i, ''],
  ['TC-O-021 Licence Issue Date not in future', /license issue date/i, addDays(30)],
  ['TC-O-022 Licence Number required', /license number/i, ''],
  ['TC-O-023 Licence Number no special chars', /license number/i, 'LIC@#$%'],
  ['TC-O-024 Legal Status required', /legal status/i, null],
  ['TC-O-025 Company required', /^company/i, null],
  ['TC-O-026 NBFC Type required', /type of nbfcs/i, null],
  ['TC-O-027 City required', /^city/i, null],
  ['TC-O-028 Residential Status required', /residential status/i, null],
  ['TC-O-029 Mailing City required', /mailing city/i, null],
  ['TC-O-030 Mailing Province required', /mailing state/i, null],
  ['TC-O-031 Registered Address required', /registered address/i, ''],
  ['TC-O-032 Registered Address max length', /registered address/i, 'A'.repeat(600)],
  ['TC-O-033 Mailing Address required', /mailing address/i, ''],
  ['TC-O-034 Contact Person no numbers / special chars', /contact person name/i, 'Ali123@#'],
  ['TC-O-035 Mobile required', /mobile no/i, ''],
  ['TC-O-036 Mobile no alphabets', /mobile no/i, '03ab1234567'],
  ['TC-O-037 Mobile < 11 digits', /mobile no/i, '0300123'],
  ['TC-O-038 Mobile > 11 digits', /mobile no/i, '030012345678'],
  ['TC-O-039 Mobile must start with 03', /mobile no/i, '04001234567'],
  ['TC-O-040 Email required', /email address/i, ''],
  ['TC-O-041 Email without @', /email address/i, 'ali.example.com'],
  ['TC-O-042 Email without domain', /email address/i, 'ali@'],
  ['TC-O-043 Email with spaces', /email address/i, 'ali khan@example.com'],
];

test('Corporate Information validations (TC-O-008 .. 043)', async ({ browser }) => {
  await asRO(browser, async (o, page) => {
    await check('TC-O-008 / 009 Name of Institution comes from the lead and is locked', async () => {
      await o.open(INST);
      await expect(page.getByRole('textbox', { name: /name of institution/i })).toBeDisabled();
    });
    for (const [id, label, value] of corporate) {
      await check(id, async () => {
        await o.open(INST);
        await o.openTab(T.corporate);
        await o.autoFill(page.locator('main'), [[/date of incorporation/i, addDays(-365 * 8)], [/license issue date/i, addDays(-365 * 3)]], uniq());
        const field = page.getByRole('textbox', { name: label }).or(page.getByRole('combobox', { name: label })).first();
        await expectRejected(id, await probe(page, field, value, page.getByRole('button', { name: SAVE_CONTINUE })));
      });
    }
  });
});

// ---------------------------------------------------------------- KYC / Risk & FATCA
const kyc: Array<[string, RegExp, string | Date, boolean?]> = [
  ['TC-O-046 IBAN required', /^iban$/i, ''],
  ['TC-O-048 IBAN < 24 characters', /^iban$/i, 'PK36MEZN0001'],
  ['TC-O-049 IBAN > 24 characters', /^iban$/i, 'PK36MEZN00012301045678901'],
  ['TC-O-050 IBAN no special characters', /^iban$/i, 'PK36-MEZN@0001230104567'],
  ['TC-O-051 Bank Name required', /^bank name$/i, ''],
  ['TC-O-052 Number of Directors no alphabets', /total count of directors/i, 'ab'],
  ['TC-O-052 Number of Directors no decimals', /total count of directors/i, '1.5'],
  ['TC-O-053 Number of Directors not zero', /total count of directors/i, '0'],
  ['TC-O-053 Number of Directors not negative', /total count of directors/i, '-1'],
  ['TC-O-054 amounts no alphabets', /expected annual income/i, 'abc'],
  ['TC-O-055 amounts not negative', /expected annual income/i, '-500'],
];

test('KYC / Risk & FATCA validations (TC-O-045 .. 056)', async ({ browser }) => {
  await asRO(browser, async (o, page) => {
    await check('TC-O-045 questionnaire with unanswered questions cannot be saved', async () => {
      await o.open(INST);
      await o.openTab(T.kyc);
      const answered = await page.locator('main input[type=radio]:checked').count();
      if (answered) return 'skipped: questions already answered';
      await page.getByRole('button', { name: SAVE_CONTINUE }).click();
      await expect(page.getByText(/is required/i).or(page.locator(S.common.toastError)).first()).toBeVisible({ timeout: 10_000 });
    });
    for (const [id, label, value] of kyc) {
      await check(id, async () => {
        await o.open(INST);
        await o.openTab(T.kyc);
        await o.autoFill(page.locator('main'), [[/total count of directors/i, '1'], [/total count of key management/i, '1'], [/modes of transactions/i, '10']], uniq());
        await expectRejected(id, await probe(page, page.getByRole('textbox', { name: label }).first(), value, page.getByRole('button', { name: SAVE_CONTINUE })));
      });
    }
    await check('TC-O-056 questionnaire date may be in the future', async () => {
      await o.open(INST);
      await o.openTab(T.kyc);
      const v = await probe(page, page.getByRole('textbox', { name: /dd\/mm\/yyyy/i }).first(), addDays(30));
      expect(v.rejected, `future date refused: ${v.how}`).toBe(false);
    });
  });
});

// ---------------------------------------------------------------- Directors / Key Management / UBO popups
const person: Array<[string, string, string | Date | null | 'nofile' | 'exe']> = [
  ['TC-O-065 Full Name required', '#flNm', ''],
  ['TC-O-066 Full Name no numbers / special chars', '#flNm', 'Ali123@#'],
  ['TC-O-067 Father/Husband Name required', '#fthrHsbndNm', ''],
  ['TC-O-068 CNIC required', '#cnc', ''],
  ['TC-O-069 CNIC no alphabets', '#cnc', '35202ABC12345'],
  ['TC-O-070 CNIC < 13 digits', '#cnc', '35202123'],
  ['TC-O-071 CNIC > 13 digits', '#cnc', '35202123456789'],
  ['TC-O-073 CNIC Issue Date not in future', '#cncIssuDt', addDays(30)],
  ['TC-O-074 CNIC Expiry before Issue Date', '#cncExpryDt', addDays(-365 * 3)],
  ['TC-O-075 expired CNIC not accepted', '#cncExpryDt', addDays(-10)],
  ['TC-O-076 Passport no special chars', '#psprt', 'AB@#1234'],
  ['TC-O-077 Passport Expiry before Issue Date', '#psprtExpryDt', addDays(-365 * 2)],
  ['TC-O-078 Date of Birth required', '#dob', ''],
  ['TC-O-079 Date of Birth not in future', '#dob', addDays(30)],
  ['TC-O-080 person under 18 not accepted', '#dob', addDays(-365 * 10)],
  ['TC-O-081 Experience no alphabets', '#exp', 'ab'],
  ['TC-O-082 Experience not negative', '#exp', '-1'],
  ['TC-O-087 Designation required', '#dsgntn', null],
  ['TC-O-088 Nationality required', '#ntnlty', null],
  ['TC-O-089 Qualification required', '#qlfctn', null],
  ['TC-O-090 City required', '#citySeq', null],
  ['TC-O-091 Residential Address required', '#rsdntlAddr', ''],
  ['TC-O-092 CNIC/Passport document required', '#cnicPassportDoc', 'nofile'],
  ['TC-O-093 CNIC/Passport document file type', '#cnicPassportDoc', 'exe'],
];
const ubo: typeof person = [
  ['TC-O-083 Shareholding not above 100%', '#shrhldng', '150'],
  ['TC-O-084 Shareholding not negative', '#shrhldng', '-5'],
  ['TC-O-085 Shareholding no alphabets', '#shrhldng', 'abc'],
];

/** Opens the "+ Add …" popup, fills it validly (unique CNIC) and attaches the CNIC copy. */
async function personPopup(o: OnboardingPage, page: Page, kind: 'director' | 'key' | 'ubo', withFile = true): Promise<Locator> {
  await o.open(INST);
  await o.openTab({ director: T.directors, key: T.keyManagement, ubo: T.ubos }[kind]);
  await o.click({ director: /add directors?/i, key: /add key management/i, ubo: /add ubo/i }[kind]);
  const d = await o.popup('#flNm');
  await o.autoFill(d, [
    [/full name/i, `Auto CHECK ${String.fromCharCode(65 + (seq % 26))}`], [/father|husband/i, 'Muhammad Akram'],
    [/cnic issue/i, addDays(-365 * 2)], [/cnic expiry/i, addDays(365 * 8)], [/passport issue/i, addDays(-365)],
    [/passport expiry/i, addDays(365 * 4)], [/birth/i, new Date(1980, 0, 15)], [/experience/i, '15'], [/shareholding/i, '10'],
  ], uniq());
  if (withFile) await d.locator('input[type=file]').first().setInputFiles(pdfFile('cnic_check'));
  return d;
}

async function probePerson(o: OnboardingPage, page: Page, kind: 'director' | 'key' | 'ubo', id: string, sel: string, value: string | Date | null | 'nofile' | 'exe') {
  const d = await personPopup(o, page, kind, value !== 'nofile');
  const save = d.getByRole('button', { name: /^\s*save\s*$/i });
  let v;
  if (value === 'nofile') v = await probe(page, d.locator('#flNm'), 'Auto CHECK File', save);
  else if (value === 'exe') {
    await d.locator(sel).setInputFiles(badFile('exe')).catch(() => {});
    v = await probe(page, d.locator('#flNm'), 'Auto CHECK Exe', save);
  } else v = await probe(page, d.locator(sel), value, save);
  await closePopup(page);
  await expectRejected(id, v);
}

test('Directors / Key Management / UBO validations (TC-O-059, 065 .. 094)', async ({ browser }) => {
  await asRO(browser, async (o, page) => {
    for (const [id, sel, value] of person) await check(id, () => probePerson(o, page, 'director', id, sel, value));
    for (const [id, sel, value] of ubo) await check(id, () => probePerson(o, page, 'ubo', id, sel, value));
    for (const [id, sel, value] of person.filter(([i]) => /065|070|079/.test(i))) {
      const kid = `TC-O-094 (Key Management) ${id.slice(9)}`;
      await check(kid, () => probePerson(o, page, 'key', kid, sel, value));
    }
    await check('TC-O-059 Shareholding shown only for directors', async () => {
      const dir = await personPopup(o, page, 'director', false);
      const onDirector = await dir.locator('#shrhldng').count();
      await closePopup(page);
      const key = await personPopup(o, page, 'key', false);
      const onKey = await key.locator('#shrhldng').count();
      await closePopup(page);
      expect({ director: onDirector > 0, keyManagement: onKey > 0 }, 'site shows Shareholding on the UBO form, not on Directors').toEqual({ director: true, keyManagement: false });
    });
  });
});

// ---------------------------------------------------------------- full lifecycle with pre-condition checks
async function trySubmit(o: OnboardingPage, page: Page): Promise<string> {
  await o.openTab(T.review);
  await page.getByRole('textbox', { name: /share your thoughts|feedback/i }).fill('pre-condition check (automation)').catch(() => {});
  await page.getByRole('button', { name: S.buttons.submit }).click();
  const err = page.locator(S.common.toastError).or(page.getByText(/please|required|at least|missing/i)).first();
  if (await o.appears(err, 8_000)) return (await err.innerText()).replace(/[×\s]+/g, ' ').trim();
  throw new Error('onboarding was submitted although a pre-condition was missing');
}

test('Submit pre-conditions, people, committee, documents (TC-O-060 .. 064, 072, 086, 096 .. 114)', async ({ browser }) => {
  await check('TC-O-115 no approver task before submit', async () => {
    expect(await isPendingFor(browser, 'TL', INST, 'tasks', S.tasks.onboarding), 'TL has a task for an unsubmitted onboarding').toBe(false);
  });
  await asRO(browser, async (o, page) => {
    await o.open(INST);
    await check('TC-O-109 empty onboarding cannot be submitted', async () => trySubmit(o, page));
    await o.fillCorporateInfo();
    await check('TC-O-110 cannot submit before Risk & FATCA', async () => trySubmit(o, page));
    await o.fillKyc();
    await check('TC-O-111 cannot submit without directors', async () => trySubmit(o, page));

    await o.addPeople('ubo', 1);
    await check('TC-O-086 total shareholding cannot exceed 100%', async () => {
      const d = await personPopup(o, page, 'ubo');
      const v = await probe(page, d.locator('#shrhldng'), '95', d.getByRole('button', { name: /^\s*save\s*$/i }));
      await closePopup(page);
      await expectRejected('TC-O-086', v);
    });
    await o.addPeople('director', 1);
    const first = await page.locator('main').getByRole('row').nth(1).innerText();
    const firstCnic = first.match(/\d{13}/)?.[0];
    await check('TC-O-072 duplicate CNIC not allowed', async () => {
      if (!firstCnic) throw new Error('could not read the first director CNIC from the list');
      const d = await personPopup(o, page, 'director');
      const v = await probe(page, d.locator('#cnc'), firstCnic, d.getByRole('button', { name: /^\s*save\s*$/i }));
      await closePopup(page);
      await expectRejected('TC-O-072', v);
    });
    await check('TC-O-061 single-holder designation (CEO) cannot be given twice', async () => {
      for (let i = 0; i < 2; i++) {
        const d = await personPopup(o, page, 'director');
        await d.locator('#dsgntn').selectOption({ label: 'CEO' }).catch(async () => d.locator('#dsgntn').selectOption({ label: ' CEO ' }));
        if (i === 0) await o.saveStep(/^\s*save\s*$/i, 'director with designation CEO', d);
        else {
          const v = await probe(page, d.locator('#flNm'), 'Auto SECOND CEO', d.getByRole('button', { name: /^\s*save\s*$/i }));
          await closePopup(page);
          await expectRejected('TC-O-061', v);
        }
      }
    });
    await check('TC-O-062 a director can be edited', async () => {
      await o.openTab(T.directors);
      await o.clickAction(page.locator('main').getByRole('row').nth(1), /^\s*edit\s*$/i, 'Edit');
      const d = await o.popup('#flNm');
      await d.locator('#hod').fill('Head of Risk (edited)');
      await o.saveStep(/^\s*(save|update)\s*$/i, 'director edited', d);
    });
    await check('TC-O-063 a director can be deleted', async () => {
      await o.openTab(T.directors);
      const rows = page.locator('main').getByRole('row').filter({ hasText: /SECOND CEO|CEO/ });
      const before = await page.locator('main').getByRole('row').count();
      await o.clickAction(rows.last(), /^\s*delete\s*$/i, 'Delete');
      await page.getByRole('button', { name: /^\s*(yes|confirm|delete|ok)\s*$/i }).last().click();
      await o.waitIdle();
      expect(await page.locator('main').getByRole('row').count(), 'director still listed').toBeLessThan(before);
    });
    await o.addPeople('key', 1);
    await check('TC-O-112 cannot submit without a committee', async () => trySubmit(o, page));

    await o.openTab(T.committees);
    for (const [id, name] of [['TC-O-096 Committee Name required', ''], ['TC-O-099 Committee Name not only special chars', '@#$%']] as const) {
      await check(id, async () => {
        await o.openTab(T.committees);
        await o.click(/^\s*\+?\s*add committee\s*$/i);
        const d = await o.popup('#cmtNm');
        const v = await probe(page, d.locator('#cmtNm'), name, d.getByRole('button', { name: /^\s*save\s*$/i }));
        await closePopup(page);
        await expectRejected(id, v);
      });
    }
    await o.addCommittee();
    await check('TC-O-098 duplicate Committee Name not allowed', async () => {
      await o.openTab(T.committees);
      await o.click(/^\s*\+?\s*add committee\s*$/i);
      const d = await o.popup('#cmtNm');
      const v = await probe(page, d.locator('#cmtNm'), 'Audit and Risk Committee', d.getByRole('button', { name: /^\s*save\s*$/i }));
      await closePopup(page);
      await expectRejected('TC-O-098', v);
    });
    await check('TC-O-097 committee cannot be saved without members', async () => {
      await o.openTab(T.committees);
      await o.click(/^\s*\+?\s*add committee\s*$/i);
      const d = await o.popup('#cmtNm');
      const v = await probe(page, d.locator('#cmtNm'), `Temp Committee ${seq}`, d.getByRole('button', { name: /^\s*save\s*$/i }));
      await closePopup(page);
      await expectRejected('TC-O-097', v);
    });
    await check('TC-O-101 a committee can be deleted', async () => {
      await o.openTab(T.committees);
      const temp = page.locator('main').getByRole('row').filter({ hasText: /temp committee/i }).first();
      if (!(await o.appears(temp, 2_000))) return 'no extra committee to delete (TC-O-097 refused it)';
      await o.clickAction(temp, /^\s*delete\s*$/i, 'Delete');
      await page.getByRole('button', { name: /^\s*(yes|confirm|delete|ok)\s*$/i }).last().click();
      await o.waitIdle();
      await expect(temp).toHaveCount(0);
    });
    await check('TC-O-064 director in a committee cannot be deleted', async () => {
      await o.openTab(T.directors);
      const row = page.locator('main').getByRole('row').filter({ hasText: /Auto DIRECTOR A/ }).first();
      await o.clickAction(row, /^\s*delete\s*$/i, 'Delete');
      const confirm = page.getByRole('button', { name: /^\s*(yes|confirm|delete|ok)\s*$/i }).last();
      if (await o.appears(confirm, 2_000)) await confirm.click();
      await expect(page.locator(S.common.toastError).first(), 'committee member was deleted').toBeVisible({ timeout: 8_000 });
    });
    await check('TC-O-100 committee members can be changed', async () => { await o.addCommittee(); });

    await o.openTab(T.documents);
    await check('TC-O-102 required document types are listed', async () => {
      await o.click(/^\s*upload document\s*$/i);
      const opts = (await page.locator('#docTyp option').allTextContents()).map((x) => x.trim()).filter((x) => x && !/^select/i.test(x));
      await closePopup(page);
      expect(opts.length).toBeGreaterThan(0);
      return opts.join(', ');
    });
    for (const [id, kind] of [['TC-O-104 unsupported file type', 'exe'], ['TC-O-105 file over the size limit', 'big'], ['TC-O-106 empty 0 KB file', 'empty']] as const) {
      await check(id, async () => {
        await o.openTab(T.documents);
        await o.click(/^\s*upload document\s*$/i);
        await page.locator('#docTyp').selectOption({ index: 1 });
        const v = await probeUpload(page, badFile(kind));
        await closePopup(page);
        await expectRejected(id, v);
      });
    }
    await check('TC-O-113 cannot submit with one required document missing', async () => {
      await o.openTab(T.documents);
      await o.uploadEachDocumentType('onboarding', 8); // all but the last type
      return trySubmit(o, page);
    });
    await o.uploadDocuments();
    await check('TC-O-107 a document can be viewed, replaced and deleted', async () => {
      await o.openTab(T.documents);
      const row = page.locator('main').getByRole('row').nth(1);
      await expect(row.getByRole('button', { name: /download|view/i }).first(), 'no view/download').toBeVisible();
      await expect(row.getByRole('button', { name: /delete|remove/i }).first(), 'no delete on a document').toBeVisible({ timeout: 3_000 });
    });
    await o.submit();
    await check('TC-O-114 a submitted onboarding cannot be edited', async () => {
      await o.nav(S.nav.onboarding);
      await o.search(INST);
      await expect(o.row(INST).getByRole('button', { name: /edit client/i })).toHaveCount(0);
    });
  });
});

test('Approval rules (TC-O-120 .. 123, 129 .. 131, 135, 136)', async ({ browser }) => {
  const pending = (role: Parameters<typeof isPendingFor>[1]) => isPendingFor(browser, role, INST, 'tasks', S.tasks.onboarding);
  await check('TC-O-120 approver 2 cannot see the task before approver 1', async () => expect(await pending('PMD')).toBe(false));
  await check('TC-O-122 user outside the hierarchy cannot approve', async () => expect(await pending('VP_VCM')).toBe(false));
  await check('TC-O-131 cancelling the reject popup keeps the task', async () => {
    await asUser(browser, 'TL', async (page) => {
      const o = new OnboardingPage(page, uniq());
      await o.openTasks();
      await o.search(INST);
      await o.clickAction(page.getByRole('row').filter({ hasText: INST }).filter({ hasText: S.tasks.onboarding }).first(), /reject or send back/i, 'Reject or Send Back');
      await closePopup(page);
    });
    expect(await pending('TL'), 'task left TL after Cancel').toBe(true);
  });
  await asUser(browser, 'TL', (page) => new OnboardingPage(page, uniq()).decideFromList('tasks', INST, 'approve', 'Onboarding approved by TL (negative suite)', S.tasks.onboarding));
  await check('TC-O-121 an approver cannot approve twice', async () => expect(await pending('TL')).toBe(false));

  await check('TC-O-129 / 130 send back reason required, not only spaces', async () => {
    await asUser(browser, 'PMD', async (page) => {
      const o = new OnboardingPage(page, uniq());
      await o.openTasks();
      await o.search(INST);
      await o.clickAction(page.getByRole('row').filter({ hasText: INST }).filter({ hasText: S.tasks.onboarding }).first(), /reject or send back/i, 'Reject or Send Back');
      await page.getByText(/send back to/i).first().click().catch(() => {});
      await page.getByRole('button', { name: /^\s*continue\s*$/i }).click();
      await o.waitIdle();
      const reason = page.locator('textarea:visible').first();
      if (!(await o.appears(reason, 3_000))) throw new Error('no reason box: sent back without asking for a reason');
      const confirm = page.getByRole('button', { name: /^\s*(submit|confirm|send|send back|ok|yes)\s*$/i }).last();
      await confirm.click();
      await expect(reason, 'empty reason accepted').toBeVisible();
      await reason.fill('   ');
      await confirm.click();
      await expect(reason, 'reason of only spaces accepted').toBeVisible();
      await reason.fill('Sent back by PMD (negative suite)');
      await confirm.click();
    });
  });
  await check('TC-O-135 sent-back onboarding leaves every approver task list', async () => {
    for (const role of ['TL', 'PMD', 'CO', 'CM'] as const) expect(await pending(role), `${role} still has the task`).toBe(false);
  });
  await check('TC-O-123 / 136 history shows approvers and comments (kept after send back)', async () => {
    await asRO(browser, async (o, page) => {
      await o.nav(S.nav.onboarding);
      await o.search(INST);
      await o.clickAction(o.row(INST), /view client|edit client/i, 'View Client');
      await o.openTab(T.review);
      const text = await page.locator('main').innerText();
      expect(/negative suite|ali\.said|approved by TL/i.test(text), 'TL approval not shown in Review History').toBe(true);
    });
  });
  // Leave the institution approved for the next modules.
  await asRO(browser, async (o) => { if (await o.appears(o.page.locator('body'), 1)) await o.correctAndResubmit(INST).catch(() => {}); });
  for (const role of ['TL', 'PMD', 'CO', 'CM'] as const) {
    await asUser(browser, role, (page) => new OnboardingPage(page, uniq()).decideFromList('tasks', INST, 'approve', `Onboarding approved by ${role} (negative suite)`, S.tasks.onboarding)).catch((e) => console.log(`  (approve as ${role}: ${(e as Error).message.split('\n')[0]})`));
  }
});
