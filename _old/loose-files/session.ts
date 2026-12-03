import { Browser, BrowserContextOptions, Page, test } from '@playwright/test';
import { BASE_URL, PASS, Role, USERS } from '../config/constants';
import { S } from '../config/selectors';

type StorageState = Exclude<BrowserContextOptions['storageState'], string | undefined>;
const sessions = new Map<Role, StorageState>();

async function onLoginPage(page: Page): Promise<boolean> {
  await page.waitForLoadState('networkidle').catch(() => {});
  if (S.login.urlPattern.test(page.url())) return true;
  return page.locator(S.login.username).first().isVisible().catch(() => false);
}

/** Log in on the current page (Keycloak or app login form). */
export async function signIn(page: Page, role: Role): Promise<void> {
  const user = USERS[role];
  await page.goto('/');
  if (!(await onLoginPage(page))) return; // already signed in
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
  await page.waitForLoadState('networkidle').catch(() => {});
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
  try {
    await page.goto('/');
    if (await onLoginPage(page)) {
      await signIn(page, role);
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
