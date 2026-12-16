#!/usr/bin/env node
/**
 * /mannual – fast institution creation (website API replay, no browser).
 *   node b2b-lms-e2e/mannual.cjs <institution name> [lead|onboarding|cp|fol|disbursement]
 *   node b2b-lms-e2e/mannual.cjs HSAM cp
 *   node b2b-lms-e2e/mannual.cjs JHSM disbursement:avp   -> disbursement waiting for AVP (afnan); :fin = before phase 2
 *   node b2b-lms-e2e/mannual.cjs                 -> "Fast Inst <stamp>" up to fol
 * Installs the npm packages on the first run (fresh clone). Works on Windows, macOS, Linux.
 */
const { execSync, spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const dir = __dirname;
const STAGES = { lead: 'lead', leads: 'lead', onboarding: 'onboarding', cp: 'cp', credit: 'cp', 'credit-proposal': 'cp', fol: 'fol', 'offer-letter': 'fol', disbursement: 'disbursement', disb: 'disbursement' };

// --ubo Ghaffar --director Shoaib --key Jamal Khan : names of the people added in onboarding.
const FLAGS = { '--ubo': 'MANNUAL_UBO', '--director': 'MANNUAL_DIRECTOR', '--key': 'MANNUAL_KEY', '--terms': 'MANNUAL_TERMS', '--ubos': 'MANNUAL_UBOS', '--committees': 'MANNUAL_COMMITTEES' };
// --ubos 8 : number of UBOs. --committees 4 : committees, each with a ChairPerson and a Member director.
const isModuleWord = (t) => /^(lead|leads|onboarding|cp|credit|fol|disb\w*)([:@]\w+)?$/i.test(t);
const people = {};
const args = [];
const tokens = process.argv.slice(2).join(' ').trim().split(/\s+/).filter(Boolean);
for (let i = 0; i < tokens.length; i++) {
  const env = FLAGS[tokens[i].toLowerCase()];
  if (!env) { args.push(tokens[i]); continue; }
  const words = [];
  while (i + 1 < tokens.length && !FLAGS[tokens[i + 1].toLowerCase()] && !(isModuleWord(tokens[i + 1]) && i + 2 >= tokens.length)) words.push(tokens[++i]);
  people[env] = words.join(' ').replace(/^"|"$/g, '');
}
let until = 'fol';
// Disbursement can stop at a role: "disbursement:avp" (or "disbursement avp") = waiting for AVP. fin = before phase 2.
const ROLES = { tl: 'TL', pmd: 'PMD', dh: 'PMD', co: 'CO', cm: 'CM', coo: 'COO', avp: 'AVP', cad: 'AVP', vp: 'VP_VCM', vcm: 'VP_VCM', vp_vcm: 'VP_VCM', crco: 'CRCO', ceo: 'CEO', fin: 'FIN', phase2: 'FIN', sa: 'SA', am: 'AM' };
let waitAt = '';
let draft = false;
// "cp:draft" / "onboarding:draft": fill the module but do not submit it (no approvals).
if (/^(cp|credit|onboarding):(draft|fill|nosubmit)$/i.test(args[args.length - 1] || '')) { draft = true; args[args.length - 1] = args[args.length - 1].split(':')[0]; }
// "onboarding:co" / "cp:cm" / "fol:sa": stop where that module waits for the role.
const m2 = (args[args.length - 1] || '').toLowerCase().match(/^(onboarding|cp|credit|fol):(\w+)$/);
if (m2 && ROLES[m2[2]]) { waitAt = ROLES[m2[2]]; args[args.length - 1] = m2[1] === 'credit' ? 'cp' : m2[1]; }
const last = (args[args.length - 1] || '').toLowerCase();
if (/^(disb\w*)[:@](\w+)$/.test(last)) { const r = last.split(/[:@]/)[1]; if (!ROLES[r]) { console.error('Unknown role ' + r + '. Use one of: ' + Object.keys(ROLES).join(', ')); process.exit(1); } waitAt = ROLES[r]; until = 'disbursement'; args.pop(); }
else if (ROLES[last] && /^disb/.test((args[args.length - 2] || '').toLowerCase())) { waitAt = ROLES[last]; until = 'disbursement'; args.splice(-2); }
else if (args.length && STAGES[last]) until = STAGES[args.pop().toLowerCase()];
const name = args.join(' ');

if (!fs.existsSync(path.join(dir, 'node_modules', '@playwright', 'test'))) {
  console.log('First run: installing packages (npm ci)...');
  execSync(fs.existsSync(path.join(dir, 'package-lock.json')) ? 'npm ci --no-audit --no-fund' : 'npm install --no-audit --no-fund', { cwd: dir, stdio: 'inherit' });
}

const env = { ...process.env, MANNUAL_UNTIL: until };
if (name) env.MANNUAL_NAME = name;
if (waitAt) env.MANNUAL_WAIT_AT = waitAt;
if (draft) env.MANNUAL_DRAFT = '1';
Object.assign(env, people);
if (Object.keys(people).length) console.log('people:', JSON.stringify(people));
const res = spawnSync('npx', ['playwright', 'test', 'tests/mannual.spec.ts', '--reporter=line'], { cwd: dir, env, stdio: 'inherit', shell: process.platform === 'win32' });
process.exit(res.status ?? 1);
