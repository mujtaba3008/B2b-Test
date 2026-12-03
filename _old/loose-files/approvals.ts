import { Browser, test } from '@playwright/test';
import { Role, Stage } from '../config/constants';
import { BasePage } from '../pages/BasePage';
import { asUser } from '../utils/session';
import { approvalPlan, label, roleLabel } from '../utils/state';

export function note(message: string) {
  console.log(`\n>>> ${message}\n`);
  test.info().annotations.push({ type: 'stopped', description: message });
}

export interface StageDef {
  stage: Stage;
  label: string;
  chain: readonly Role[];
  institution: string;
  /** Where approvers find the item: My Tasks, or the module list (Leads). */
  via: 'tasks' | 'list';
  taskType?: RegExp;
  listMenu?: RegExp;
  /** Opens the module's list (for status checks). */
  openList: (p: BasePage) => Promise<void>;
  /** Who sees the record after a rejection / send back, and the expected status. */
  rejectedTo: Role;
  rejectedStatus: RegExp;
  sentBackTo?: Role;
  sentBackStatus?: RegExp;
  /** Maker corrects and resubmits (after reject in lead/onboarding, after send back in cp/disbursement). */
  resubmit?: () => Promise<void>;
  /** After resubmit: chain restarts from the 1st approver, or each approver acts only if they have the task. */
  restart: 'first' | 'adaptive';
  /** CP only: RO recreates, AM fills and submits again. */
  recreate?: () => Promise<void>;
}

async function approveAt(browser: Browser, d: StageDef, positions: number[], adaptive = false) {
  for (const i of positions) {
    const role = d.chain[i];
    const name = roleLabel(d.chain, i);
    await test.step(`${d.label}: ${name} approves`, () =>
      asUser(browser, role, async (page) => {
        const p = new BasePage(page);
        if (adaptive && d.via === 'tasks' && !(await p.hasTask(d.institution, d.taskType, 15_000))) {
          console.log(`  - ${name}: no pending task (already approved before the send back), skipping`);
          return;
        }
        await p.openPending(d.institution, { type: d.taskType, listMenu: d.listMenu, via: d.via });
        await p.decide('approve', `${d.label} approved by ${name} (automation)`);
      }),
    );
  }
}

/**
 * Runs a stage's approval chain according to the run options.
 * Returns true if the stage completed and the flow should continue.
 */
export async function runApprovalStage(browser: Browser, d: StageDef): Promise<boolean> {
  const plan = approvalPlan(d.stage, d.chain);
  console.log(`  ${d.label} chain: ${label(d.chain)}`);
  await approveAt(browser, d, plan.approve);

  if (plan.action) {
    const { kind, index } = plan.action;
    const name = roleLabel(d.chain, index);
    const verb = kind === 'reject' ? 'rejects' : 'sends back';
    await test.step(`${d.label}: ${name} ${verb}`, () =>
      asUser(browser, d.chain[index], async (page) => {
        const p = new BasePage(page);
        await p.openPending(d.institution, { type: d.taskType, listMenu: d.listMenu, via: d.via });
        await p.decide(kind, `${d.label} ${kind === 'reject' ? 'rejected' : 'sent back'} by ${name}: please correct (automation)`);
      }),
    );
    const owner = kind === 'reject' ? d.rejectedTo : d.sentBackTo ?? d.rejectedTo;
    const status = kind === 'reject' ? d.rejectedStatus : d.sentBackStatus ?? d.rejectedStatus;
    await test.step(`${d.label}: ${owner} sees status ${status.source}`, () =>
      asUser(browser, owner, (page) => {
        const p = new BasePage(page);
        return p.expectStatus(() => d.openList(p), d.institution, status);
      }),
    );

    if (kind === 'reject' && plan.recreate && d.recreate) {
      await test.step(`${d.label}: recreate after rejection`, d.recreate);
      await approveAt(browser, d, d.chain.map((_, i) => i));
      return true;
    }
    if (plan.resubmit && d.resubmit) {
      await test.step(`${d.label}: correct and resubmit`, d.resubmit);
      await approveAt(browser, d, d.chain.map((_, i) => i), d.restart === 'adaptive');
      return true;
    }
    note(`${d.label} for "${d.institution}" was ${kind === 'reject' ? 'rejected' : 'sent back'} by ${name}. It is now with ${owner}; continue on the website.`);
    return false;
  }
  if (!plan.complete) {
    note(`${d.label} for "${d.institution}" stopped on purpose. Next approver on the website: ${plan.waitingFor}`);
    return false;
  }
  return true;
}
