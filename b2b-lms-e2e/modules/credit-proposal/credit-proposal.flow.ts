import { Browser, Page, test } from '@playwright/test';
import { FLOW, HIERARCHIES } from '../../shared/config/constants';
import { S } from '../../shared/config/selectors';
import { runApprovalStage } from '../../shared/approvals';
import { BasePage } from '../../shared/BasePage';
import { asUser } from '../../shared/utils/session';
import { RunState, skipMakerStep } from '../../shared/utils/state';
import { CreditProposalPage } from './CreditProposalPage';

/**
 * CREDIT PROPOSAL module
 *   RO opens the CP from Credit List, fills the 23 sections, submits
 *   -> TL -> PMD -> CO -> CM -> VP_VCM -> CRCO -> status Approved
 * Needs an institution whose onboarding is approved.
 * Returns false when the run stopped on purpose.
 */
export async function runCreditProposal(browser: Browser, run: RunState): Promise<boolean> {
  const name = run.institution;
  const cp = (p: Page) => new CreditProposalPage(p);

  if (!skipMakerStep('cp')) {
    await test.step(`${FLOW.CP_MAKER} fills and submits the CP (LST-02, LST-06, DBC-07, SUB-01)`, () =>
      asUser(browser, FLOW.CP_MAKER, async (page) => {
        await cp(page).expectStatus(() => cp(page).openCreditList(), name, S.status.cpInitiated);
        await cp(page).fillAndSubmit(name);
      }),
    );
  }

  const done = await runApprovalStage(browser, {
    stage: 'cp', label: 'Credit proposal', institution: name, via: 'tasks', taskType: S.tasks.cp,
    chain: HIERARCHIES.CP,
    openList: (p) => new CreditProposalPage(p.page).openCreditList(),
    rejectedTo: FLOW.CP_MAKER, rejectedStatus: S.status.rejected, // rejection ends the CP (status Rejected)
    sentBackTo: FLOW.CP_MAKER, sentBackStatus: S.status.cpSentBack, // send back returns to RO
    resubmit: () => asUser(browser, FLOW.CP_MAKER, (p) => cp(p).correctAndResubmit(name)), // SBK-03, 04
    restart: 'first', // confirmed by the business (02-Dec-2026): after resubmit the CP starts again at TL
    // Dashboard -> Tasks -> row (institution, Credit Proposal) -> Approve / "Reject or Send Back" (same UI as onboarding).
    act: (page, kind, comment) => new BasePage(page).decideFromList('tasks', name, kind, comment, S.tasks.cp),
    recreate: async () => {
      await asUser(browser, FLOW.CP_RECREATOR, (p) => cp(p).recreate(name)); // REJ-05
      await asUser(browser, FLOW.CP_MAKER, (p) => cp(p).fillAndSubmit(name)); // REJ-09
    },
  });
  if (!done) return false;

  await test.step('CP approved (APR-02)', () =>
    asUser(browser, FLOW.CP_MAKER, (p) => cp(p).expectStatus(() => cp(p).openCreditList(), name, S.status.cpApproved)),
  );
  return true;
}
