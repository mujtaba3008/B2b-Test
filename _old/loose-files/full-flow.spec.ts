import { Browser, test } from '@playwright/test';
import { FINANCING_TYPE, FLOW, FolStep, HIERARCHIES, LEAD_VIA_API, Role } from '../src/config/constants';
import { S } from '../src/config/selectors';
import { note, runApprovalStage } from '../src/flows/approvals';
import { BasePage } from '../src/pages/BasePage';
import { CreditProposalPage } from '../src/pages/CreditProposalPage';
import { DisbursementPage } from '../src/pages/DisbursementPage';
import { FolPage } from '../src/pages/FolPage';
import { LeadsPage } from '../src/pages/LeadsPage';
import { OnboardingPage } from '../src/pages/OnboardingPage';
import { ApiClient } from '../src/utils/ApiClient';
import { asUser } from '../src/utils/session';
import {
  describeRun, folBranch, folStepMode, getRunState, saveRunState, shouldRun, skipMakerStep, validateRunOptions,
} from '../src/utils/state';

/**
 * Business flow for ONE institution (new or existing), built from the module test cases:
 *   Lead -> Onboarding -> Credit Proposal -> FOL -> Disbursement
 * Run options: see README ("Run options").
 */
validateRunOptions();
const run = getRunState();
const name = run.institution;
const STAGE_TIMEOUT = 30 * 60_000;

const as = <T>(browser: Browser, role: Role, fn: (page: import('@playwright/test').Page) => Promise<T>) => asUser(browser, role, fn);

test.describe.configure({ mode: 'serial' });

