import fs from 'fs';
import path from 'path';
import { FLOW, FOL_BRANCHES, FOL_STEPS, FolStep, HIERARCHIES, LEAD_VIA_API, Role, STAGES, Stage, USERS } from '../config/constants';

export interface RunState {
  institution: string;
  contactName: string;
  contactNumber: string;
  email: string;
  stamp: string;
  leadId?: number;
}

const STATE_FILE = path.join(process.cwd(), '.e2e-state.json');
export const env = (k: string) => process.env[k]?.trim() || undefined;

/**
 * One institution per run. Without E2E_INSTITUTION a new random name is used.
 * For an existing institution: E2E_INSTITUTION="..." E2E_START_AT=<stage>
 */
export function getRunState(): RunState {
  const stamp = process.env.E2E_RUN_ID ?? String(Date.now());
  const state: RunState = {
    institution: env('E2E_INSTITUTION') ?? `Auto Inst ${stamp}`,
    contactName: 'Ali Khan',
    contactNumber: `03${stamp.slice(-9)}`, // 11 digits starting 03 (TC-L-026/028)
    email: `auto${stamp}@example.com`,
    stamp,
  };
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));
  return state;
}

export function saveRunState(state: RunState) {
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));
}

/** Institution used by the previous run (read before this run overwrites the file). */
export function lastInstitution(): string | undefined {
  try {
    return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')).institution || undefined;
  } catch {
    return undefined;
  }
}

// ---------------------------------------------------------------- STOP_AT (simple stop option)
const STAGE_ALIASES: Record<string, Stage> = {
  lead: 'lead', leads: 'lead',
  onboarding: 'onboarding',
  cp: 'cp', credit: 'cp', 'credit-proposal': 'cp', creditproposal: 'cp',
  fol: 'fol',
  disbursement: 'disbursement', disb: 'disbursement',
};
export function parseStage(value: string): Stage {
  const s = STAGE_ALIASES[value.trim().toLowerCase().replace(/[\s_]+/g, '-')];
  if (!s) throw new Error(`"${value}" is not a module. Use one of: leads, onboarding, cp, fol, disbursement`);
  return s;
}
const STAGE_CHAINS: Record<Exclude<Stage, 'fol'>, readonly Role[]> = {
  lead: [...HIERARCHIES.LEADS, FLOW.LEAD_FINAL_APPROVER],
  onboarding: HIERARCHIES.ONBOARDING,
  cp: HIERARCHIES.CP,
  disbursement: HIERARCHIES.DISBURSEMENT,
};

/**
 * One simple option instead of several E2E_* variables:
 *   STOP_AT=cp                -> run up to the end of the credit proposal module, then stop
 *   STOP_AT=cp:submit         -> maker submits the CP, nobody approves
 *   STOP_AT=cp:CO             -> approvals up to and including CO, then stop
 *   STOP_AT=fol:am-print      -> FOL runs up to and including that step
 * Called from playwright.config.ts, so a mistake is reported before the browser opens.
 */
export function applyStopAt() {
  const raw = env('STOP_AT');
  if (!raw || process.env.E2E_STOP_AT_STAGE) return; // already applied (worker processes inherit it)
  const [mod, point] = raw.split(':').map((s) => s.trim());
  const stage = parseStage(mod);
  const set = (k: string, v: string) => {
    if (env(k) && env(k)!.toLowerCase() !== v.toLowerCase()) throw new Error(`STOP_AT=${raw} conflicts with ${k}=${env(k)}. Use one or the other.`);
    process.env[k] = v;
  };
  set('E2E_STOP_AFTER', stage);
  if (point) {
    if (stage === 'fol') {
      if (!(FOL_STEPS as readonly string[]).includes(point)) throw new Error(`STOP_AT=${raw}: FOL step must be one of: ${FOL_STEPS.join(', ')}`);
      set('E2E_FOL_STOP_AFTER', point);
    } else if (/^submit(ted)?$/i.test(point)) {
      set('E2E_NO_APPROVAL', '1');
    } else {
      const role = point.toUpperCase();
      const chain = STAGE_CHAINS[stage];
      if (!chain.includes(role.split('#')[0] as Role)) {
        throw new Error(`STOP_AT=${raw}: "${point}" is not in the ${stage} approval chain (${label(chain)}). Use a role from it, or "submit".`);
      }
      set('E2E_APPROVE_UNTIL', role);
    }
  }
  process.env.E2E_STOP_AT_STAGE = stage;
}

