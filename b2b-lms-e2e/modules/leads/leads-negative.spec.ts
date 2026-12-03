import { Browser, expect, test } from '@playwright/test';
import { S } from '../../shared/config/selectors';
import { badFile, check, closePopup, expectRejected, isPendingFor, NOT_LOGGED_IN_URL, probe, probeUpload } from '../../shared/checks';
import { pdfFile } from '../../shared/utils/pdf';
import { asUser } from '../../shared/utils/session';
import { LeadsPage } from './LeadsPage';

/**
 * Leads test cases that were "manual" (negative paths, access, documents, approval rules).
 * Run:  npm run leads:negative      Creates "TEST LIFE <n>" (+ a small lead that gets deleted).
 * Every case prints PASS/FAIL with the site's own reaction; one failure does not stop the others.
 */
const n = String(process.env.E2E_RUN_ID ?? Date.now()).slice(-6); // same in every worker of this run
const LIFE = `TEST LIFE ${n}`;
const L = S.nav.leads;
const F = S.fields.lead;
const asRO = (browser: Browser, fn: (p: LeadsPage) => Promise<void>) => asUser(browser, 'RO', (page) => fn(new LeadsPage(page)));

// Tests run in file order (workers: 1); each keeps going after a failed check.
test.setTimeout(15 * 60_000);

test('Access: login and session (TC-L-002, 003)', async ({ browser }) => {
  const ctx = await browser.newContext({ ignoreHTTPSErrors: true });
  const page = await ctx.newPage();
  await check('TC-L-003 Leads page needs login', async () => {
    await page.goto(NOT_LOGGED_IN_URL('leads'));
    await expect(page.locator(S.login.username).first()).toBeVisible({ timeout: 20_000 });
  });
  await check('TC-L-002 wrong password is refused', async () => {
    await page.locator(S.login.username).first().fill('tufail.ahmad');
    await page.locator(S.login.password).first().fill('wrong-password-123');
    await page.locator(S.login.submit).first().click();
    await expect(page.locator(S.login.error).or(page.getByText(/invalid (username|password)/i)).first()).toBeVisible({ timeout: 15_000 });
  });
  await ctx.close();
});

test('Create / edit lead form (TC-L-005, 006, 008, 013, 014, 015, 019, 020, 027, 038, 039)', async ({ browser }) => {
  await asRO(browser, async (p) => {
    const page = p.page;
    await p.openNewLeadForm();
    await check('TC-L-006 mandatory fields show *', async () => {
      for (const l of ['Institution Name', 'Date', 'Contact Name', 'Contact Phone', 'Contact Email']) {
        await expect(page.locator('main').getByText(new RegExp(`^\\s*${l}\\s*\\*`, 'i')).first(), `${l} has no *`).toBeVisible();
      }
    });
    await check('TC-L-013 Institution Name max length', async () => expectRejected('TC-L-013', await probe(page, p.field(F.institution), 'A'.repeat(260))));
    await check('TC-L-019 Contact Name only spaces', async () => expectRejected('TC-L-019', await probe(page, p.field(F.contactName), '     ')));
    await check('TC-L-020 Contact Name max length', async () => expectRejected('TC-L-020', await probe(page, p.field(F.contactName), 'A'.repeat(260))));
    await check('TC-L-027 Contact Number with spaces', async () => expectRejected('TC-L-027', await probe(page, p.field(F.contactNumber), '0300 123456')));

    await check('TC-L-008 Back/Cancel discards a new lead', async () => {
      await p.openNewLeadForm();
      await p.fill(F.institution, `CANCEL TEST ${n}`);
      await p.click(/^\s*(cancel|back)\s*$/i);
      expect(await p.exists(`CANCEL TEST ${n}`), 'lead was created anyway').toBe(false);
    });

    await check('TC-L-014 duplicate Institution Name is refused', async () => {
      await p.openNewLeadForm();
      await p.fill(F.institution, 'TEST PERM REJECT');
      await p.fill(F.contactName, 'Ali Khan');
      await p.fill(F.contactNumber, `03${n}123`);
      await p.fill(F.email, `dup${n}@example.com`);
      await p.fillDate(F.date, new Date());
      await expectRejected('TC-L-014', await probe(page, p.field(F.email), `dup${n}@example.com`, page.getByRole('button', { name: /^\s*save\s*$/i })));
    });

    await check('TC-L-015 + TC-L-005 spaces trimmed, saved details shown', async () => {
      await p.create({ institution: `  ${LIFE}  `, contactName: 'Ali Khan', contactNumber: `03${n}456`, email: `life${n}@example.com`, stamp: n });
      await p.nav(L);
      await p.search(LIFE);
      const cell = page.getByRole('cell', { name: new RegExp(`^${LIFE}$`) });
      await expect(cell, 'name not trimmed in the list').toBeVisible();
      await p.openForEdit(LIFE);
      await expect(p.field(F.institution)).toHaveValue(LIFE);
      await expect(p.field(F.contactName)).toHaveValue('Ali Khan');
      await expect(p.field(F.email)).toHaveValue(`life${n}@example.com`);
    });
    await check('TC-L-038 draft lead can be edited', async () => {
      await p.openForEdit(LIFE);
      await p.fill(F.contactName, 'Ali Khan Edited');
      await p.saveStep(/^\s*(save|update)\s*$/i, 'lead edited');
    });
    await check('TC-L-039 validations apply when editing', async () => {
      await p.openForEdit(LIFE);
      await expectRejected('TC-L-039', await probe(page, p.field(F.email), 'not-an-email'));
    });
  });
});

