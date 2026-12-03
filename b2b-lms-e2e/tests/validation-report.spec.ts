import { test } from '@playwright/test';
import { BASE_URL } from '../shared/config/constants';
import { newReportDir, writeReport, ReportData } from '../shared/report/docx';
import { probeScreen } from '../shared/report/probe';
import { closeWithoutSaving, REPORT_MODULES, SCREENS } from '../shared/report/screens';
import { signIn } from '../shared/utils/session';

/**
 * FIELD VALIDATION REPORT (Word) for one module, made from the live website.
 *   REPORT_MODULE=leads|onboarding        which module
 *   REPORT_INSTITUTION="<name>"           record to open for screens of an existing record
 *                                         (leads: a lead in Draft; onboarding: a client not yet submitted)
 *   REPORT_SUGGEST=1                      add a "Suggestion" column (only when asked for)
 * Output: reports/<YYYY-MM-DD>/<module>_<HH-mm>/<module>_Validation_Report_<date>.docx (+ screenshots, data.json)
 * Nothing is saved on the website: values are typed, checked and put back; popups are cancelled.
 */
const module = (process.env.REPORT_MODULE ?? '').toLowerCase();
const institution = process.env.REPORT_INSTITUTION ?? '';

test(`Validation report: ${module || '(set REPORT_MODULE)'}`, async ({ page }) => {
  test.skip(!module, 'REPORT_MODULE not set (only runs when a report is asked for)');
  test.setTimeout(30 * 60_000);
  if (!SCREENS[module]) throw new Error(`Set REPORT_MODULE to one of: ${REPORT_MODULES.join(', ')}`);
  const dir = newReportDir(module);
  const data: ReportData = { module, site: BASE_URL, createdAt: new Date().toISOString(), institution: institution || undefined, screens: [] };
  await signIn(page, 'RO');

  for (const screen of SCREENS[module]) {
    if (screen.needsRecord && !institution) {
      data.screens.push({ screen: screen.name, findings: [], note: 'Skipped: needs an existing record (set REPORT_INSTITUTION).' });
      console.log(`  - ${screen.name}: skipped (no REPORT_INSTITUTION)`);
      continue;
    }
    await test.step(screen.name, async () => {
      try {
        const scope = await screen.open(page, institution);
        const result = await probeScreen(page, scope, screen.name, dir);
        data.screens.push(result);
        const missing = result.findings.filter((f) => !f.ok).length;
        console.log(`  ✓ ${screen.name}: ${new Set(result.findings.map((f) => f.field)).size} fields, ${result.findings.length} checks, ${missing} missing validations`);
      } catch (e) {
        data.screens.push({ screen: screen.name, findings: [], note: `Could not open this screen: ${String((e as Error).message).split('\n')[0]}` });
        console.log(`  ! ${screen.name}: ${String((e as Error).message).split('\n')[0]}`);
      }
      await closeWithoutSaving(page);
      await page.goto('/dashboard').catch(() => {}); // leave without saving
    });
  }

  const file = await writeReport(dir, data, process.env.REPORT_SUGGEST === '1');
  console.log(`\nReport: ${file}\n`);
});
