import { Browser, BrowserContextOptions, Page, test } from '@playwright/test';
import { BASE_URL, PASS, Role, USERS } from '../config/constants';
import { S } from '../config/selectors';
import { trackRequests, waitForQuiet } from './network';

type StorageState = Exclude<BrowserContextOptions['storageState'], string | undefined>;
const sessions = new Map<Role, StorageState>();

/** After opening '/', decide whether we landed on the login form (the Keycloak redirect may happen a moment after load). */
async function onLoginPage(page: Page): Promise<boolean> {
  const field = page.locator(S.login.username).first();
  const visible = () => field.waitFor({ state: 'visible', timeout: 15_000 }).then(() => true);
  // Stop at whichever comes first: the login form, or the app going quiet.
  const first = await Promise.race([visible(), waitForQuiet(page, { timeout: 15_000 }).then(() => false)]).catch(() => false);
  if (first || S.login.urlPattern.test(page.url())) return true;
  // Short grace period for a late client-side redirect to Keycloak.
  return field.waitFor({ state: 'visible', timeout: 1_000 }).then(() => true).catch(() => S.login.urlPattern.test(page.url()));
}

/** Log in on the current page (Keycloak or app login form). */
export async function signIn(page: Page, role: Role): Promise<void> {
  trackRequests(page);
  await page.goto('/');
  if (!(await onLoginPage(page))) return; // already signed in
  await submitLogin(page, role);
}

/** Fill and submit the login form that is already on screen. */
async function submitLogin(page: Page, role: Role): Promise<void> {
  const user = USERS[role];
  console.log(`[login] ${role} (${user})`);
  await page.locator(S.login.username).first().fill(user);
  await page.locator(S.login.password).first().fill(PASS);
  await page.locator(S.login.submit).first().click();
  try {
    await page.waitForURL((u) => !S.login.urlPattern.test(u.href), { timeout: 30_000 });
  } catch {
    const msg = await page.locator(S.login.error).first().textContent().catch(() => null);
    throw new Error(`Login failed for ${role} (${user}): ${msg?.trim() || 'still on the login page'}`);
  }
  await waitForQuiet(page);
}

/**
 * Runs `fn` as the given role in its own isolated browser context.
 * No logout needed between users; sessions are cached per role for speed.
 */
export async function asUser<T>(browser: Browser, role: Role, fn: (page: Page) => Promise<T>): Promise<T> {
  const context = await browser.newContext({
    baseURL: BASE_URL,
    ignoreHTTPSErrors: true,
    viewport: { width: 1440, height: 900 },
    storageState: sessions.get(role),
  });
  const page = await context.newPage();
  trackRequests(page);
  if (process.env.E2E_CAPTURE) captureApi(page, role, process.env.E2E_CAPTURE);
  try {
    await page.goto('/');
    if (await onLoginPage(page)) {
      await submitLogin(page, role); // already on the login form: no second page load
      sessions.set(role, await context.storageState());
    }
    return await fn(page);
  } catch (err) {
    const shot = await page.screenshot({ fullPage: true }).catch(() => null);
    if (shot) await test.info().attach(`failure-${role}.png`, { body: shot, contentType: 'image/png' });
    throw err;
  } finally {
    await context.close();
  }
}

/**
 * E2E_CAPTURE=<file>: records every API call of the website (role, method, url, request body, response)
 * as JSON lines. Used to build the fast API-only institution creator (/mannual).
 */
function captureApi(page: Page, role: Role, file: string) {
  const fs = require('fs') as typeof import('fs');
  // Multipart bodies are not exposed by Playwright: log FormData fields from inside the page instead.
  void page.addInitScript(() => {
    const open = XMLHttpRequest.prototype.open;
    const send = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.open = function (this: any, m: string, u: string | URL, ...rest: any[]) { this.__u = String(u); return (open as any).call(this, m, u, ...rest); };
    XMLHttpRequest.prototype.send = function (this: any, body?: any) {
      if (body instanceof FormData) {
        const out: Record<string, unknown> = {};
        body.forEach((v, k) => { out[k] = v instanceof File ? { file: v.name, type: v.type } : String(v).slice(0, 3000); });
        console.log('__FD__' + JSON.stringify({ url: this.__u, fields: out }));
      }
      return send.call(this, body);
    };
  });
  page.on('console', (m) => { const t = m.text(); if (t.startsWith('__FD__')) fs.appendFileSync(file, JSON.stringify({ t: Date.now(), role, formData: JSON.parse(t.slice(6)) }) + '\n'); });
  const bodies = new Map<object, Buffer | null>();
  page.on('request', (req) => { try { bodies.set(req, req.postDataBuffer()); } catch { /* streamed body */ } });
  page.on('requestfinished', async (req) => {
    const url = req.url();
    if (!/\/api\//.test(url) || /\.(js|css|png|svg|woff2?)(\?|$)/.test(url)) return;
    const res = await req.response().catch(() => null);
    const type = req.headers()['content-type'] ?? '';
    let body = '';
    try {
      const raw = bodies.get(req) ?? req.postDataBuffer();
      bodies.delete(req);
      if (raw) body = /multipart/.test(type) ? raw.toString('latin1').replace(/%PDF[\s\S]*?%%EOF|\x89PNG[\s\S]*?IEND\xaeB`\x82/g, '<file>').slice(0, 4000) : raw.toString('utf8').slice(0, 20000);
    } catch { /* no body */ }
    const text = res ? await res.text().catch(() => '') : '';
    const line = { t: Date.now(), role, method: req.method(), url: url.replace(/^https?:\/\/[^/]+/, ''), type: type.split(';')[0], status: res?.status(), body, resp: text.length > 400000 ? text.slice(0, 400000) : text };
    fs.appendFileSync(file, JSON.stringify(line) + '\n');
  });
}