test('Documents and term sheet (TC-L-046, 048, 049, 050, 053, 054, 056, 057, 059, 060, 061)', async ({ browser }) => {
  await asRO(browser, async (p) => {
    const page = p.page;
    await p.openForEdit(LIFE);
    await p.openTab(S.tabs.termSheet);
    await check('TC-L-059 cannot submit without documents and term sheet', async () => {
      const submit = page.getByRole('button', { name: S.buttons.submit });
      if (!(await p.appears(submit, 2_000))) return 'Submit is not offered yet';
      await submit.click();
      await expect(page.locator(S.common.toastError).or(page.getByText(/required|upload|missing|please/i)).first()).toBeVisible({ timeout: 10_000 });
    });
    await check('TC-L-056 term sheet needs a Section Code', async () => {
      await p.clickIfVisible(/add new section/i);
      await p.fillEditors(page, 'Terms without a code');
      await expectRejected('TC-L-056', await probe(page, page.locator('main select').first(), null, page.getByRole('button', { name: /^\s*save\s*$/i })));
    });
    await check('TC-L-057 term sheet needs terms text', async () => {
      await p.openTab(S.tabs.termSheet);
      await p.clickIfVisible(/add new section/i);
      await p.chooseIn(page.locator('main select').first());
      const editor = page.locator(S.common.editor).first();
      await editor.click();
      await page.keyboard.press('Control+A');
      await page.keyboard.press('Delete');
      await page.getByRole('button', { name: /^\s*save\s*$/i }).click();
      await expect(page.locator(S.common.toastError).or(page.getByText(/required|description|empty/i)).first()).toBeVisible({ timeout: 10_000 });
    });

    await p.openTab(S.tabs.leadDocuments);
    await check('TC-L-046 required document types are listed', async () => {
      await p.click(/^\s*upload document\s*$/i);
      const opts = (await page.locator('#docTyp option').allTextContents()).map((o) => o.trim()).filter((o) => o && !/^select/i.test(o));
      await closePopup(page);
      expect(opts.length, 'no document types').toBeGreaterThan(0);
      return opts.join(', ');
    });
    for (const [id, kind] of [['TC-L-048 unsupported file type', 'exe'], ['TC-L-049 file over the size limit', 'big'], ['TC-L-050 empty 0 KB file', 'empty']] as const) {
      await check(id, async () => {
        await p.click(/^\s*upload document\s*$/i);
        await page.locator('#docTyp').selectOption({ index: 1 });
        const v = await probeUpload(page, badFile(kind));
        await closePopup(page);
        await expectRejected(id, v);
      });
    }
    await check('TC-L-060 cannot submit with some documents missing', async () => {
      await p.click(/^\s*upload document\s*$/i);
      await page.locator('#docTyp').selectOption({ index: 1 });
      await page.locator('input[type=file]').first().setInputFiles(pdfFile('lead_one_doc'));
      await p.click(S.buttons.save);
      await p.expectSuccess('one document uploaded');
      await p.saveTermSheet();
      const submit = page.getByRole('button', { name: S.buttons.submit });
      if (!(await p.appears(submit, 2_000))) return 'Submit not offered with documents missing';
      await submit.click();
      await expect(page.locator(S.common.toastError).or(page.getByText(/required|upload|missing|please/i)).first(), 'lead was submitted with documents missing').toBeVisible({ timeout: 10_000 });
    });
    await check('TC-L-053 a document can be viewed and replaced', async () => {
      await p.uploadDocuments();
      const row = page.locator('main').getByRole('row').nth(1);
      await expect(row.getByRole('button', { name: /download|view/i }).first(), 'no view/download on a document').toBeVisible();
      const name = (await row.getByRole('cell').first().innerText()).trim();
      await p.click(/^\s*upload document\s*$/i);
      await page.locator('#docTyp').selectOption({ label: name }).catch(async () => page.locator('#docTyp').selectOption({ label: ` ${name} ` }));
      await page.locator('input[type=file]').first().setInputFiles(pdfFile('lead_replaced'));
      await p.click(S.buttons.save);
      await p.expectSuccess(`replaced ${name}`);
      expect(await page.locator('main').getByRole('row').filter({ hasText: name }).count(), `${name} listed twice instead of replaced`).toBe(1);
    });
    await check('TC-L-054 a document can be deleted', async () => {
      const row = page.locator('main').getByRole('row').nth(1);
      await expect(row.getByRole('button', { name: /delete|remove/i }).first(), 'no Delete on a document row').toBeVisible({ timeout: 3_000 });
    });
    await check('TC-L-061 cancelling the submit confirmation keeps Draft', async () => {
      await p.openTab(S.tabs.termSheet);
      await page.getByRole('button', { name: S.buttons.submit }).click();
      const cancel = page.getByRole('button', { name: /^\s*(cancel|no)\s*$/i }).last();
      if (!(await p.appears(cancel, 3_000))) throw new Error('no confirmation popup: Submit went through directly');
      await cancel.click();
      await p.expectStatus(L, LIFE, /draft/i);
    });
  });
});

