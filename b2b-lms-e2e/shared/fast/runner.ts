import { APIRequestContext, request } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { BASE_URL, KC_CLIENT_ID, KC_TOKEN_URL, PASS, Role, USERS } from '../config/constants';
import { makePdf, pngFile } from '../utils/pdf';

/**
 * FAST institution creator (/mannual): replays the website's own API calls (shared/fast/template.json,
 * recorded from a real UI run) with predefined data. Only the unique values change: institution name,
 * NTN, phone, email, registration / license numbers (all derived from a new 13-digit stamp).
 * IDs (lead, client, CP, tasks, documents…) are learnt from each response and put into the next calls.
 */

export const STAGES = ['lead', 'onboarding', 'cp', 'fol', 'disbursement'] as const;
export type FastStage = (typeof STAGES)[number];

interface Step {
  role: Role;
  method: string;
  url: string;
  type: string;
  body?: string;
  form?: Record<string, string | { file: string; type: string }>;
  produces?: string[];
  resp?: string;
}
interface Template { institution: string; stamp: string; stageStart: Record<FastStage, number>; steps: Step[] }

type J = unknown;
// IDs are 3-6 digit numbers; bigger numbers are amounts (never replaced).
const idLike = (v: J) => (typeof v === 'number' && Number.isInteger(v) && v >= 100 && v < 1000000) || (typeof v === 'string' && /^\d{3,6}$/.test(v));
const parse = (s?: string): J => { try { return s ? JSON.parse(s) : undefined; } catch { return undefined; } };
const isObj = (v: J): v is Record<string, J> => !!v && typeof v === 'object' && !Array.isArray(v);

export class FastCreator {
  private t: Template;
  private map = new Map<string, string>();
  /** IDs that a skipped upload would have produced: later calls that need them are skipped too. */
  private dead = new Set<string>();
  /** Continuing an existing institution's FOL: steps the website refuses because of the letter's status were done already. */
  private resumingFol = false;
  private ctx = new Map<string, APIRequestContext>();
  private oldName: string;
  private oldStamp: string;

  constructor(private name: string, private stamp: string, templateFile = path.join(__dirname, 'template.json')) {
    this.t = JSON.parse(fs.readFileSync(templateFile, 'utf8'));
    this.oldName = this.t.institution;
    this.oldStamp = this.t.stamp;
    this.morePeople();
  }

