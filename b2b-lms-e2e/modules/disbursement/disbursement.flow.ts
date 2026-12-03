import { Browser, Page, test } from '@playwright/test';
import { FLOW, HIERARCHIES } from '../../shared/config/constants';
import { S } from '../../shared/config/selectors';
import { runApprovalStage } from '../../shared/approvals';
import { BasePage } from '../../shared/BasePage';
import { asUser } from '../../shared/utils/session';
import { RunState, skipMakerStep } from '../../shared/utils/state';
import { DisbursementPage } from './DisbursementPage';
import { MonitoringPage } from '../monitoring/MonitoringPage';

/**
 * DISBURSEMENT module
 *   RO submits a new disbursement request
 *   -> TL -> PMD -> COO -> AVP -> VP_VCM -> CRCO -> CEO -> status Disbursed
 * Needs an institution whose FOL is approved.
 * Returns false when the run stopped on purpose.
 */
export async function runDisbursement(browser: Browser, run: RunState): Promise<boolean> {
  const name = run.institution;
  const disb = (p: Page) => new DisbursementPage(p);

  if (!process.env.E2E_SKIP_MONITORING) {
    await test.step('RO adds agreed action plans in Monitoring (before disbursement)', () =>
      asUser(browser, FLOW.DISBURSEMENT_INITIATOR, (p) => new MonitoringPage(p).addActionPlans(name)),
    );
  }
  if (process.env.E2E_ONLY_MONITORING) return false;

  if (!skipMakerStep('disbursement')) {
    await test.step(`${FLOW.DISBURSEMENT_INITIATOR} submits a disbursement request (TC-DSB-001)`, () =>
      asUser(browser, FLOW.DISBURSEMENT_INITIATOR, (p) => disb(p).initiate(name)),
    );
  }

  const done = await runApprovalStage(browser, {
    stage: 'disbursement', label: 'Disbursement', institution: name, via: 'tasks', taskType: S.tasks.disbursement,
    listMenu: S.nav.disbursement, chain: HIERARCHIES.DISBURSEMENT, // TC-DSB-012
    openList: (p) => disb(p.page).openList(),
    rejectedTo: FLOW.DISBURSEMENT_INITIATOR, rejectedStatus: S.status.rejected, // TC-DSB-022..026
    sentBackTo: FLOW.DISBURSEMENT_INITIATOR, sentBackStatus: S.status.disbReturned, // TC-DSB-027
    resubmit: () => asUser(browser, FLOW.DISBURSEMENT_INITIATOR, (p) => disb(p).correctAndResubmit(name)),
    restart: 'first', // same rule as CP (assumed)
    act: async (page, kind, comment) => {
      // AVP (CAD) answers the CAD checklist first; without it Approve / Send Back do nothing on the site.
      if (comment.includes(" AVP")) await disb(page).cadChecklist(name);
      await new BasePage(page).decideFromList('tasks', name, kind, comment, S.tasks.disbursement);
    },
  });
  if (!done) return false;

  await test.step('Disbursement approved (TC-DSB-019)', () =>
    asUser(browser, FLOW.DISBURSEMENT_INITIATOR, (p) => disb(p).expectStatus(() => disb(p).openList(), name, S.status.disbursed)),
  );
  return true;
}