test('Approval rules (TC-L-062, 066, 067, 068, 069, 076, 077, 078, 082, 083, 084)', async ({ browser }) => {
  await check('TC-L-062 a draft lead is not offered to approvers', async () => {
    expect(await isPendingFor(browser, 'TL', LIFE, L), 'TL can act on a draft lead').toBe(false);
  });
  await asRO(browser, async (p) => {
    await p.openForEdit(LIFE);
    await p.openTab(S.tabs.termSheet);
    if (await p.appears(p.page.getByRole('button', { name: S.buttons.submit }), 3_000)) await p.submit();
  });
  await check('TC-L-066 approver 2 cannot act before approver 1', async () => {
    expect(await isPendingFor(browser, 'PMD', LIFE, L), 'PMD can act while it is pending with TL').toBe(false);
  });
  await check('TC-L-068 user outside the hierarchy cannot act', async () => {
    expect(await isPendingFor(browser, 'CO', LIFE, L), 'CO (not in the lead chain) can act').toBe(false);
  });
  await check('TC-L-078 cancelling the reject popup keeps the lead pending', async () => {
    await asUser(browser, 'TL', async (page) => {
      const p = new LeadsPage(page);
      await p.nav(L);
      await p.clickIfVisible(/pending approvals/i);
      await p.search(LIFE);
      await p.clickAction(p.row(LIFE), /reject or send back/i, 'Reject or Send Back');
      await closePopup(page);
    });
    expect(await isPendingFor(browser, 'TL', LIFE, L), 'lead left TL after Cancel').toBe(true);
  });
  await asUser(browser, 'TL', (page) => new LeadsPage(page).decideFromList(L, LIFE, 'approve', 'Lead approved by TL (negative suite)'));
  await check('TC-L-067 an approver cannot approve twice', async () => {
    expect(await isPendingFor(browser, 'TL', LIFE, L), 'TL can still act after approving').toBe(false);
  });

  await check('TC-L-076 / 077 rejection reason required, not only spaces', async () => {
    await asUser(browser, 'PMD', async (page) => {
      const p = new LeadsPage(page);
      await p.nav(L);
      await p.clickIfVisible(/pending approvals/i);
      await p.search(LIFE);
      await p.clickAction(p.row(LIFE), /reject or send back/i, 'Reject or Send Back');
      await page.getByText(/permanent reject/i).first().click();
      await page.getByRole('button', { name: /^\s*continue\s*$/i }).click();
      await p.waitIdle();
      const reason = page.locator('textarea:visible').first();
      if (!(await p.appears(reason, 3_000))) throw new Error('no reason box: the lead was rejected without asking for a reason');
      const confirm = page.getByRole('button', { name: /^\s*(submit|confirm|reject|ok|yes)\s*$/i }).last();
      await confirm.click();
      await expect(reason, 'empty reason accepted').toBeVisible();
      await reason.fill('    ');
      await confirm.click();
      await expect(reason, 'reason of only spaces accepted').toBeVisible();
      await reason.fill('Rejected by PMD (negative suite)');
      await confirm.click();
    });
  });
  await check('TC-L-082 / 084 rejected lead leaves every approver queue', async () => {
    for (const role of ['TL', 'PMD', 'VP_VCM'] as const) {
      expect(await isPendingFor(browser, role, LIFE, L), `${role} can still act on the rejected lead`).toBe(false);
    }
  });
  await check('TC-L-069 / 083 approval history shows the approver and comment', async () => {
    await asRO(browser, async (p) => {
      await p.nav(L);
      await p.search(LIFE);
      await p.clickAction(p.row(LIFE), /^\s*view\s*$/i, 'View');
      let text = '';
      for (const tab of [/demographic/i, /documents/i, /term sheet/i, /history|approval/i]) {
        if (await p.clickIfVisible(tab).catch(() => false) || (await p.page.locator('main').getByRole('link', { name: tab }).count())) {
          await p.page.locator('main').getByRole('link', { name: tab }).first().click().catch(() => {});
          await p.waitIdle();
        }
        text += await p.page.locator('main').innerText();
      }
      expect(/ali\.said|negative suite|approved by/i.test(text), 'no approval history (approver / comment) found on the lead screens').toBe(true);
    });
  });
});

