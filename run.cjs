#!/usr/bin/env node
/**
 * ONE entry point for people and AI assistants. Sets everything up on the first run, then runs.
 *
 *   node run.cjs mannual <name> [lead|onboarding|cp|fol]   fast institution through the API (~35 s to FOL)
 *   node run.cjs leads | onboarding | cp | fol | disbursement [--name "<institution>"]
 *        one module's UI test. Without --name, a fresh institution is first created through the API
 *        up to the previous module (seconds instead of minutes), then only this module runs in the browser.
 *   node run.cjs full                                      whole flow Lead -> FOL in the browser
 *   node run.cjs validation | leads:negative | onboarding:negative
 *   node run.cjs report <leads|onboarding> [--name "<record>"] [--suggest]   Word validation report
 *   node run.cjs                                           (no command, keyboard) asks: name, RO user, up to which module, fast/browser
 *   node run.cjs setup                                     only install / check
 *   add --headed to watch the browser
 * Any E2E_* / STOP_AT options can still be set as environment variables (see b2b-lms-e2e/README.md).
 */
const { execSync, spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, 'b2b-lms-e2e');
const argv = process.argv.slice(2);
const flag = (f) => { const i = argv.indexOf(f); if (i < 0) return undefined; const v = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : true; argv.splice(i, v === true ? 1 : 2); return v; };
const headed = flag('--headed');
const suggest = flag('--suggest');
const nameOpt = flag('--name');
const cmd = (argv.shift() || 'help').toLowerCase();
const isWin = process.platform === 'win32';
const sh = (c, env = process.env) => execSync(c, { cwd: dir, stdio: 'inherit', env });
const run = (args, env = {}) => {
  const res = spawnSync('npx', ['playwright', 'test', ...args, ...(headed ? ['--headed'] : [])], { cwd: dir, stdio: 'inherit', shell: isWin, env: { ...process.env, ...env } });
  return res.status ?? 1;
};

function setup(browser) {
  if (!fs.existsSync(path.join(dir, 'node_modules', '@playwright', 'test'))) {
    console.log('> First run: installing packages...');
    sh(fs.existsSync(path.join(dir, 'package-lock.json')) ? 'npm ci --no-audit --no-fund' : 'npm install --no-audit --no-fund');
  }
  if (browser) {
    let ok = false;
    try { ok = fs.existsSync(require(path.join(dir, 'node_modules', 'playwright-core')).chromium.executablePath()); } catch { /* not installed */ }
    if (!ok) { console.log('> Installing the Chromium browser (one time)...'); sh('npx playwright install chromium'); }
  }
}

const SPEC = {
  leads: 'modules/leads/leads.spec.ts',
  onboarding: 'modules/onboarding/onboarding.spec.ts',
  cp: 'modules/credit-proposal/credit-proposal.spec.ts',
  fol: 'modules/fol/fol.spec.ts',
  disbursement: 'modules/disbursement/disbursement.spec.ts',
  full: 'tests/full-flow.spec.ts',
  validation: 'modules/leads/leads-validation.spec.ts modules/onboarding/onboarding-validation.spec.ts',
  'leads:negative': 'modules/leads/leads-negative.spec.ts',
  'onboarding:negative': 'modules/onboarding/onboarding-negative.spec.ts',
};
const PREVIOUS = { onboarding: 'lead', cp: 'onboarding', fol: 'cp', disbursement: 'fol' };
const ALIAS = { lead: 'leads', 'credit-proposal': 'cp', credit: 'cp', e2e: 'full', 'full-flow': 'full' };

const c = ALIAS[cmd] || cmd;
let code = 0;

