import { Browser, test } from '@playwright/test';
import { FLOW, HIERARCHIES } from '../../shared/config/constants';
import { S } from '../../shared/config/selectors';
import { runApprovalStage } from '../../shared/approvals';
import { BasePage } from '../../shared/BasePage';
import { asUser } from '../../shared/utils/session';
import { RunState, skipMakerStep } from '../../shared/utils/state';
import { OnboardingPage } from './OnboardingPage';

/**
 * ONBOARDING module
 *   RO fills Corporate, Risk & FATCA, Directors & Key Mgmt, Committees, Documents, submits
 *   -> TL -> PMD -> CO -> CM -> status Approved
 * Needs an institution whose lead is approved.
 * Returns false when the run stopped on purpose.
 */
export async function runOnboarding(browser: Browser, run: RunState): Promise<boolean> {
  const name = run.institution;

  if (!skipMakerStep('onboarding')) {
    await test.step(`${FLOW.ONBOARDING_CREATOR} completes onboarding (TC-O-005, 044, 057, 058, 095, 103, 108)`, () =>
      asUser(browser, FLOW.ONBOARDING_CREATOR, async (page) => {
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
    rejectedTo: FLOW.ONBOARDING_CREATOR, rejectedStatus: S.status.rejected, // "Permanent Reject" TC-O-125..128, 132
    sentBackTo: FLOW.ONBOARDING_CREATOR, sentBackStatus: S.status.onboardingSentBack, // "Send Back to RO"
    resubmit: () => asUser(browser, FLOW.ONBOARDING_CREATOR, (p) => new OnboardingPage(p, run.stamp).correctAndResubmit(name)),
    restart: 'first', // TC-O-134
    // TC-O-116..119: Dashboard -> Tasks -> row (TOMMY, Onboarding) -> Approve / "Reject or Send Back".
    act: (page, kind, comment) => new BasePage(page).decideFromList('tasks', name, kind, comment, S.tasks.onboarding),
  });
  if (!done) return false;

  await test.step('Onboarding approved (TC-O-119)', () =>
    asUser(browser, FLOW.ONBOARDING_CREATOR, (p) => new BasePage(p).expectStatus(S.nav.onboarding, name, S.status.onboardingApproved)),
  );
  return true;
}