// ---------------------------------------------------------------- stages
function stageIndex(envVar: string, fallback: Stage): number {
  const value = (env(envVar) ?? fallback).toLowerCase() as Stage;
  const idx = STAGES.indexOf(value);
  if (idx < 0) throw new Error(`${envVar} must be one of: ${STAGES.join(', ')} (got "${value}")`);
  return idx;
}
const isStartStage = (s: Stage) => STAGES.indexOf(s) === stageIndex('E2E_START_AT', 'lead');

/** The stage where approval options (reject, send back, approve-until…) apply. */
export function actionStage(): Stage | undefined {
  const v = (env('E2E_ACTION_AT') ?? env('E2E_STOP_AFTER'))?.toLowerCase();
  return v as Stage | undefined;
}
const isActionStage = (s: Stage) => actionStage() === s;

/** Stage runs if it is between E2E_START_AT and E2E_STOP_AFTER (inclusive). */
export function shouldRun(stage: Stage): boolean {
  const i = STAGES.indexOf(stage);
  return i >= stageIndex('E2E_START_AT', 'lead') && i <= stageIndex('E2E_STOP_AFTER', 'disbursement');
}

/** Existing institution already mid-approval: skip the maker step in the first stage. */
export function skipMakerStep(stage: Stage): boolean {
  return isStartStage(stage) && !!env('E2E_RESUME_FROM');
}