/** No command + a real keyboard (double-click, IDE "Run", plain terminal): ask what to do. */
async function interactive() {
  const rl = require('readline').createInterface({ input: process.stdin, output: process.stdout });
  // Queue the typed lines, so answers that arrive together (pasted / piped) are not lost.
  const lines = []; const waiting = [];
  rl.on('line', (l) => (waiting.length ? waiting.shift()(l) : lines.push(l)));
  rl.on('close', () => waiting.splice(0).forEach((w) => w('')));
  const next = () => (lines.length ? Promise.resolve(lines.shift()) : new Promise((r) => waiting.push(r)));
  const ask = async (q, def) => { process.stdout.write(`${q}${def ? ` [${def}]` : ''}: `); return (await next()).trim() || def || ''; };
  console.log('\n=== B2B LMS – create an institution ===\n');
  const name = await ask('1) Institution name (Enter = automatic name)', '');
  const ro = await ask('2) RO user who creates it', 'tufail.ahmad');
  console.log('3) Up to which module?\n   1 = Leads   2 = Onboarding   3 = Credit Proposal   4 = FOL   5 = Disbursement');
  const stage = ['lead', 'onboarding', 'cp', 'fol', 'disbursement'][Number(await ask('   Choice', '4')) - 1] || 'fol';
  console.log('4) How?\n   1 = Fast (website API, seconds)   2 = Browser (UI test, minutes)');
  const fast = (await ask('   Choice', '1')) !== '2';
  const show = !fast || stage === 'disbursement' ? /^y/i.test(await ask('5) Show the browser window? (y/n)', 'n')) : false;
  rl.close();

  const inst = name || `Auto Inst ${Date.now()}`;
  const env = { ...process.env, E2E_USER_RO: ro };
  if (ro !== 'tufail.ahmad') console.log(`  Note: approvals go to the approvers configured for "${ro}" on the website.`);
  console.log(`\n> "${inst}" by ${ro} up to ${stage} (${fast ? 'fast' : 'browser'})\n`);
  const play = (args, extra) => spawnSync('npx', ['playwright', 'test', ...args, ...(show ? ['--headed'] : [])], { cwd: dir, stdio: 'inherit', shell: isWin, env: { ...env, ...extra } }).status ?? 1;
  if (fast) {
    setup(stage === 'disbursement');
    const until = stage === 'disbursement' ? 'fol' : stage;
    const r = spawnSync('node', [path.join(dir, 'mannual.cjs'), inst, until], { stdio: 'inherit', env }).status ?? 1;
    if (r !== 0 || stage !== 'disbursement') return r;
    return play([SPEC.disbursement], { E2E_INSTITUTION: inst }); // disbursement has no API shortcut: browser
  }
  setup(true);
  return play([SPEC.full], { E2E_INSTITUTION: inst, E2E_STOP_AFTER: stage });
}

if (c === 'help' && !process.argv[2] && process.stdin.isTTY) {
  interactive().then((r) => process.exit(r), (e) => { console.error(e.message); process.exit(1); });
  return;
}
if (c === 'help' || c === '--help') {
  console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0]);
} else if (c === 'setup') {
  setup(true);
  console.log('> Ready.');
} else if (c === 'mannual' || c === 'manual') {
  setup(false);
  code = spawnSync('node', [path.join(dir, 'mannual.cjs'), ...argv], { stdio: 'inherit' }).status ?? 1;
} else if (c === 'report') {
  setup(true);
  code = run(['tests/validation-report.spec.ts', '--reporter=line'], { REPORT_MODULE: argv[0] || '', REPORT_INSTITUTION: nameOpt === true ? '' : nameOpt || '', REPORT_SUGGEST: suggest ? '1' : '' });
} else if (SPEC[c]) {
  setup(true);
  const env = {};
  let name = typeof nameOpt === 'string' ? nameOpt : process.env.E2E_INSTITUTION;
  if (!name && PREVIOUS[c]) {
    // Fast prerequisite: create the institution through the API up to the previous module.
    name = `Auto Inst ${Date.now()}`;
    console.log(`> Creating "${name}" through the API up to ${PREVIOUS[c]} (fast)...`);
    const r = spawnSync('node', [path.join(dir, 'mannual.cjs'), name, PREVIOUS[c]], { stdio: 'inherit' });
    if (r.status !== 0) process.exit(r.status ?? 1);
  }
  if (name) env.E2E_INSTITUTION = name;
  code = run([...SPEC[c].split(' ')], env);
} else {
  console.error(`Unknown command "${cmd}". Run: node run.cjs help`);
  code = 1;
}
process.exit(code);
