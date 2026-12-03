import { test } from '@playwright/test';
import { FINANCING_TYPE, Stage } from '../shared/config/constants';
import { STAGE_TIMEOUT } from '../shared/moduleTest';
import { describeRun, getRunState, shouldRun, validateRunOptions } from '../shared/utils/state';
import { runCreditProposal } from '../modules/credit-proposal/credit-proposal.flow';
import { runDisbursement } from '../modules/disbursement/disbursement.flow';
import { runFol } from '../modules/fol/fol.flow';
import { runLeads } from '../modules/leads/leads.flow';
import { runOnboarding } from '../modules/onboarding/onboarding.flow';

/**
 * Full business flow for ONE institution (new or existing):
 *   Lead -> Onboarding -> Credit Proposal -> FOL -> Disbursement
 * Each module's steps live in modules/<name>/<name>.flow.ts.
 * Stop anywhere with STOP_AT (see README "Stop at a step").
 */
validateRunOptions();
const run = getRunState();
const name = run.institution;

test.describe.configure({ mode: 'serial' });

test.describe('B2B LMS end-to-end: Lead -> Onboarding -> CP -> FOL -> Disbursement', () => {
  /** Set when a module stops on purpose (partial / rejected / sent back / STOP_AT); later modules are skipped. */
  let stoppedEarly = false;

  test.beforeAll(() => {
    console.log(`\n=== E2E run for "${name}" (financing: ${FINANCING_TYPE}) | ${describeRun()} ===`);
    console.log(`Continue later with: $env:E2E_INSTITUTION="${name}"; npm run <next module>\n`);
  });

  const modules: Array<[Stage, string, typeof runLeads]> = [
    ['lead', '1. Lead: create, documents, term sheet, submit, approve', runLeads],
    ['onboarding', '2. Onboarding: all tabs, submit, approve', runOnboarding],
    ['cp', '3. Credit proposal: RO fills 23 sections, submit, approve', runCreditProposal],
    ['fol', `4. FOL (${FINANCING_TYPE.toLowerCase()} flow)`, runFol],
    ['disbursement', '5. Disbursement: request, 7-level approval', runDisbursement],
  ];

  for (const [stage, title, runModule] of modules) {
    test(title, async ({ browser }) => {
      test.skip(!shouldRun(stage) || stoppedEarly, 'outside the selected stages');
      test.setTimeout(STAGE_TIMEOUT);
      if (!(await runModule(browser, run))) stoppedEarly = true;
    });
  }
});