test('Protections on submitted / approved leads, list (TC-L-040, 041, 042, 043, 044, 045, 071)', async ({ browser }) => {
  await asRO(browser, async (p) => {
    const page = p.page;
    await p.nav(L);
    await p.search('TOMMY');
    const row = p.row('TOMMY');
    await check('TC-L-043 search by Institution Name', async () => { await expect(row).toBeVisible(); });
    await check('TC-L-040 approved lead cannot be edited by the creator', async () => {
      await expect(row.getByRole('button', { name: /edit/i })).toHaveCount(0);
    });
    await check('TC-L-042 submitted/approved lead cannot be deleted', async () => {
      await expect(row.getByRole('button', { name: /delete/i })).toHaveCount(0);
    });
    await check('TC-L-045 no-match search shows an empty-state message', async () => {
      await p.search(`zz-no-match-${n}`);
      await expect(page.getByText(/no (matching )?(records|data|leads|results)|not found|nothing/i).first()).toBeVisible();
    });
    await check('TC-L-044 list can be filtered by status', async () => {
      const filter = page.getByRole('combobox', { name: /status/i }).or(page.getByRole('button', { name: /filter|status/i })).first();
      await expect(filter, 'no status filter on the Leads list').toBeVisible({ timeout: 3_000 });
    });
    await check('TC-L-041 a draft lead can be deleted', async () => {
      const name = `TEST DELETE ${n}`;
      await p.create({ institution: name, contactName: 'Ali Khan', contactNumber: `03${n}789`, email: `del${n}@example.com`, stamp: n });
      await p.nav(L);
      await p.search(name);
      await p.clickAction(p.row(name), /delete lead/i, 'Delete Lead');
      await page.getByRole('button', { name: /^\s*(yes|confirm|delete|ok)\s*$/i }).last().click();
      await p.waitIdle();
      expect(await p.exists(name), 'lead still listed after Delete').toBe(false);
    });
  });
  await check('TC-L-071 an approved lead cannot be approved again', async () => {
    expect(await isPendingFor(browser, 'TL', 'TOMMY', L), 'TL can act on approved TOMMY').toBe(false);
  });
});