  /**
   * MANNUAL_UBOS=n: n UBOs (shareholding split evenly). MANNUAL_COMMITTEES=c: c committees, each with one ChairPerson (5555)
   * and one Member (5556) director, so 2c directors. Copies of the recorded UBO / director / committee calls are added;
   * fake recorded IDs (99xxx) let the new person and committee IDs be learnt from the website's answers.
   */
  private morePeople() {
    const U = Math.max(1, Number(process.env.MANNUAL_UBOS) || 1);
    const C = Math.max(1, Number(process.env.MANNUAL_COMMITTEES) || 1);
    if (U === 1 && C === 1) return;
    const s = this.t.steps;
    const isPerson = (x: Step, t: string) => /save-corporate-person/.test(x.url) && String(x.form?.prsnTyp) === t;
    const ubo = s.findIndex((x) => isPerson(x, '1'));
    const dir = s.findIndex((x) => isPerson(x, '2'));
    const cmt = s.findIndex((x) => /save-cmt-mmbrs/.test(x.url) && /"cmtSeq":null/.test(x.body ?? ''));
    const mem = s.findIndex((x, i) => i > cmt && /save-cmt-mmbrs/.test(x.url));
    if (ubo < 0 || dir < 0 || cmt < 0 || mem < 0) return;
    const letter = (k: number) => String.fromCharCode(64 + k);
    const digits = (v: string, d: string) => v.replace(/\d{2}$/, d);
    const dirTok = s[dir].produces![0];
    const cmtTok = s[cmt].produces![0];
    const names = ['Audit and Risk Committee', 'Human Resource Committee', 'Investment Committee', 'Nomination Committee', 'Credit Committee', 'IT Committee'];
    let fake = 99100;
    // UBOs
    const share = String(Math.floor(100 / U));
    const ubos: Step[] = [];
    (s[ubo].form as Record<string, string>).shrhldng = share;
    for (let k = 2; k <= U; k++) {
      const f = { ...s[ubo].form } as Record<string, any>;
      f.flNm = `Auto UBO ${letter(k)}`; f.cnc = digits(f.cnc, `1${k % 10}`); f.psprt = digits(f.psprt, `1${k % 10}`); f.shrhldng = share;
      ubos.push({ ...s[ubo], form: f, produces: undefined });
    }
    // Directors: 2 per committee; odd = ChairPerson, even = Member.
    const dirToks = [dirTok];
    const dirs: Step[] = [];
    for (let k = 2; k <= 2 * C; k++) {
      const tok = String(fake++);
      const f = { ...s[dir].form } as Record<string, any>;
      f.flNm = `Auto DIRECTOR ${letter(k)}`; f.cnc = digits(f.cnc, `2${k % 10}`); f.psprt = digits(f.psprt, `2${k % 10}`);
      f.crprtPrsnTyp = k % 2 ? '5555' : '5556';
      f.dsgntn = String((s[ubo].form as Record<string, string>).dsgntn); // only one CEO allowed per organization
      dirs.push({ ...s[dir], form: f, produces: [tok], resp: s[dir].resp?.replace(new RegExp(`\\b${dirTok}\\b`, 'g'), tok) });
      dirToks.push(tok);
    }
    // Committees and their members.
    const cmtToks = [cmtTok];
    const cmts: Step[] = [];
    const body0 = JSON.parse(s[cmt].body!);
    for (let j = 2; j <= C; j++) {
      const tok = String(fake++);
      cmts.push({ ...s[cmt], body: JSON.stringify({ ...body0, cmtNm: names[(j - 1) % names.length] + (j > names.length ? ` ${j}` : '') }), produces: [tok], resp: s[cmt].resp?.replace(new RegExp(`\\b${cmtTok}\\b`, 'g'), tok).replace(body0.cmtNm, names[(j - 1) % names.length]) });
      cmtToks.push(tok);
    }
    const mbody = JSON.parse(s[mem].body!);
    const mems: Step[] = [];
    for (let j = 1; j <= C; j++) {
      const b = { ...mbody, cmtSeq: Number(cmtToks[j - 1]), cmtNm: j === 1 ? mbody.cmtNm : JSON.parse(cmts[j - 2].body!).cmtNm, prsnSeqs: [Number(dirToks[2 * j - 2]), Number(dirToks[2 * j - 1])].filter((v) => !Number.isNaN(v)) };
      mems.push({ ...s[mem], body: JSON.stringify(b) });
    }
    // KYC "Total count of directors" (question 44) must match the directors added.
    for (const x of s) if (/save-risk-facta/.test(x.url) && x.body) {
      const b = JSON.parse(x.body);
      for (const q of b.qstnAns ?? []) if (q.qstnSq === 44) q.ansVl = String(2 * C);
      x.body = JSON.stringify(b);
    }
    // Insert from the back so earlier indexes stay valid.
    s.splice(mem, 1, ...mems);
    s.splice(cmt + 1, 0, ...cmts);
    s.splice(dir + 1, 0, ...dirs);
    s.splice(ubo + 1, 0, ...ubos);
    const added = mems.length - 1 + cmts.length + dirs.length + ubos.length;
    for (const k of Object.keys(this.t.stageStart) as FastStage[]) if (this.t.stageStart[k] > ubo) this.t.stageStart[k] += added;
  }

