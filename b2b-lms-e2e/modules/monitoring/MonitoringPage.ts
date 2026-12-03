import { expect } from '@playwright/test';
import { BasePage } from '../../shared/BasePage';

/** Agreed action plans added for the client before its disbursement (Monitoring > Open Monitoring). */
const PLANS: Array<[string, string, RegExp]> = [
  ['Quarterly financial statements submitted on time', 'Verified during field visit (automation)', /^compliant$/i],
  ['Portfolio at risk above the agreed threshold', 'Follow up next quarter (automation)', /^partially compliant$/i],
  ['Board approved collection policy pending', 'Due by next review (automation)', /^due action$/i],
];

export class MonitoringPage extends BasePage {
  /** Monitoring list -> client row -> "Open Monitoring". */
  async open(institution: string) {
    await this.page.goto('/monitoring');
    await this.waitIdle();
    await this.page.getByPlaceholder(/search/i).first().fill(institution);
    await this.waitIdle();
    const row = this.page.locator('main tbody tr').filter({ hasText: new RegExp(`^\\s*\\d+\\s+${institution}\\s`, 'i') }).first();
    await row.getByRole('button', { name: /open monitoring/i }).click();
    await this.waitIdle();
    await expect(this.page.getByText(/monitoring visit date/i).first()).toBeVisible();
  }

  /** Adds the agreed action plans and saves them. Skips when plans are already saved this year (E2E_MON_FORCE=1 adds again). */
  async addActionPlans(institution: string) {
    await this.open(institution);
    const main = this.page.locator('main').last();
    if (!process.env.E2E_MON_FORCE && !(await main.getByText(/no action plan saved/i).isVisible().catch(() => false))) {
      console.log('  - action plans already saved for this client this year: skipped');
      return;
    }
    await this.setDate(main.getByPlaceholder('dd/mm/yyyy').first(), new Date());
    const desc = main.getByPlaceholder(/what was observed/i);
    for (let i = 0; i < PLANS.length; i++) {
      if ((await desc.count()) <= i) await main.getByRole('button', { name: /add action plan/i }).click();
      const [d, remarks, status] = PLANS[i];
      await desc.nth(i).fill(d);
      const card = desc.nth(i).locator('xpath=ancestor::*[.//select][1]');
      await card.locator('input[type=text]:not([placeholder*="observed" i])').first().fill(remarks).catch(() => {});
      await this.chooseIn(card.locator('select').first(), status);
    }
    await this.saveStep(/^\s*save action plan\s*$/i, `${PLANS.length} action plans saved`);
  }
}
