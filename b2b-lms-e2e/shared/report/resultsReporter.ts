import type { FullResult, Reporter, TestCase, TestResult, TestStep } from '@playwright/test/reporter';
import fs from 'fs';
import path from 'path';

/**
 * Writes a readable result file after every run:
 *   results/<YYYY-MM-DD>/<HH-mm-ss>_<module(s)>.md
 * with the run options, every test case, its steps, PASS/FAIL and the first error line.
 */
const p = (n: number) => String(n).padStart(2, '0');
const moduleOf = (file: string) => {
  const m = file.replace(/\\/g, '/').match(/modules\/([^/]+)\/|tests\/([^/.]+)/);
  return (m?.[1] ?? m?.[2] ?? 'run').replace(/^full-flow$/, 'full-flow');
};
const clean = (s: string) => s.replace(/\u001b\[[0-9;]*m/g, '').replace(/\|/g, '/').replace(/\s+/g, ' ').trim();

interface Row { module: string; title: string; status: string; ms: number; error: string; steps: string[] }

export default class ResultsReporter implements Reporter {
  private rows: Row[] = [];
  private start = new Date();

  onBegin() {
    this.start = new Date();
  }

  onTestEnd(test: TestCase, result: TestResult) {
    const expectedFail = test.expectedStatus === 'failed';
    const status = result.status === 'skipped' ? 'SKIPPED'
      : result.status === test.expectedStatus ? (expectedFail ? 'KNOWN DEFECT' : 'PASS') : 'FAIL';
    const steps: string[] = [];
    const walk = (s: TestStep, depth: number) => {
      if (s.category !== 'test.step') return;
      steps.push(`${'  '.repeat(depth)}- ${s.error ? 'FAIL' : 'ok'}: ${clean(s.title)}`);
      s.steps.forEach((c) => walk(c, depth + 1));
    };
    result.steps.forEach((s) => walk(s, 0));
    this.rows.push({
      module: moduleOf(test.location.file),
      title: test.titlePath().slice(3).join(' › ') || test.title,
      status,
      ms: result.duration,
      error: result.error ? clean(String(result.error.message ?? '')).slice(0, 300) : '',
      steps,
    });
  }

  onEnd(result: FullResult) {
    if (!this.rows.length) return;
    const d = this.start;
    const dir = path.join(process.cwd(), 'results', `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`);
    fs.mkdirSync(dir, { recursive: true });
    const modules = [...new Set(this.rows.map((r) => r.module))];
    const file = path.join(dir, `${p(d.getHours())}-${p(d.getMinutes())}-${p(d.getSeconds())}_${modules.join('+')}.md`);
    const count = (s: string) => this.rows.filter((r) => r.status === s).length;
    const opts = Object.entries(process.env).filter(([k]) => /^(E2E_|STOP_AT|REPORT_|HEADED)/.test(k) && k !== 'E2E_RUN_ID').map(([k, v]) => `${k}=${v}`);
    const lines = [
      `# Test results: ${modules.join(', ')}`,
      '',
      `- Date: ${d.toLocaleString('en-GB')}`,
      `- Overall: **${result.status.toUpperCase()}**  (pass ${count('PASS')}, fail ${count('FAIL')}, known defects ${count('KNOWN DEFECT')}, skipped ${count('SKIPPED')})`,
      `- Run options: ${opts.length ? opts.join(', ') : '(none)'}`,
      '',
      '| # | Module | Test case | Result | Time |',
      '|---|---|---|---|---|',
      ...this.rows.map((r, i) => `| ${i + 1} | ${r.module} | ${clean(r.title)} | ${r.status} | ${(r.ms / 1000).toFixed(0)}s |`),
      '',
    ];
    for (const [i, r] of this.rows.entries()) {
      if (!r.steps.length && !r.error) continue;
      lines.push(`## ${i + 1}. ${clean(r.title)} — ${r.status}`, '', ...r.steps, ...(r.error ? ['', `**Error:** ${r.error}`] : []), '');
    }
    fs.writeFileSync(file, lines.join('\n'));
    console.log(`\nResults saved: ${path.relative(process.cwd(), file)}`);
  }

  printsToStdio() {
    return false;
  }
}
