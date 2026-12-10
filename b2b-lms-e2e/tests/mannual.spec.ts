import { test } from '@playwright/test';
import path from 'path';
import { FastCreator, FastStage, STAGES } from '../shared/fast/runner';
import { saveRunState } from '../shared/utils/state';

/**
 * /mannual – FAST institution creation through the website's API (no browser), predefined data.
 *   MANNUAL_UNTIL=lead|onboarding|cp|fol|disbursement   how far (default fol)
 *   MANNUAL_NAME="HSM 2"                   institution name (default "Fast Inst <stamp>")
 *   npm run mannual
 * Runs only when MANNUAL_UNTIL or MANNUAL_NAME is set, so normal test runs never trigger it.
 */
const until = (process.env.MANNUAL_UNTIL ?? 'fol').toLowerCase() as FastStage;
const active = !!(process.env.MANNUAL_UNTIL || process.env.MANNUAL_NAME);

test(`mannual: fast institution up to ${until}`, async () => {
  test.skip(!active, 'set MANNUAL_UNTIL / MANNUAL_NAME to run');
  test.setTimeout(10 * 60_000);
  if (!STAGES.includes(until)) throw new Error(`MANNUAL_UNTIL must be one of: ${STAGES.join(', ')}`);
  const stamp = String(Date.now());
  const name = process.env.MANNUAL_NAME?.trim() || `Fast Inst ${stamp}`;
  console.log(`\n/mannual: "${name}" -> ${until}`);
  const t0 = Date.now();
  // A name that is already on the website: continue that institution from where it stands.
  const main = new FastCreator(name, stamp);
  const from = await main.detectStage();
  if (from) console.log(`  existing institution: continuing from ${from}`);
  const order = [...STAGES];
  if (from && order.indexOf(from as FastStage) > order.indexOf(until)) {
    console.log(`  "${name}" is already past ${until} (next: ${from}); nothing to do.`);
    return;
  }
  // cp:cm / onboarding:co / fol:sa -> stop where this module waits for that role
  const waitInMain = until !== 'disbursement' ? process.env.MANNUAL_WAIT_AT || undefined : undefined;
  if (from !== 'disbursement') await main.run(until === 'disbursement' ? 'fol' : until, console.log, waitInMain, (from as FastStage) ?? 'lead');
  if (until === 'disbursement') {
    // Monitoring action plans, disbursement note, TL -> PMD -> COO -> AVP (CAD + covenant comments) -> VP_VCM -> CRCO -> CEO, phase 2
    console.log('  disbursement:');
    await new FastCreator(name, stamp, path.join(__dirname, '../shared/fast/template-disbursement.json')).run('disbursement', console.log, process.env.MANNUAL_WAIT_AT || undefined);
    if (process.env.MANNUAL_WAIT_AT) console.log(`  -> waiting for ${process.env.MANNUAL_WAIT_AT} on the website`);
  }
  saveRunState({ institution: name, contactName: 'Ali Khan', contactNumber: `03${stamp.slice(-9)}`, email: `auto${stamp}@example.com`, stamp } as never);
  console.log(`\n/mannual done: "${name}" is at ${until}${process.env.MANNUAL_WAIT_AT ? ` (waiting for ${process.env.MANNUAL_WAIT_AT})` : process.env.MANNUAL_DRAFT === '1' ? ' (filled, NOT submitted)' : ' (approved)'} in ${((Date.now() - t0) / 1000).toFixed(1)}s\n`);
});
