/**
 * Builds shared/fast/template.json from an API capture (E2E_CAPTURE=<file> during a full UI run).
 *   node shared/fast/build-template.cjs .artifacts/api-capture/clean.jsonl
 * The template is the list of website API calls needed to create an institution up to FOL:
 * every write call (with its body / upload fields) plus the read calls whose responses
 * contain IDs that later calls need. The fast runner (tests/mannual.spec.ts) replays it.
 */
const fs = require('fs');
const path = require('path');

const src = process.argv[2] || '.artifacts/api-capture/clean.jsonl';
const lines = fs.readFileSync(src, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const calls = lines.filter((x) => x.url);
const forms = lines.filter((x) => x.formData);

// Pair every multipart call with the FormData that was logged when it was sent.
const usedForm = new Set();
for (const c of calls) {
  if (c.type !== 'multipart/form-data') continue;
  const p = c.url.split('?')[0];
  const f = forms.find((x, i) => !usedForm.has(i) && x.t <= c.t + 50 && p.endsWith(x.formData.url.split('?')[0].replace(/^https?:\/\/[^/]+/, '')) && (usedForm.add(i) || true));
  if (!f) throw new Error(`no FormData logged for ${c.url}`);
  c.form = f.formData.fields;
}

const parse = (s) => { try { return JSON.parse(s); } catch { return undefined; } };
const SKIP_PROVIDER = /\/api\/(setup|admin|ntfctn)\/|\/ws\/info/;
// IDs are 3-6 digit numbers; bigger numbers are amounts (never replaced).
const idLike = (v) => (typeof v === 'number' && Number.isInteger(v) && v >= 100 && v < 1000000) || (typeof v === 'string' && /^\d{3,6}$/.test(v));

/** ID-like values a call sends (URL tokens, JSON body values, upload fields). */
function tokensOf(c) {
  const out = new Set();
  for (const m of c.url.matchAll(/(?<![\w.])(\d{3,})(?![\w.])/g)) out.add(m[1]);
  const walk = (v) => {
    if (idLike(v)) out.add(String(v));
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') Object.values(v).forEach(walk);
  };
  if (c.form) Object.values(c.form).forEach((v) => typeof v === 'string' && idLike(v) && out.add(v));
  else if (c.body) walk(parse(c.body));
  return out;
}

/** ID-like values in a response. In lists, only items about our institution count (see related). */
let related = null;
function respTokens(c) {
  const out = new Set();
  const walk = (v) => {
    if (idLike(v)) out.add(String(v));
    else if (Array.isArray(v)) v.filter((e) => !related || typeof e !== 'object' || related(JSON.stringify(e))).forEach(walk);
    else if (v && typeof v === 'object') Object.values(v).forEach(walk);
  };
  const j = parse(c.resp);
  if (j !== undefined) walk(j);
  else for (const m of String(c.resp).matchAll(/\b(\d{3,})\b/g)) out.add(m[1]); // e.g. "Next Task Key: 3427"
  return out;
}

const isAppError = (c) => /^\s*\{\s*"error"\s*:/.test(c.resp || '');
const writes = new Set(calls.filter((c) => c.method !== 'GET' && c.status && c.status < 400 && !isAppError(c)));
const firstWriteIdx = calls.findIndex((c) => writes.has(c));
// Institution name: from the lead creation, or (a capture that starts later, e.g. disbursement) from the data itself.
const leadCall = calls.find((c) => /save-lead/.test(c.url));
const instName = leadCall
  ? JSON.parse(leadCall.body).clntNm
  : ((calls.map((c) => `${c.body || ''} ${c.resp || ''}`).join(' ').match(/Auto Inst \d{13}/) || [])[0] || process.argv[4]);
if (!instName) throw new Error('institution name not found: pass it as the 3rd argument');
const stampTail = ((instName.match(/(\d{13})/) || [])[1] || 'none').slice(-6);
const core = new Set(); // instance ids with 5+ digits (lead / client seq)
related = (txt) => txt.includes(instName) || txt.includes(stampTail) || [...core].some((t) => new RegExp('(?<![0-9])' + t + '(?![0-9])').test(txt));
// Numbers already in responses before the first write are constants (status keys, setup values), not IDs to learn.
// List items are skipped here (nothing in a list is about our institution yet), so another record's IDs are not taken as constants.
// A response that is about our institution (it already existed, e.g. a disbursement capture) holds IDs, not constants.
const constants = new Set();
{
  const r = related; related = () => false; // lists: no item counts as a constant source
  for (let j = 0; j < firstWriteIdx; j++) {
    const txt = calls[j].resp || '';
    if (txt.includes(instName) || txt.includes(stampTail)) continue;
    for (const t of respTokens(calls[j])) constants.add(t);
  }
  related = r;
}
// Setup / admin data read by the screens: every number in them is a constant
// (not a setup WRITE such as a client GL code, and nothing that is about our institution).
{
  const r = related; related = null;
  for (const c of calls) {
    if (c.method !== 'GET' || !/\/api\/(setup|admin)\//.test(c.url)) continue;
    if ((c.resp || '').includes(instName) || (c.resp || '').includes(stampTail)) continue;
    for (const t of respTokens(c)) constants.add(t);
  }
  related = r;
}
const needed = new Set(writes);
const produce = new Map(); // call -> tokens it must provide
const providerOf = new Map(); // token -> index of the first call that returned it
for (let j = 0; j < calls.length; j++) {
  const p = calls[j];
  if (SKIP_PROVIDER.test(p.url) || !p.status || p.status >= 400) continue;
  // Before the first write only responses about our institution can provide IDs.
  if (j < firstWriteIdx && !(p.resp || '').includes(instName) && !(p.resp || '').includes(stampTail)) continue;
  for (const t of respTokens(p)) {
    if (constants.has(t) || providerOf.has(t)) continue;
    providerOf.set(t, j);
    if (t.length >= 5) core.add(t);
  }
}
if (process.env.DEBUG_TOKEN) { const t = process.env.DEBUG_TOKEN; console.log("DEBUG", t, "constant:", constants.has(t), "provider:", providerOf.get(t), "firstWrite:", firstWriteIdx); }
const need = (c, i) => {
  for (const tok of tokensOf(c)) {
    const j = providerOf.get(tok);
    if (j === undefined || j >= i || tok.includes(stampTail)) continue; // constant, or typed by the user (stamp) -> replaced as text
    const p = calls[j];
    if (!needed.has(p)) { needed.add(p); need(p, j); }
    if (!produce.has(p)) produce.set(p, new Set());
    produce.get(p).add(tok);
  }
};
calls.forEach((c, i) => writes.has(c) && need(c, i));

const steps = calls.filter((c) => needed.has(c));
const firstWrite = (re) => steps.findIndex((c) => c.method !== 'GET' && re.test(c.url));
const stageStart = {
  lead: 0,
  onboarding: firstWrite(/\/api\/onboarding\//),
  cp: firstWrite(/\/api\/crdt-prpsl\/save-sctions/),
  fol: firstWrite(/\/fo-ltr\//),
};
// GETs just before a stage's first write belong to that stage
for (const k of ['onboarding', 'cp', 'fol']) {
  let s = stageStart[k];
  while (s > 0 && steps[s - 1].method === 'GET' && !writes.has(steps[s - 1])) s--;
  stageStart[k] = s;
}

const name = instName;
const stamp = (name.match(/(\d{13})/) || [])[1];
const template = {
  createdFrom: path.basename(src),
  createdAt: new Date().toISOString(),
  institution: name,
  stamp,
  stageStart,
  steps: steps.map((c) => ({
    role: c.role,
    method: c.method,
    url: c.url,
    type: c.type,
    body: c.form ? undefined : c.body || undefined,
    form: c.form,
    produces: produce.has(c) ? [...produce.get(c)] : undefined,
    resp: produce.has(c) ? c.resp : undefined,
  })),
};
// 2nd argument: output file name in shared/fast (default template.json), e.g. template-disbursement.json
const out = path.join(__dirname, process.argv[3] || 'template.json');
fs.writeFileSync(out, JSON.stringify(template));
console.log(`template: ${template.steps.length} calls (${[...writes].length} writes), stages ${JSON.stringify(stageStart)}, from "${name}" -> ${out}`);
