import { APIRequestContext, APIResponse, request } from '@playwright/test';
import { BASE_URL, HIERARCHIES, KC_CLIENT_ID, KC_TOKEN_URL, PASS, Role, USERS } from '../../shared/config/constants';
import { RunState } from '../../shared/utils/state';

/**
 * Optional API fast-path (LEAD_VIA_API=1). Uses the endpoints from the original
 * reference script; every call is checked so a failure surfaces immediately.
 */
export class ApiClient {
  private contexts: APIRequestContext[] = [];

  private async check(res: APIResponse, what: string): Promise<any> {
    if (!res.ok()) {
      throw new Error(`[API] ${what} failed: HTTP ${res.status()} ${(await res.text()).slice(0, 400)}`);
    }
    const text = await res.text();
    try { return text ? JSON.parse(text) : {}; } catch { return text; }
  }

  async token(role: Role): Promise<string> {
    const ctx = await request.newContext({ ignoreHTTPSErrors: true });
    try {
      const res = await ctx.post(KC_TOKEN_URL, {
        form: { grant_type: 'password', client_id: KC_CLIENT_ID, username: USERS[role], password: PASS, scope: 'openid' },
      });
      const body = await this.check(res, `token for ${role}`);
      if (!body.access_token) throw new Error(`[API] no access_token for ${role}`);
      return body.access_token as string;
    } finally {
      await ctx.dispose();
    }
  }

  async as(role: Role): Promise<APIRequestContext> {
    const ctx = await request.newContext({
      baseURL: BASE_URL,
      ignoreHTTPSErrors: true,
      extraHTTPHeaders: { Authorization: `Bearer ${await this.token(role)}` },
    });
    this.contexts.push(ctx);
    return ctx;
  }

  /** Create, submit and fully approve a lead. Returns the lead id. */
  async createApprovedLead(run: RunState): Promise<number> {
    const ro = await this.as('RO');
    const lead = await this.check(
      await ro.post('/api/leads/save-lead', {
        data: {
          data: {
            leadSeq: null,
            clntNm: run.institution,
            cntctNm: run.contactName,
            cntctNum: run.contactNumber,
            cntctEmail: run.email,
            leadCrtdDt: `${new Date().toISOString().slice(0, 10)}T00:00:00.000Z`,
            stsKey: 799,
            delFlg: 0,
          },
        },
      }),
      'save-lead',
    );
    const leadId: number | undefined = lead?.leadSeq ?? lead?.data?.leadSeq;
    if (!leadId) throw new Error(`[API] save-lead returned no leadSeq: ${JSON.stringify(lead).slice(0, 300)}`);
    console.log(`[API] lead ${leadId} created for ${run.institution}`);

    await this.check(await ro.post(`/api/leads/submit-lead/${leadId}/2`, { data: {} }), 'submit-lead');

    for (const role of HIERARCHIES.LEADS) {
      const api = await this.as(role);
      await this.check(
        await api.post('/api/leads/upd-lead-sts', { data: { entySeq: leadId, entyType: 2, cmmnt: `Approved by ${role}` } }),
        `lead approval by ${role}`,
      );
    }
    await this.check(
      await ro.post('/api/leads/apprv-lead', { data: { entySeq: leadId, entyType: 2, cmmnt: 'Approved' } }),
      'apprv-lead',
    );
    console.log(`[API] lead ${leadId} approved`);
    return leadId;
  }

  async dispose() {
    await Promise.all(this.contexts.map((c) => c.dispose()));
    this.contexts = [];
  }
}