test.describe('B2B LMS end-to-end: Lead -> Onboarding -> CP -> FOL -> Disbursement', () => {
  /** Set when a stage stops on purpose (partial / rejected / sent back); later stages are skipped. */
  let stoppedEarly = false;

  test.beforeAll(() => {
    console.log(`\n=== E2E run for "${name}" (financing: ${FINANCING_TYPE}) | ${describeRun()} ===`);
    console.log(`Resume later with: E2E_INSTITUTION="${name}" E2E_START_AT=<stage>\n`);
  });

  // ------------------------------------------------------------------ 1. LEAD
  test('1. Lead: create, documents, term sheet, submit, approve', async ({ browser }) => {
    test.skip(!shouldRun('lead') || stoppedEarly, 'outside the selected stages');
    test.setTimeout(STAGE_TIMEOUT);

    if (LEAD_VIA_API) {
      const api = new ApiClient();
      try {
        run.leadId = await api.createApprovedLead(run);
        saveRunState(run);
      } finally {
        await api.dispose();
      }
      return;
    }
    if (!skipMakerStep('lead')) {
      await test.step(`${FLOW.LEAD_CREATOR} creates and submits the lead (TC-L-004, 047, 055, 058)`, () =>
        as(browser, FLOW.LEAD_CREATOR, async (page) => {
          const leads = new LeadsPage(page);
          await leads.createAndSubmit(run);
          await leads.expectStatus(S.nav.leads, name, S.status.leadSubmitted);
        }),
      );
    }
    const done = await runApprovalStage(browser, {
      stage: 'lead', label: 'Lead', institution: name, via: 'list', listMenu: S.nav.leads,
      chain: [...HIERARCHIES.LEADS, FLOW.LEAD_FINAL_APPROVER], // TC-L-063..065 + TC-L-070
      openList: (p) => p.nav(S.nav.leads),
      rejectedTo: FLOW.LEAD_CREATOR, rejectedStatus: S.status.rejected, // TC-L-072, 079
      resubmit: () => as(browser, FLOW.LEAD_CREATOR, (p) => new LeadsPage(p).correctAndResubmit(run)), // TC-L-080, 081
      restart: 'first',
    });
    if (!done) return void (stoppedEarly = true);
    await test.step('Lead approved (TC-L-070)', () =>
      as(browser, FLOW.LEAD_CREATOR, (p) => new BasePage(p).expectStatus(S.nav.leads, name, S.status.leadApproved)),
    );
  });

  // ------------------------------------------------------------------ 2. ONBOARDING
  test('2. Onboarding: all tabs, submit, approve', async ({ browser }) => {
    test.skip(!shouldRun('onboarding') || stoppedEarly, 'outside the selected stages');
    test.setTimeout(STAGE_TIMEOUT);

    if (!skipMakerStep('onboarding')) {
      await test.step(`${FLOW.ONBOARDING_CREATOR} completes onboarding (TC-O-005, 044, 057, 058, 095, 103, 108)`, () =>
        as(browser, FLOW.ONBOARDING_CREATOR, async (page) => {
          const ob = new OnboardingPage(page, run.stamp);
          await ob.completeAndSubmit(name);
          await ob.expectStatus(S.nav.onboarding, name, S.status.onboardingSubmitted);
        }),
      );
    }
    const done = await runApprovalStage(browser, {
      stage: 'onboarding', label: 'Onboarding', institution: name, via: 'tasks', taskType: S.tasks.onboarding,
      listMenu: S.nav.onboarding, chain: HIERARCHIES.ONBOARDING, // TC-O-116..119
      openList: (p) => p.nav(S.nav.onboarding),
      rejectedTo: FLOW.ONBOARDING_CREATOR, rejectedStatus: S.status.rejected, // TC-O-125..128, 132
      resubmit: () => as(browser, FLOW.ONBOARDING_CREATOR, (p) => new OnboardingPage(p, run.stamp).correctAndResubmit(name)),
      restart: 'first', // TC-O-134
    });
    if (!done) return void (stoppedEarly = true);
    await test.step('Onboarding approved (TC-O-119)', () =>
      as(browser, FLOW.ONBOARDING_CREATOR, (p) => new BasePage(p).expectStatus(S.nav.onboarding, name, S.status.onboardingApproved)),
    );
  });

  // ------------------------------------------------------------------ 3. CREDIT PROPOSAL
  test('3. Credit proposal: RO fills 23 sections, submit, approve', async ({ browser }) => {
    test.skip(!shouldRun('cp') || stoppedEarly, 'outside the selected stages');
    test.setTimeout(STAGE_TIMEOUT);
    const cp = (p: import('@playwright/test').Page) => new CreditProposalPage(p);

    if (!skipMakerStep('cp')) {
      await test.step(`${FLOW.CP_MAKER} fills and submits the CP (LST-02, LST-06, DBC-07, SUB-01)`, () =>
        as(browser, FLOW.CP_MAKER, async (page) => {
          await cp(page).expectStatus(() => cp(page).openCreditList(), name, S.status.cpInitiated);
          await cp(page).fillAndSubmit(name);
        }),
      );
    }
    const done = await runApprovalStage(browser, {
      stage: 'cp', label: 'Credit proposal', institution: name, via: 'tasks', taskType: S.tasks.cp,
      chain: HIERARCHIES.CP,
      openList: (p) => new CreditProposalPage(p.page).openCreditList(),
      rejectedTo: FLOW.CP_MAKER, rejectedStatus: S.status.rejected, // confirmed: rejection ends the CP (status Rejected)
      sentBackTo: FLOW.CP_MAKER, sentBackStatus: S.status.cpSentBack, // confirmed: send back returns to RO
      resubmit: () => as(browser, FLOW.CP_MAKER, (p) => cp(p).correctAndResubmit(name)), // SBK-03, 04
      restart: 'adaptive', // after resubmit: restart level not confirmed; works either way
      recreate: async () => {
        await as(browser, FLOW.CP_RECREATOR, (p) => cp(p).recreate(name)); // REJ-05
        await as(browser, FLOW.CP_MAKER, (p) => cp(p).fillAndSubmit(name)); // REJ-09
      },
    });
    if (!done) return void (stoppedEarly = true);
    await test.step('CP approved (APR-02)', () =>
      as(browser, FLOW.CP_MAKER, (p) => cp(p).expectStatus(() => cp(p).openCreditList(), name, S.status.cpApproved)),
    );
  });

  // ------------------------------------------------------------------ 4. FOL
  test(`4. FOL (${FINANCING_TYPE.toLowerCase()} flow)`, async ({ browser }) => {
    test.skip(!shouldRun('fol') || stoppedEarly, 'outside the selected stages');
    test.setTimeout(STAGE_TIMEOUT);
    const { FOL_AM: AM, FOL_RO: RO, FOL_VCM: VCM, SAC } = FLOW;
    const fol = (p: import('@playwright/test').Page) => new FolPage(p);
    const stop = (msg: string) => { note(`FOL for "${name}": ${msg}`); stoppedEarly = true; return 'stop' as const; };

    const steps: Array<[FolStep, string, () => Promise<void | 'stop'>]> = [
      ['am-upload-draft', 'AM uploads FOL draft (TC-FOL-011)', () => as(browser, AM, (p) => fol(p).amUploadDraft(name))],
      ['ro-draft-review', `RO draft review: ${folBranch('E2E_FOL_DRAFT_REVIEW')} (TC-FOL-021/025)`, async () => {
        const mode = folBranch('E2E_FOL_DRAFT_REVIEW');
        if (mode === 'approve') return as(browser, RO, (p) => fol(p).roApproveDraft(name));
        await as(browser, RO, (p) => fol(p).roRecommendDraft(name));
        if (mode === 'recommend') return stop('RO sent a recommendation; it is waiting with the VCM (Client Recommendation).');
        if (mode === 'recommend-vcm-reject') {
          await as(browser, VCM, (p) => fol(p).vcmRejectRecommendation(name)); // TC-FOL-035
          return stop('VCM rejected the recommendation. Check the letter on the website.');
        }
        await as(browser, VCM, (p) => fol(p).vcmApproveRecommendation(name)); // TC-FOL-034, 088
      }],
      ['am-print', 'AM prints the offer letter (TC-FOL-036)', () => as(browser, AM, (p) => fol(p).amPrint(name))],
      ['am-upload-printed', 'AM uploads printed copy (TC-FOL-038)', () => as(browser, AM, (p) => fol(p).amUploadPrinted(name))],
      ['ro-accepted-copy', 'RO uploads accepted copy (TC-FOL-042)', () => as(browser, RO, (p) => fol(p).roUploadAcceptedCopy(name))],
      ['am-financing-docs', 'AM uploads financing documents (TC-FOL-047)', () => as(browser, AM, (p) => fol(p).amUploadFinancingDocs(name))],
      ['sac-review', `SAC review: ${folBranch('E2E_FOL_SAC')} (TC-FOL-054/055)`, async () => {
        if (FINANCING_TYPE !== 'ISLAMIC') return; // TC-FOL-087: SAC skipped
        const mode = folBranch('E2E_FOL_SAC');
        if (mode === 'approve') return as(browser, SAC, (p) => fol(p).sacApproveAll(name));
        await as(browser, SAC, (p) => fol(p).sacRejectOne(name));
        if (mode === 'reject') return stop('SAC rejected an Islamic document; it is back with the AM.');
        await as(browser, AM, (p) => fol(p).amReuploadReturned(name)); // TC-FOL-089
        await as(browser, SAC, (p) => fol(p).sacApproveAll(name));
      }],
      ['ro-financing-review', `RO financing review: ${folBranch('E2E_FOL_RO_DOCS')} (TC-FOL-058/059)`, async () => {
        const mode = folBranch('E2E_FOL_RO_DOCS');
        if (mode === 'approve') return as(browser, RO, (p) => fol(p).roApproveAll(name));
        await as(browser, RO, (p) => fol(p).roRecommendOne(name));
        if (mode === 'recommend') return stop('RO returned a financing document; it is with the AM (RO Recommendation - Pending AM).');
        await as(browser, AM, (p) => fol(p).amReuploadReturned(name)); // TC-FOL-060
        await as(browser, RO, (p) => fol(p).roApproveAll(name));
      }],
      ['am-signed-copies', 'AM uploads signed copies (TC-FOL-061/062/065)', () => as(browser, AM, (p) => fol(p).amUploadSignedCopies(name))],
      ['am-cp-docs', 'AM uploads CP documents (TC-FOL-071/072)', () => as(browser, AM, (p) => fol(p).amUploadCpDocs(name))],
      ['am-legal-opinion', 'AM submits legal opinion (TC-FOL-077)', () => as(browser, AM, (p) => fol(p).amLegalOpinion(name))],
    ];

    for (const [id, title, action] of steps) {
      const mode = folStepMode(id);
      if (mode === 'skip') continue;
      const result = await test.step(title, action);
      if (result === 'stop') return;
      if (mode === 'run-then-stop') {
        stop(`stopped on purpose after step "${id}". Continue on the website.`);
        return;
      }
    }
  });

  // ------------------------------------------------------------------ 5. DISBURSEMENT
  test('5. Disbursement: request, 7-level approval', async ({ browser }) => {
    test.skip(!shouldRun('disbursement') || stoppedEarly, 'outside the selected stages');
    test.setTimeout(STAGE_TIMEOUT);
    const disb = (p: import('@playwright/test').Page) => new DisbursementPage(p);

    if (!skipMakerStep('disbursement')) {
      await test.step(`${FLOW.DISBURSEMENT_INITIATOR} submits a disbursement request (TC-DSB-001)`, () =>
        as(browser, FLOW.DISBURSEMENT_INITIATOR, (p) => disb(p).initiate(name)),
      );
    }
    const done = await runApprovalStage(browser, {
      stage: 'disbursement', label: 'Disbursement', institution: name, via: 'tasks', taskType: S.tasks.disbursement,
      listMenu: S.nav.disbursement, chain: HIERARCHIES.DISBURSEMENT, // TC-DSB-012
      openList: (p) => disb(p.page).openList(),
      rejectedTo: FLOW.DISBURSEMENT_INITIATOR, rejectedStatus: S.status.rejected, // TC-DSB-022..026
      sentBackTo: FLOW.DISBURSEMENT_INITIATOR, sentBackStatus: S.status.disbReturned, // TC-DSB-027
      resubmit: () => as(browser, FLOW.DISBURSEMENT_INITIATOR, (p) => disb(p).correctAndResubmit(name)),
      restart: 'adaptive', // TC-DSB-027: "restarts from the correct stage" (rule not confirmed)
    });
    if (!done) return void (stoppedEarly = true);
    await test.step('Disbursement approved (TC-DSB-019)', () =>
      as(browser, FLOW.DISBURSEMENT_INITIATOR, (p) => new BasePage(p).expectStatus(S.nav.disbursement, name, S.status.disbursed)),
    );
  });
});
