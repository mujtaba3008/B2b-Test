import { Locator, Page } from '@playwright/test';
import { BasePage } from '../BasePage';
import { S } from '../config/selectors';
import { LeadsPage } from '../../modules/leads/LeadsPage';
import { OnboardingPage } from '../../modules/onboarding/OnboardingPage';

/**
 * Screens with input fields, per module. Each `open` brings the screen up fresh and returns
 * the element that holds its fields. Popups are opened but never saved.
 * `needsRecord`: the screen belongs to an existing record (REPORT_INSTITUTION).
 */
export interface Screen {
  name: string;
  needsRecord?: boolean;
  open: (page: Page, institution: string) => Promise<Locator>;
}

/** Innermost visible popup that has form fields and a Save/Cancel button. */
async function popup(page: Page): Promise<Locator> {
  const pop = page.locator('div')
    .filter({ has: page.getByRole('button', { name: /^\s*(save|cancel|submit)\s*$/i }) })
    .filter({ has: page.locator('input:not([type=hidden]), select, textarea') })
    .last();
  await pop.waitFor({ state: 'visible', timeout: 15_000 });
  return pop;
}

const main = (page: Page) => page.locator('main').last();

async function onboardingTab(page: Page, institution: string, tab: RegExp) {
  const ob = new OnboardingPage(page, "");
  await ob.open(institution);
  await ob.openTab(tab);
  return ob;
}

export const SCREENS: Record<string, Screen[]> = {
  leads: [
    { name: 'Add New Lead form', open: async (page) => { await new LeadsPage(page).openNewLeadForm(); return main(page); } },
    {
      name: 'Lead - Upload Document popup', needsRecord: true,
      open: async (page, inst) => {
        const l = new LeadsPage(page);
        await l.openForEdit(inst);
        await l.openTab(S.tabs.leadDocuments);
        await l.click(/^\s*upload (document|attachment)s?\s*$/i);
        return popup(page);
      },
    },
    {
      name: 'Lead - Term Sheet', needsRecord: true,
      open: async (page, inst) => {
        const l = new LeadsPage(page);
        await l.openForEdit(inst);
        await l.openTab(S.tabs.termSheet);
        await l.clickIfVisible(/add new section/i);
        return main(page);
      },
    },
  ],
  onboarding: [
    { name: 'Corporate', needsRecord: true, open: async (page, inst) => { await onboardingTab(page, inst, S.tabs.ob.corporate); return main(page); } },
    { name: 'KYC', needsRecord: true, open: async (page, inst) => { await onboardingTab(page, inst, S.tabs.ob.kyc); return main(page); } },
    ...([
      ['UBOs - Add UBO popup', S.tabs.ob.ubos, /add ubo/i],
      ['Directors - Add Director popup', S.tabs.ob.directors, /add directors?/i],
      ['Key Management - Add popup', S.tabs.ob.keyManagement, /add key management/i],
      ['Committee - Add Committee popup', S.tabs.ob.committees, /^\s*\+?\s*add committee\s*$/i],
      ['Documents - Upload Document popup', S.tabs.ob.documents, /^\s*upload (document|attachment)s?\s*$/i],
    ] as const).map(([name, tab, button]) => ({
      name, needsRecord: true,
      open: async (page: Page, inst: string) => {
        const ob = await onboardingTab(page, inst, tab);
        await ob.click(button);
        return popup(page);
      },
    })),
  ],
};

export const REPORT_MODULES = Object.keys(SCREENS);

/** Closes a popup without saving (Cancel / ✕ / Escape). */
export async function closeWithoutSaving(page: Page) {
  const b = new BasePage(page);
  if (!(await b.clickIfVisible(/^\s*cancel\s*$/i))) await page.keyboard.press('Escape').catch(() => {});
}