// ---------------------------------------------------------------- roles in chains
/** "TL" = first TL in the chain, "TL#2" = second one (if a role ever repeats). */
function refIndex(key: string, chain: readonly Role[], stage: Stage): number {
  const raw = env(key)!.toUpperCase();
  const m = raw.match(/^([A-Z_]+)(?:#(\d+))?$/);
  if (!m) throw new Error(`${key}="${raw}" is not a role (examples: TL, CM, RMDH)`);
  const [, role, nth] = m;
  let seen = 0;
  for (let i = 0; i < chain.length; i++) {
    if (chain[i] === role && ++seen === Number(nth ?? 1)) return i;
  }
  throw new Error(`${key}="${raw}" is not in the ${stage} chain: ${label(chain)}`);
}

/** Human label of a chain, numbering repeated roles. */
export function label(chain: readonly Role[]): string {
  return chain.map((r, i) => roleLabel(chain, i)).join(' -> ');
}
export function roleLabel(chain: readonly Role[], i: number): string {
  const n = chain.slice(0, i + 1).filter((r) => r === chain[i]).length;
  const total = chain.filter((r) => r === chain[i]).length;
  return total > 1 ? `${chain[i]}#${n}` : chain[i];
}
const who = (chain: readonly Role[], i: number) => (i < chain.length ? `${roleLabel(chain, i)} (${USERS[chain[i]]})` : undefined);

// ---------------------------------------------------------------- validation
const SEND_BACK_STAGES: Stage[] = ['lead', 'onboarding', 'cp', 'disbursement']; // site: Lead Action "Send Back to RO"; SBK-01, TC-DSB-027
const RESUBMIT_ON_REJECT: Stage[] = ['lead', 'onboarding']; // TC-L-081, TC-O-134

/** Fails fast with a clear message when the run options don't fit together. */
export function validateRunOptions() {
  const start = env('E2E_START_AT')?.toLowerCase() ?? 'lead';
  const stop = env('E2E_STOP_AFTER')?.toLowerCase() ?? 'disbursement';
  stageIndex('E2E_START_AT', 'lead');
  if (stageIndex('E2E_START_AT', 'lead') > stageIndex('E2E_STOP_AFTER', 'disbursement')) {
    throw new Error('E2E_START_AT is after E2E_STOP_AFTER: nothing to run.');
  }
  if (start !== 'lead' && !env('E2E_INSTITUTION')) {
    throw new Error(`E2E_START_AT=${start} works on an existing institution: set E2E_INSTITUTION to its exact name.`);
  }
  if (env('E2E_RESUME_FROM') && start === 'fol') throw new Error(`For FOL use E2E_FOL_RESUME_FROM = one of: ${FOL_STEPS.join(', ')}`);

  const endings = ['E2E_APPROVE_UNTIL', 'E2E_REJECT_BY', 'E2E_SEND_BACK_BY', 'E2E_REJECT_EACH'].filter((k) => env(k));
  if (env('E2E_NO_APPROVAL') === '1') endings.push('E2E_NO_APPROVAL');
  const extras = ['E2E_RESUBMIT', 'E2E_RECREATE'].filter((k) => env(k) === '1');
  if (endings.length > 1) throw new Error(`Use only one of ${endings.join(', ')}.`);

  if (endings.length || extras.length) {
    const at = actionStage();
    if (!at) throw new Error(`${[...endings, ...extras].join(' / ')} need E2E_STOP_AFTER or E2E_ACTION_AT (which module to act in).`);
    if (!STAGES.includes(at)) throw new Error(`E2E_ACTION_AT must be one of: ${STAGES.join(', ')}`);
    if (!shouldRun(at)) throw new Error(`E2E_ACTION_AT=${at} is outside E2E_START_AT..E2E_STOP_AFTER (${start}..${stop}).`);
    if (at === 'fol') {
      throw new Error('FOL has steps, not an approval hierarchy. Use E2E_FOL_DRAFT_REVIEW / E2E_FOL_SAC / E2E_FOL_RO_DOCS / E2E_FOL_STOP_AFTER.');
    }
    if (env('E2E_SEND_BACK_BY') && !SEND_BACK_STAGES.includes(at)) {
      throw new Error(`Send Back exists only in ${SEND_BACK_STAGES.join(' and ')} (per the test cases). In ${at} use E2E_REJECT_BY.`);
    }
    if (env('E2E_RESUBMIT') === '1') {
      const ok = (env('E2E_REJECT_BY') && RESUBMIT_ON_REJECT.includes(at)) || (env('E2E_SEND_BACK_BY') && SEND_BACK_STAGES.includes(at));
      if (!ok) {
        throw new Error(
          `E2E_RESUBMIT works with E2E_REJECT_BY in lead/onboarding, or E2E_SEND_BACK_BY in cp/disbursement. ` +
          `A rejected CP is recreated instead (E2E_RECREATE=1); a rejected disbursement ends the workflow.`,
        );
      }
    }
    if (env('E2E_RECREATE') === '1' && !(at === 'cp' && env('E2E_REJECT_BY'))) {
      throw new Error('E2E_RECREATE=1 works only with E2E_REJECT_BY on the credit proposal (REJ-04/05).');
    }
  }

  for (const k of ['E2E_FOL_STOP_AFTER', 'E2E_FOL_RESUME_FROM']) {
    const v = env(k);
    if (v && !(FOL_STEPS as readonly string[]).includes(v)) throw new Error(`${k}="${v}" is not valid. Use one of: ${FOL_STEPS.join(', ')}`);
  }
  if (env('E2E_FOL_RESUME_FROM') && start !== 'fol') throw new Error('E2E_FOL_RESUME_FROM only works with E2E_START_AT=fol.');
  for (const [k, allowed] of Object.entries(FOL_BRANCHES)) {
    const v = env(k);
    if (v && !(allowed as readonly string[]).includes(v)) throw new Error(`${k}="${v}" is not valid. Use one of: ${allowed.join(', ')}`);
  }
  const leadActions = ['E2E_NO_APPROVAL', 'E2E_APPROVE_UNTIL', 'E2E_REJECT_BY', 'E2E_SEND_BACK_BY', 'E2E_REJECT_EACH'].some((k) => env(k));
  if (LEAD_VIA_API && start === 'lead' && (env('E2E_RESUME_FROM') || (actionStage() === 'lead' && leadActions))) {
    throw new Error('LEAD_VIA_API only does a full new lead; turn it off for resume / partial / reject runs on the lead.');
  }
}

// ---------------------------------------------------------------- approval plan
export interface ApprovalPlan {
  /** Chain positions that approve in this run, in order. */
  approve: number[];
  complete: boolean;
  waitingFor?: string;
  action?: { kind: 'reject' | 'sendBack'; index: number };
  resubmit: boolean;
  recreate: boolean;
}

/**
 * Which part of an approval chain to run:
 *  first stage + E2E_RESUME_FROM=<ROLE>    -> chain starts at ROLE (existing institution)
 *  action stage + E2E_NO_APPROVAL=1        -> nobody approves
 *  action stage + E2E_APPROVE_UNTIL=<ROLE> -> approve up to and including ROLE
 *  action stage + E2E_REJECT_BY=<ROLE>     -> approve up to ROLE, ROLE rejects
 *  action stage + E2E_SEND_BACK_BY=<ROLE>  -> approve up to ROLE, ROLE sends back
 */
export function approvalPlan(stage: Stage, chain: readonly Role[]): ApprovalPlan {
  const range = (a: number, b: number) => Array.from({ length: Math.max(b - a, 0) }, (_, i) => a + i);
  const start = isStartStage(stage) && env('E2E_RESUME_FROM') ? refIndex('E2E_RESUME_FROM', chain, stage) : 0;
  const base = { resubmit: env('E2E_RESUBMIT') === '1', recreate: env('E2E_RECREATE') === '1' };
  if (!isActionStage(stage)) return { approve: range(start, chain.length), complete: true, ...base };

  if (env('E2E_NO_APPROVAL') === '1') return { approve: [], complete: false, waitingFor: who(chain, start), ...base };

  const actionKey = env('E2E_REJECT_BY') ? 'E2E_REJECT_BY' : env('E2E_SEND_BACK_BY') ? 'E2E_SEND_BACK_BY' : undefined;
  if (actionKey) {
    const i = refIndex(actionKey, chain, stage);
    if (i < start) throw new Error(`${actionKey}=${roleLabel(chain, i)} comes before E2E_RESUME_FROM=${roleLabel(chain, start)} (already passed).`);
    return { approve: range(start, i), complete: false, action: { kind: actionKey === 'E2E_REJECT_BY' ? 'reject' : 'sendBack', index: i }, ...base };
  }

  if (env('E2E_APPROVE_UNTIL')) {
    const i = refIndex('E2E_APPROVE_UNTIL', chain, stage);
    if (i < start) throw new Error(`E2E_APPROVE_UNTIL=${roleLabel(chain, i)} comes before E2E_RESUME_FROM=${roleLabel(chain, start)}.`);
    return { approve: range(start, i + 1), complete: i === chain.length - 1, waitingFor: who(chain, i + 1), ...base };
  }
  return { approve: range(start, chain.length), complete: true, ...base };
}

// ---------------------------------------------------------------- FOL
export function folStepMode(step: FolStep): 'skip' | 'run' | 'run-then-stop' {
  const resumeFrom = isStartStage('fol') ? (env('E2E_FOL_RESUME_FROM') as FolStep | undefined) : undefined;
  if (resumeFrom && FOL_STEPS.indexOf(step) < FOL_STEPS.indexOf(resumeFrom)) return 'skip';
  if (env('E2E_FOL_STOP_AFTER') === step) return 'run-then-stop';
  return 'run';
}
export const folBranch = <K extends keyof typeof FOL_BRANCHES>(k: K): (typeof FOL_BRANCHES)[K][number] =>
  (env(k) ?? FOL_BRANCHES[k][0]) as (typeof FOL_BRANCHES)[K][number];

export function describeRun(): string {
  const parts = [`stages ${env('E2E_START_AT') ?? 'lead'} -> ${env('E2E_STOP_AFTER') ?? 'disbursement'}`];
  const opts = ['E2E_ACTION_AT', 'E2E_RESUME_FROM', 'E2E_APPROVE_UNTIL', 'E2E_REJECT_BY', 'E2E_SEND_BACK_BY', 'E2E_RESUBMIT', 'E2E_RECREATE', 'E2E_REJECT_EACH',
    'E2E_NO_APPROVAL', 'E2E_FOL_RESUME_FROM', 'E2E_FOL_STOP_AFTER', 'E2E_FOL_DRAFT_REVIEW', 'E2E_FOL_SAC', 'E2E_FOL_RO_DOCS'];
  for (const k of opts) if (env(k)) parts.push(`${k.replace('E2E_', '')}=${env(k)}`);
  return parts.join(', ');
}
