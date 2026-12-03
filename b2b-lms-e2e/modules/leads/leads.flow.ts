import { Browser, test } from '@playwright/test';
import { FLOW, HIERARCHIES, LEAD_VIA_API } from '../../shared/config/constants';
import { S } from '../../shared/config/selectors';
import { runApprovalStage } from '../../shared/approvals';
import { BasePage } from '../../shared/BasePage';
import { asUser } from '../../shared/utils/session';
import { RunState, saveRunState, skipMakerStep } from '../../shared/utils/state';
import { ApiClient } from './LeadsApi';
import { LeadsPage } from './LeadsPage';

/**
 * LEADS module
 *   RO creates the lead, uploads documents, saves the term sheet, submits
 *   -> TL -> PMD -> VP_VCM -> RO (final approval) -> status Approved
 * Returns false when the run stopped on purpose (partial approval, rejection, ...).
 */
export async function runLeads(browser: Browser, run: RunState): Promise<boolean> {
  const name = run.institution;

  if (LEAD_VIA_API) {
    const api = new ApiClient();
    try {
      run.leadId = await api.createApprovedLead(run);
      saveRunState(run);
    } finally {
      await api.dispose();
    }
    return true;
  }

  if (!skipMakerStep('lead')) {
    await test.step(`${FLOW.LEAD_CREATOR} creates and submits the lead (TC-L-004, 047, 055, 058)`, () =>
      asUser(browser, FLOW.LEAD_CREATOR, async (page) => {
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
    rejectedTo: FLOW.LEAD_CREATOR, rejectedStatus: S.status.rejected, // "Permanent Reject" (TC-L-072, 079)
    sentBackTo: FLOW.LEAD_CREATOR, sentBackStatus: S.status.leadSentBack, // "Send Back to RO"
    resubmit: () => asUser(browser, FLOW.LEAD_CREATOR, (p) => new LeadsPage(p).correctAndResubmit(run)), // TC-L-080, 081
    restart: 'first',
    // TC-L-063..070: Leads list -> Pending Approvals -> Accept / "Reject or Send Back" (RO final: "Cancel / Reject")
    act: (page, kind, comment) => new LeadsPage(page).decideFromList(S.nav.leads, name, kind, comment),
  });
  if (!done) return false;

  await test.step('Lead approved (TC-L-070)', () =>
    asUser(browser, FLOW.LEAD_CREATOR, (p) => new BasePage(p).expectStatus(S.nav.leads, name, S.status.leadApproved)),
  );
  return true;
}
