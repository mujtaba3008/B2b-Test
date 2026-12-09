import { Browser, Page, test } from '@playwright/test';
import { Role, Stage } from './config/constants';
import { BasePage } from './BasePage';
import { asUser } from './utils/session';
import { actionStage, approvalPlan, env, label, roleLabel } from './utils/state';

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
  /** Module-specific way an approver acts (e.g. Leads: Accept button in the list). Default: open the item + decide(). */
  act?: (page: Page, kind: 'approve' | 'reject' | 'sendBack', comment: string) => Promise<void>;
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
        const comment = `${d.label} approved by ${name} (automation)`;
        if (d.act) return d.act(page, 'approve', comment);
        await p.openPending(d.institution, { type: d.taskType, listMenu: d.listMenu, via: d.via });
        await p.decide('approve', comment);
      }),
    );
  }
}

/** Approver at `index` rejects / sends back; then the owner must see the expected status. */
async function actAt(browser: Browser, d: StageDef, index: number, kind: 'reject' | 'sendBack') {
  const name = roleLabel(d.chain, index);
  await test.step(`${d.label}: ${name} ${kind === 'reject' ? 'rejects' : 'sends back'}`, () =>
    asUser(browser, d.chain[index], async (page) => {
      const comment = `${d.label} ${kind === 'reject' ? 'rejected' : 'sent back'} by ${name}: please correct (automation)`;
      if (d.act) return d.act(page, kind, comment);
      const p = new BasePage(page);
      await p.openPending(d.institution, { type: d.taskType, listMenu: d.listMenu, via: d.via });
      await p.decide(kind, comment);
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
}

/**
 * E2E_REJECT_EACH=TL,PMD,VP_VCM (or "all"): each listed approver rejects once, in chain order.
 * Before each rejection the chain is approved up to that approver (chain restarts at level 1 after a resubmit);
 * the maker resubmits after every rejection; at the end the whole chain approves.
 */
async function rejectEach(browser: Browser, d: StageDef, value: string): Promise<boolean> {
  const idx = value.trim().toLowerCase() === 'all'
    ? d.chain.map((_, i) => i)
    : value.split(',').map((raw) => {
        const r = raw.trim().toUpperCase();
        const i = d.chain.findIndex((c, k) => roleLabel(d.chain, k) === r || c === r);
        if (i < 0) throw new Error(`E2E_REJECT_EACH: "${raw}" is not in the ${d.stage} chain (${label(d.chain)})`);
        return i;
      });
  if (!d.resubmit) throw new Error(`E2E_REJECT_EACH needs a resubmit step; ${d.label} has none.`);
  // E2E_REJECT_DONE=1: the send backs already happened (continuing an interrupted run): only resubmit + full approval.
  const order = env('E2E_REJECT_DONE') === '1' ? [] : [...new Set(idx)].sort((a, b) => a - b);
  console.log(`  ${d.label}: reject at ${order.map((i) => roleLabel(d.chain, i)).join(', ')}, resubmitting after each`);
  // A stage with Send Back uses it (the record returns to the maker); otherwise a plain rejection.
  const kind = d.sentBackTo ? 'sendBack' : 'reject';
  // Continuing an interrupted run where the record is already back with the maker.
  if (env('E2E_START_WITH_RESUBMIT') === '1') await test.step(`${d.label}: correct and resubmit (continuing)`, d.resubmit);
  // E2E_RESUME_FROM=<role>: the record is already waiting at that role, so the first round starts there.
  const resume = (env('E2E_RESUME_FROM') ?? '').trim().toUpperCase();
  let from = resume ? Math.max(0, d.chain.findIndex((c, k) => roleLabel(d.chain, k) === resume || c === resume)) : 0;
  for (const i of order) {
    await approveAt(browser, d, Array.from({ length: i }, (_, k) => k).filter((k) => k >= from));
    from = 0;
    await actAt(browser, d, i, kind);
    await test.step(`${d.label}: correct and resubmit (after ${roleLabel(d.chain, i)} ${kind === 'sendBack' ? 'send back' : 'rejection'})`, d.resubmit);
  }
  await approveAt(browser, d, d.chain.map((_, i) => i));
  return true;
}

/**
 * Runs a stage's approval chain according to the run options.
 * Returns true if the stage completed and the flow should continue.
 */
export async function runApprovalStage(browser: Browser, d: StageDef): Promise<boolean> {
  const each = env('E2E_REJECT_EACH');
  if (each && actionStage() === d.stage) return rejectEach(browser, d, each);
  const plan = approvalPlan(d.stage, d.chain);
  console.log(`  ${d.label} chain: ${label(d.chain)}`);
  await approveAt(browser, d, plan.approve);

  if (plan.action) {
    const { kind, index } = plan.action;
    const name = roleLabel(d.chain, index);
    await actAt(browser, d, index, kind);
    const owner = kind === 'reject' ? d.rejectedTo : d.sentBackTo ?? d.rejectedTo;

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
    note(kind === 'reject'
      ? `${d.label} for "${d.institution}" was PERMANENTLY rejected by ${name}. The record is closed (status Rejected); it cannot be resubmitted.`
      : `${d.label} for "${d.institution}" was sent back by ${name}. It is now with ${owner}; correct and resubmit on the website.`);
    return false;
  }
  if (!plan.complete) {
    note(`${d.label} for "${d.institution}" stopped on purpose. Next approver on the website: ${plan.waitingFor}`);
    return false;
  }
  return true;
}