  // ---------- value substitution ----------
  private text(s: string): string {
    let out = s.split(this.oldName).join(this.name);
    for (let k = this.oldStamp.length; k >= 5; k--) out = out.split(this.oldStamp.slice(-k)).join(this.stamp.slice(-k));
    // People's names given by the user (MANNUAL_UBO / MANNUAL_DIRECTOR / MANNUAL_KEY) replace the recorded ones.
    for (const [rec, env] of [['Auto UBO A', 'MANNUAL_UBO'], ['Auto DIRECTOR A', 'MANNUAL_DIRECTOR'], ['Auto KEY A', 'MANNUAL_KEY']] as const) {
      if (process.env[env]) out = out.split(rec).join(process.env[env] as string);
    }
    // Dates of the recording day (upload / approval / soft copy dates) become today's date.
    for (const [a, b] of this.dayPairs()) out = out.split(a).join(b);
    return out;
  }
  private pairs?: [string, string][];
  private dayPairs(): [string, string][] {
    if (this.pairs) return this.pairs;
    const p = (n: number) => String(n).padStart(2, '0');
    const fmt = (d: Date) => [`${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`, `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`];
    const then = fmt(new Date(Number(this.oldStamp)));
    const now = fmt(new Date(Number(this.stamp)));
    this.pairs = then[0] === now[0] ? [] : [[then[0], now[0]], [then[1], now[1]]];
    return this.pairs;
  }
  private subst(v: J): J {
    if (typeof v === 'number') return idLike(v) && this.map.has(String(v)) ? Number(this.map.get(String(v))) : v;
    if (typeof v === 'string') return this.map.has(v) ? this.map.get(v)! : this.text(v);
    if (Array.isArray(v)) return v.map((x) => this.subst(x));
    if (isObj(v)) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, this.subst(x)]));
    return v;
  }
  private url(u: string) {
    return this.text(u).replace(/(?<![\w.])(\d{3,})(?![\w.])/g, (m) => this.map.get(m) ?? m);
  }

  // ---------- learning new IDs from responses ----------
  private score(o: J, n: J): number {
    if (!isObj(o) || !isObj(n)) return this.subst(o) === n ? 1 : 0;
    let s = 0;
    for (const [k, ov] of Object.entries(o)) {
      const nv = n[k];
      if (typeof ov === 'string' && (ov.includes(this.oldName) || ov.includes(this.oldStamp.slice(-6)))) s += this.text(ov) === nv ? 5 : 0;
      else if (idLike(ov) && this.map.has(String(ov))) s += String(nv) === this.map.get(String(ov)) ? 5 : -1;
      else if (isObj(ov) && isObj(nv)) s += this.score(ov, nv) / 2;
      else if (ov !== null && typeof ov !== 'object' && !idLike(ov) && ov === nv) s += 1; // same fixed value, e.g. rpymntTerm 17 vs 18
    }
    return s;
  }
  /** All paths where the token occurs. */
  private pathsOf(v: J, token: string, trail: (string | number)[] = [], out: (string | number)[][] = []): (string | number)[][] {
    if (idLike(v) && String(v) === token) out.push(trail);
    else if (Array.isArray(v)) v.forEach((x, i) => this.pathsOf(x, token, [...trail, i], out));
    else if (isObj(v)) Object.entries(v).forEach(([k, x]) => this.pathsOf(x, token, [...trail, k], out));
    return out;
  }
  /** The path of the token, preferring list items about our institution (name / stamp in the item). */
  private pathOf(v: J, token: string): (string | number)[] | undefined {
    const all = this.pathsOf(v, token);
    const tail = this.oldStamp.slice(-6);
    const ours = all.find((p) => {
      let node: J = v;
      for (const k of p) {
        if (Array.isArray(node)) { const item = JSON.stringify(node[k as number]); if (item.includes(this.oldName) || item.includes(tail)) return true; }
        node = (node as Record<string | number, J>)[k];
      }
      return false;
    });
    return ours ?? all[0];
  }
  private follow(o: J, n: J, p: (string | number)[]): J {
    for (const key of p) {
      if (typeof key === 'number') {
        if (!Array.isArray(o) || !Array.isArray(n)) return undefined;
        const oe = o[key];
        let best = -1; let bestScore = 0;
        // best match; on a tie the item at the same position wins
        n.forEach((ne, i) => { const sc = this.score(oe, ne); if (sc > bestScore || (sc === bestScore && sc > 0 && i === key)) { bestScore = sc; best = i; } });
        if (best < 0) best = o.length === n.length ? key : -1;
        if (best < 0) return undefined;
        o = oe; n = n[best];
      } else {
        if (!isObj(o) || !isObj(n)) return undefined;
        o = o[key]; n = n[key];
      }
    }
    return n;
  }
  /** Returns the tokens it could not resolve. */
  private learn(step: Step, newText: string): string[] {
    const missing: string[] = [];
    const o = parse(step.resp); const n = parse(newText);
    for (const tok of step.produces ?? []) {
      let val: J;
      if (o !== undefined && n !== undefined) {
        const p = this.pathOf(o, tok);
        val = p ? this.follow(o, n, p) : undefined;
      } else {
        // plain text, e.g. "Task forwarded. Next Task Key: 3427": same position among the numbers
        const on = [...String(step.resp).matchAll(/\d{3,}/g)].map((m) => m[0]);
        const nn = [...newText.matchAll(/\d{3,}/g)].map((m) => m[0]);
        val = nn[on.indexOf(tok)];
      }
      if (val === undefined || val === null) missing.push(tok);
      else this.map.set(tok, String(val));
    }
    return missing;
  }

  /**
   * MANNUAL_TERMS=conventional|islamic: the CP gets only that repayment term (17 = Conventional / Term Finance, 18 = Islamic).
   * Removes the other term from every list and makes the exposure / totals match the term that stays.
   */
  private onlyTerm(data: Record<string, J>) {
    const keep = /islam/i.test(process.env.MANNUAL_TERMS ?? '') ? 18 : 17;
    const isTerm = (x: J) => isObj(x) && (Number(x.typ) === 17 || Number(x.typ) === 18 || Number(x.rpymntTerm) === 17 || Number(x.rpymntTerm) === 18);
    const termOf = (x: Record<string, J>) => Number(x.typ ?? x.rpymntTerm);
    const walk = (v: J): J => {
      if (Array.isArray(v)) return v.filter((x) => !isTerm(x) || termOf(x as Record<string, J>) === keep).map(walk);
      if (isObj(v)) { for (const k of Object.keys(v)) v[k] = walk(v[k]); return v; }
      return v;
    };
    walk(data);
    const sum = (arr: J, f: (x: Record<string, J>) => number) => (Array.isArray(arr) ? arr.reduce((s: number, x) => s + (isObj(x) ? f(x) : 0), 0) : 0);
    if (Array.isArray(data.crdtTrmParamsLst)) data.prpsdExpsr = sum(data.crdtTrmParamsLst, (x) => Number(x.dsbmntAmount ?? 0));
    if (Array.isArray(data.terms) && data.totalAmount !== undefined) {
      const total = sum(data.terms, (t) => sum(t.disbursements, (d) => Number(d.prpsdDsbmntAmt ?? 0)));
      data.totalAmount = total; data.prpsdMaxExpsr = total;
    }
  }

  /**
   * Website rule (Dec-2026): repayment must start in the month of the first proposed disbursement + grace months,
   * and end after the last instalment (quarterly = every 3 months). Sets rpStrtDt / rpEndDt to match.
   */
  private repaymentDates(data: Record<string, J>) {
    const dsb = this.t.steps.find((s) => /prpsd-dsbmnt$/.test(s.url))?.body?.match(/"schMth":"(\d{4})-(\d{2})/);
    const grace = Number(data.grcPrd ?? 0);
    const n = Number(data.noOfInstlmnt ?? 0);
    if (!dsb || !n) return;
    const every = ({ 11: 3, 12: 6, 13: 12 } as Record<number, number>)[Number(data.rpymntFrqncy)] ?? 3;
    const p = (x: number) => String(x).padStart(2, '0');
    const month = (add: number) => { const d = new Date(Number(dsb[1]), Number(dsb[2]) - 1 + add, 1); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-01`; };
    data.rpStrtDt = month(grace);
    data.rpEndDt = month(grace + (n - 1) * every);
  }

  /** If the stage was submitted and an approver holds the task, the index of that approver's first step after the submit. */
  private async pendingStart(from: FastStage, begin: number, log: (m: string) => void): Promise<number | undefined> {
    const next = STAGES[STAGES.indexOf(from) + 1] as Exclude<FastStage, 'disbursement'> | undefined;
    const end = next && this.t.stageStart[next] > 0 ? this.t.stageStart[next] : this.t.steps.length;
    let submit = -1;
    for (let i = begin; i < end; i++) if (this.t.steps[i].method !== 'GET' && /submit/i.test(this.t.steps[i].url)) submit = i;
    if (submit < 0) return undefined;
    const seen = new Set<string>();
    for (let i = submit + 1; i < end; i++) {
      const role = this.t.steps[i].role;
      if (role === 'RO' || seen.has(role)) continue;
      seen.add(role);
      const r = await (await this.as(role)).get('/api/tsk/get-my-tsks');
      if ((await r.text()).includes(`"${this.name}"`)) {
        log(`  - already submitted: waiting with ${role}, continuing from there`);
        return i;
      }
    }
    return undefined;
  }

  /** Replays the read calls before `begin` (those that need no ID) and learns every ID of our institution in them. */
  private async learnExisting(begin: number, log: (m: string) => void) {
    // also the read calls at the very start of the stage (e.g. the approved-leads list that gives the onboarding id)
    let upto = begin;
    while (upto < this.t.steps.length && this.t.steps[upto].method === 'GET') upto++;
    for (let i = 0; i < upto; i++) {
      const st = this.t.steps[i];
      if (st.method !== 'GET' || !st.resp || /(?<![w.])d{3,6}(?![w.d])/.test(st.url.split('?')[0])) continue;
      const res = await this.send(st);
      if (res.status() >= 400) continue;
      this.learnAll(st, await res.text());
    }
    log(`  - existing institution: ${this.map.size} IDs learnt from the website`);
  }
  private learnAll(step: Step, newText: string) {
    const o = parse(step.resp); const n = parse(newText);
    if (o === undefined || n === undefined) return;
    const tail = this.oldStamp.slice(-6);
    const walk = (v: J, trail: (string | number)[], ours: boolean, inList: boolean) => {
      if (idLike(v)) {
        if ((ours || !inList) && !this.map.has(String(v))) { const val = this.follow(o, n, trail); if (val !== undefined && val !== null) this.map.set(String(v), String(val)); }
      } else if (Array.isArray(v)) {
        v.forEach((x, i) => { const t = JSON.stringify(x); walk(x, [...trail, i], t.includes(this.oldName) || t.includes(tail), true); });
      } else if (isObj(v)) Object.entries(v).forEach(([k, x]) => walk(x, [...trail, k], ours, inList));
    };
    walk(o, [], false, false);
  }

  /**
   * Where an existing institution stands. Returns the stage to continue from, or undefined if the name is not on the website.
   * Status 902 = approved.
   */
  async detectStage(): Promise<FastStage | 'done' | undefined> {
    const get = async (role: Role, p: string) => { const r = await (await this.as(role)).get(p); try { return JSON.parse(await r.text()); } catch { return undefined; } };
    const has = (x: J) => JSON.stringify(x).includes(`"${this.name}"`);
    const leads = await get('RO', '/api/leads/get-aprvd-lead-list');
    const lead = (Array.isArray(leads) ? leads : []).find(has);
    if (!lead) {
      const all = await get('RO', '/api/leads/get-lead-list');
      const list = Array.isArray(all) ? all : (all?.content ?? all?.data ?? []);
      if ((list as J[]).some(has)) throw new Error(`"${this.name}" exists but its lead is not approved yet: approve the lead first (or use a new name)`);
      return undefined;
    }
    // 765 = rejected (permanent): nothing can continue.
    if (Number(lead.stsKey) === 765) throw new Error(`"${this.name}": onboarding was REJECTED on the website; it cannot continue. Use a new name.`);
    if (Number(lead.stsKey) !== 902) return 'onboarding';
    const cps = await get('RO', '/api/crdt-prpsl/get-crd-list');
    const cp = (Array.isArray(cps) ? cps : []).find(has);
    if (cp && Number(cp.stsKey) === 765) throw new Error(`"${this.name}": credit proposal was REJECTED on the website; it cannot continue. Use a new name.`);
    if (!cp || Number(cp.stsKey) !== 902) return 'cp';
    const fols = await get('AM', '/api/crdt-prpsl/get-crdt-fo-ltr');
    const fol = (Array.isArray(fols) ? fols : []).find(has);
    if (!fol || Number(fol.stsKey) !== 902) return 'fol';
    return 'disbursement';
  }

  // ---------- HTTP ----------
  private async as(role: Role): Promise<APIRequestContext> {
    if (this.ctx.has(role)) return this.ctx.get(role)!;
    const kc = await request.newContext({ ignoreHTTPSErrors: true });
    // Login, retried on a dropped connection (ECONNRESET / socket hang up).
    let res!: Awaited<ReturnType<APIRequestContext['post']>>;
    for (let attempt = 1; ; attempt++) {
      try {
        res = await kc.post(KC_TOKEN_URL, { form: { grant_type: 'password', client_id: KC_CLIENT_ID, username: USERS[role], password: PASS, scope: 'openid' } });
        break;
      } catch (e) {
        if (attempt >= 3) throw e;
        await new Promise((r) => setTimeout(r, 3000));
      }
    }
    const token = ((await res.json().catch(() => ({}))) as { access_token?: string })?.access_token;
    await kc.dispose();
    if (!token) throw new Error(`login failed for ${role} (${USERS[role]}): HTTP ${res.status()}`);
    const c = await request.newContext({ baseURL: BASE_URL, ignoreHTTPSErrors: true, extraHTTPHeaders: { Authorization: `Bearer ${token}` } });
    this.ctx.set(role, c);
    return c;
  }

  /**
   * Asks the website which FOL documents can still be uploaded and uploads the ones not there yet,
   * using the form of a recorded FOL document upload. Returns true if something was uploaded.
   */
  private async uploadMissingFolDocs(step: Step, log: (m: string) => void): Promise<boolean> {
    const fol = this.map.get(String(step.form?.crdtFoLtrSeq)) ?? String(step.form?.crdtFoLtrSeq ?? '');
    if (!fol) return false;
    const api = await this.as(step.role);
    const info = parse(await (await api.get(`/api/crdt-prpsl/fo-ltr/get-fo-ltr-doc?crdtFoLtrSeq=${fol}`)).text()) as { uploadableDocSeqs?: number[]; docs?: { docSeq: number }[] } | undefined;
    const have = new Set((info?.docs ?? []).map((d) => d.docSeq));
    const missing = (info?.uploadableDocSeqs ?? []).filter((d) => !have.has(d));
    const sample = this.t.steps.find((s) => /fo-ltr\/save-doc/.test(s.url) && s.form && String(s.form.sgndCpyFlg) === '0' && Number(s.form.docSeq) >= 23 && Number(s.form.docSeq) <= 33);
    if (!missing.length || !sample?.form) return false;
    for (const docSeq of missing) {
      const multipart: Record<string, string | { name: string; mimeType: string; buffer: Buffer }> = {};
      for (const [k, v] of Object.entries(sample.form)) {
        multipart[k] = typeof v === 'string' ? String(this.subst(v)) : { name: `cp_doc_${docSeq}.pdf`, mimeType: 'application/pdf', buffer: makePdf(`cp_doc_${docSeq}`) };
      }
      multipart.crdtFoLtrSeq = fol;
      multipart.docSeq = String(docSeq);
      // Site rule (Dec-2026): CP documents are per repayment term (17 Conventional / 18 Islamic).
      for (const term of ['17', '18']) {
        const r = await api.fetch(this.url(sample.url), { method: 'POST', multipart: { ...multipart, rpymntTrm: term } });
        const out = (await r.text()).replace(/\s+/g, ' ');
        if (!/"error"/.test(out)) log(`  - FOL document type ${docSeq} (new on the website, term ${term}) uploaded`);
      }
    }
    return true;
  }

  private async send(step: Step, extra?: Record<string, string>) {
    const api = await this.as(step.role);
    const url = this.url(step.url);
    if (step.method === 'GET') return api.get(url);
    if (step.form) {
      const multipart: Record<string, string | { name: string; mimeType: string; buffer: Buffer }> = {};
      for (const [k, v] of Object.entries(step.form)) {
        if (typeof v === 'string') multipart[k] = String(this.subst(v));
        else {
          const name = this.text(v.file);
          multipart[k] = /pdf/.test(v.type) ? { name, mimeType: 'application/pdf', buffer: makePdf(name) } : { ...pngFile(name), name, mimeType: v.type || 'image/png' };
        }
      }
      if (extra) Object.assign(multipart, extra);
      // Site rule (Dec-2026): every person has a Corporate Person Type and onboarding needs a ChairPerson.
      // 5555 = ChairPerson (the director), 5556 = Member (UBO, key management).
      if (/save-corporate-person/.test(step.url) && !('crprtPrsnTyp' in multipart)) multipart.crprtPrsnTyp = String(step.form.prsnTyp) === '2' ? '5555' : '5556';
      return api.fetch(url, { method: step.method, multipart });
    }
    const data = step.body === undefined ? undefined : this.subst(parse(step.body) ?? step.body);
    if (process.env.MANNUAL_TERMS && isObj(data)) this.onlyTerm(data);
    if (/save-trm-params/.test(step.url) && isObj(data)) this.repaymentDates(data);
    if (process.env.MANNUAL_TRACE?.split(',').includes(String(this.t.steps.indexOf(step)))) console.log(`    TRACE ${url} SENT ${JSON.stringify(data).slice(0, 700)}`);
    return api.fetch(url, { method: step.method, data });
  }

  private async alreadySaved(step: Step): Promise<boolean> {
    const isPerson = /save-corporate-person/.test(step.url) && step.form;
    const isCmt = /save-cmt-mmbrs/.test(step.url) && /"cmtSeq":null/.test(step.body ?? '');
    if (!isPerson && !isCmt) return false;
    const seq = isPerson ? String(this.subst(step.form!.crptOnbrdngSeq as string)) : String((this.subst(parse(step.body)) as any).crptOnbrdngSeq);
    const api = await this.as(step.role);
    const list = parse(await (await api.get(this.url(isPerson ? `/api/onboarding/all-corporate-persons/${seq}` : `/api/onboarding/all-cmt/${seq}`))).text());
    if (process.env.MANNUAL_DEBUG) console.log(`    alreadySaved seq=${seq} cnc=${isPerson ? this.subst(step.form!.cnc as string) : ""} list=${Array.isArray(list) ? list.map((p: any) => p.cnc ?? p.cmtNm).join(",") : "?"}`);
    if (!Array.isArray(list)) return false;
    const hit = isPerson
      ? list.find((p: any) => p.flNm === this.subst(step.form!.flNm as string) && p.prsnTyp === Number(step.form!.prsnTyp) && p.delFlg !== 1)
      : list.find((c: any) => c.cmtNm === (this.subst(parse(step.body)) as any).cmtNm && c.delFlg !== 1);
    if (!hit) return false;
    const tok = step.produces?.[0];
    if (tok) this.map.set(tok, String(isPerson ? hit.prsnSeq : hit.cmtSeq));
    return true;
  }

  /** Runs every call up to and including `until`. */
  /** waitAt: stop when the record is waiting for this role (e.g. AVP), before any of its calls. */
  async run(until: FastStage, log = console.log, waitAt?: string, from: FastStage = 'lead') {
    // 'fol' / 'disbursement' = every call of this template (the disbursement template is a separate file)
    let end = until === 'fol' || until === 'disbursement' ? this.t.steps.length : this.t.stageStart[STAGES[STAGES.indexOf(until) + 1] as Exclude<FastStage, 'disbursement'>];
    if (waitAt) {
      // look inside the last stage only (e.g. CM also approves onboarding, but cp:cm means the CP waiting for CM)
      const from0 = until === 'fol' || until === 'disbursement' ? (until === 'fol' && this.t.stageStart.fol > 0 ? this.t.stageStart.fol : 0) : this.t.stageStart[until];
      const i = this.t.steps.findIndex((s, k) => k >= from0 && s.role === waitAt);
      if (i < 0) throw new Error(`no step for role ${waitAt} in this template (roles: ${[...new Set(this.t.steps.map((s) => s.role))].join(', ')})`);
      end = i;
    }
    const t0 = Date.now();
    // Existing institution: learn its IDs from the read calls of the earlier stages, then start at `from`.
    let begin = from === 'lead' || from === 'disbursement' ? 0 : this.t.stageStart[from];
    // Already submitted and waiting with an approver: start at that approver's step.
    if (begin > 0) begin = (await this.pendingStart(from, begin, log)) ?? begin;
    if (begin > 0) await this.learnExisting(begin, log);
    this.resumingFol = from === 'fol' && begin > 0;
    // MANNUAL_DRAFT=1: fill the last stage but stop before its submit (no approval chain).
    if (process.env.MANNUAL_DRAFT === '1' && until !== 'fol' && until !== 'disbursement') {
      const st = this.t.stageStart[until as Exclude<FastStage, 'disbursement'>];
      const sub = this.t.steps.findIndex((x, k) => k >= st && k < end && x.method !== 'GET' && /submit/i.test(x.url));
      if (sub > 0) end = sub;
    }
    let stage: FastStage = from === 'disbursement' ? 'lead' : from;
    for (let i = begin; i < end; i++) {
      const step = this.t.steps[i];
      const s = (Object.entries(this.t.stageStart) as [FastStage, number][]).filter(([, v]) => v <= i).pop()?.[0] ?? 'lead';
      if (s !== stage && until !== 'disbursement') { log(`  ✓ ${stage} done (${((Date.now() - t0) / 1000).toFixed(1)}s)`); stage = s; }
      // Depends on an upload that was skipped (document type removed / not applicable to this CP): skip it as well.
      const uses = JSON.stringify([step.url, step.body ?? '', step.form ?? '']);
      const deadHit = [...this.dead].find((d) => new RegExp('(?<![0-9])' + d + '(?![0-9])').test(uses));
      if (deadHit) { log(`  - [${i + 1}/${end}] skipped (needs document ${deadHit} that was not applicable)`); (step.produces ?? []).forEach((t) => this.dead.add(t)); continue; }
      // Continuing an onboarding: a person (same name and type) or committee (same name) that is already saved is not added twice.
      if (begin > 0 && await this.alreadySaved(step)) { log(`  - [${i + 1}/${end}] already saved`); continue; }
      // A read that must provide IDs may need a moment (the website creates records in the background): retry.
      for (let attempt = 1; ; attempt++) {
        const res = await this.send(step);
        const text = await res.text();
        // The website also reports some failures as HTTP 200 with {"error": "..."}.
        const appError = /^\s*\{\s*"error"\s*:/.test(text);
        if (res.status() >= 400 || appError) {
          // Site rule (Dec-2026): FOL CP documents / legal opinion need the repayment term: send once per term of the CP.
          if (/rpymntTrm is required/i.test(text)) {
            let ok = 0; let needDocs = false;
            for (const term of ['17', '18']) {
              const r2 = await this.send(step, { rpymntTrm: term });
              const t2 = await r2.text();
              if (r2.status() < 400 && !/^\s*\{\s*"error"/.test(t2)) { ok++; this.learn(step, t2); }
              else if (/legal opinion can only be uploaded/i.test(t2)) needDocs = true;
              else if (!/not applicable|no (conventional|islamic) term|not part of|does not have/i.test(t2)) log(`  ! [${i + 1}/${end}] term ${term}: ${t2.slice(0, 120)}`);
            }
            if (ok && !needDocs) { log(`  - [${i + 1}/${end}] uploaded per repayment term (${ok})`); break; }
            // the legal opinion waits for documents the website added since the recording: upload them, then try again
            if (needDocs && attempt < 3 && (await this.uploadMissingFolDocs(step, log))) continue;
            if (ok) break;
          }
          // FOL documents the website added since the recording (e.g. a new CP document type): upload them, then retry.
          if (/legal opinion can only be uploaded|can only be uploaded when the FO letter is pending/i.test(text) && attempt < 3 && (await this.uploadMissingFolDocs(step, log))) continue;
          // A document type that the website has since removed from its setup: skip that upload.
          if (/document not found against the doc type/i.test(text)) {
            log(`  - [${i + 1}/${end}] document type ${step.form?.docTyp ?? ''} no longer on the website: upload skipped`);
            (step.produces ?? []).forEach((t) => this.dead.add(t));
            break;
          }
          // Existing FOL further along than this step: the step was done before, go on.
          if (this.resumingFol && !/legal opinion/i.test(text) && /in its current status|can only be (uploaded|approved|printed)|already (been )?(uploaded|approved|printed|submitted)|not ready for|not in (the )?(right|correct|valid) (status|state)/i.test(text)) {
            log(`  - [${i + 1}/${end}] already done on the website (${text.replace(/^.*"error":"|"}\s*$/g, '').slice(0, 70)}): skipped`);
            (step.produces ?? []).forEach((t) => this.dead.add(t));
            break;
          }
          // A document that does not apply to this credit proposal (e.g. a Conventional document when the CP is Islamic only).
          if (/is not applicable to the terms of this credit proposal/i.test(text)) {
            log(`  - [${i + 1}/${end}] ${text.replace(/^.*"error":"|"}\s*$/g, '').slice(0, 90)}: skipped`);
            (step.produces ?? []).forEach((t) => this.dead.add(t));
            break;
          }
          if (step.method === 'GET' && attempt < 8) { await new Promise((r) => setTimeout(r, 1000)); continue; }
          // Server briefly down / restarting (gateway errors): wait and try again.
          if ([502, 503, 504].includes(res.status()) && attempt < 12) {
            log(`  ! [${i + 1}/${end}] HTTP ${res.status()} (server not reachable), retrying in 5 s…`);
            await new Promise((r) => setTimeout(r, 5000));
            continue;
          }
          throw new Error(`[${i + 1}/${end}] ${step.role} ${step.method} ${this.url(step.url)} -> HTTP ${res.status()}: ${text.replace(/\s+/g, ' ').slice(0, 300)}`);
        }
        const missing = this.learn(step, text);
        if (process.env.MANNUAL_TRACE?.split(',').includes(String(i))) log(`    TRACE RESP ${text.slice(0, 500)}`);
        if (process.env.MANNUAL_DEBUG && step.produces) log(`    [${i + 1}] ${step.method} ${this.url(step.url)} -> ${res.status()} ${text.slice(0, 250)}`);
        if (!missing.length) break;
        if (step.method === 'GET' && attempt < 10) { await new Promise((r) => setTimeout(r, 1000)); continue; }
        // Not fatal: the old value is kept; if it was a real ID the next call fails with a clear message.
        log(`  ! [${i + 1}/${end}] ${step.method} ${this.url(step.url)}: kept old value for ${missing.join(', ')}`);
        break;
      }
    }
    log(`  ✓ ${until === 'disbursement' ? 'disbursement' : stage} done (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
    await Promise.all([...this.ctx.values()].map((c) => c.dispose()));
  }
}
