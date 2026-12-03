import { Page, Request } from '@playwright/test';

/**
 * Lightweight replacement for waitForLoadState('networkidle').
 * 'networkidle' never settles on apps that poll or keep long-lived requests open,
 * so every wait ran into its full timeout. Here we only track the page's own
 * API calls (xhr/fetch) and documents, and ignore requests that have been open
 * for a long time (polling / long-poll), so a wait returns as soon as the app is quiet.
 */
const TRACKED = new Set(['xhr', 'fetch', 'document']);
const STALE_MS = 8_000; // a request open longer than this is treated as background polling

const inflight = new WeakMap<Page, Map<Request, number>>();

export function trackRequests(page: Page): void {
  if (inflight.has(page)) return;
  const open = new Map<Request, number>();
  inflight.set(page, open);
  page.on('request', (r) => { if (TRACKED.has(r.resourceType())) open.set(r, Date.now()); });
  const done = (r: Request) => open.delete(r);
  page.on('requestfinished', done);
  page.on('requestfailed', done);
}

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Resolves once no tracked request has been in flight for `quietMs` (gives up silently after `timeout`). */
export async function waitForQuiet(page: Page, { quietMs = 400, timeout = 10_000 } = {}): Promise<void> {
  trackRequests(page);
  const open = inflight.get(page)!;
  const start = Date.now();
  let quietSince = 0;
  while (Date.now() - start < timeout && !page.isClosed()) {
    const now = Date.now();
    let busy = false;
    for (const t of open.values()) if (now - t < STALE_MS) { busy = true; break; }
    if (busy) quietSince = 0;
    else if (!quietSince) quietSince = now;
    else if (now - quietSince >= quietMs) return;
    await pause(50);
  }
}
