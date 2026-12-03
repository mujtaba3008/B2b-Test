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
