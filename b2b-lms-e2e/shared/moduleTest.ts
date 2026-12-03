import { Browser, test } from '@playwright/test';
import { Stage } from './config/constants';
import { describeRun, env, getRunState, lastInstitution, RunState, validateRunOptions } from './utils/state';

export const STAGE_TIMEOUT = 30 * 60_000;

/**
 * Test body that runs ONE module on its own. Usage in modules/<name>/<name>.spec.ts:
 *   test("Leads module ...", moduleRun("lead", runLeads));
 * - Leads: creates a new lead (random name, or E2E_INSTITUTION).
 * - Other modules: work on E2E_INSTITUTION, or on the institution from the previous run.
 * All run options (STOP_AT, E2E_APPROVE_UNTIL, E2E_REJECT_BY, E2E_RESUME_FROM, ...) apply to this module.
 */
export function moduleRun(stage: Stage, runModule: (browser: Browser, run: RunState) => Promise<boolean>) {
  return async ({ browser }: { browser: Browser }) => {
    const title = test.info().title;
    test.setTimeout(STAGE_TIMEOUT);
    const restore = focusOn(stage);
    try {
      validateRunOptions();
      const run = getRunState();
      console.log(`\n=== ${title} | "${run.institution}" | ${describeRun()} ===\n`);
      const finished = await runModule(browser, run);
      console.log(finished
        ? `\n=== ${stage} module complete for "${run.institution}" ===\n`
        : `\n=== ${stage} module stopped on purpose for "${run.institution}" (see the note above) ===\n`);
    } finally {
      restore();
    }
  };
}

/** Limits the run options to this one module for the duration of the test. */
function focusOn(stage: Stage): () => void {
  const keys = ['E2E_START_AT', 'E2E_STOP_AFTER', 'E2E_INSTITUTION'] as const;
  const saved = keys.map((k) => [k, process.env[k]] as const);

  const stopAtStage = env('E2E_STOP_AT_STAGE');
  if (stopAtStage && stopAtStage !== stage) {
    throw new Error(`STOP_AT=${env('STOP_AT')} is for the ${stopAtStage} module, but this is the ${stage} module. Use STOP_AT=${stage}:<point>.`);
  }
  process.env.E2E_START_AT = stage;
  process.env.E2E_STOP_AFTER = stage;

  if (stage !== 'lead' && !env('E2E_INSTITUTION')) {
    const last = lastInstitution();
    if (!last) {
      throw new Error(`The ${stage} module works on an existing institution. Set E2E_INSTITUTION="<exact name>", or run the previous module first.`);
    }
    console.log(`Using the institution from the last run: "${last}" (set E2E_INSTITUTION to pick another).`);
    process.env.E2E_INSTITUTION = last;
  }

  return () => {
    for (const [k, v] of saved) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  };
}
