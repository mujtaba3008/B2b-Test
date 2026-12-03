# Test results: full-flow

- Date: 03/12/2026, 13:18:41
- Overall: **FAILED**  (pass 0, fail 1, known defects 0, skipped 4)
- Run options: E2E_CAPTURE=C:/Users/Mujju/Downloads/files (1)/b2b-lms-e2e/.artifacts/api-capture/full2.jsonl, E2E_INSTITUTION=Auto Inst 1796285063718, E2E_START_AT=onboarding, E2E_STOP_AFTER=fol

| # | Module | Test case | Result | Time |
|---|---|---|---|---|
| 1 | full-flow | B2B LMS end-to-end: Lead -> Onboarding -> CP -> FOL -> Disbursement › 1. Lead: create, documents, term sheet, submit, approve | SKIPPED | 0s |
| 2 | full-flow | B2B LMS end-to-end: Lead -> Onboarding -> CP -> FOL -> Disbursement › 2. Onboarding: all tabs, submit, approve | FAIL | 48s |
| 3 | full-flow | B2B LMS end-to-end: Lead -> Onboarding -> CP -> FOL -> Disbursement › 3. Credit proposal: RO fills 23 sections, submit, approve | SKIPPED | 0s |
| 4 | full-flow | B2B LMS end-to-end: Lead -> Onboarding -> CP -> FOL -> Disbursement › 4. FOL (islamic flow) | SKIPPED | 0s |
| 5 | full-flow | B2B LMS end-to-end: Lead -> Onboarding -> CP -> FOL -> Disbursement › 5. Disbursement: request, 7-level approval | SKIPPED | 0s |

## 2. B2B LMS end-to-end: Lead -> Onboarding -> CP -> FOL -> Disbursement › 2. Onboarding: all tabs, submit, approve — FAIL

- FAIL: RO completes onboarding (TC-O-005, 044, 057, 058, 095, 103, 108)

**Error:** Error: button /^\s*save member\s*$/i is disabled expect(locator).toBeEnabled() failed Locator: getByRole('button', { name: /^\s*save member\s*$/i }).first() Expected: enabled Received: disabled Timeout: 15000ms Call log: - button /^\s*save member\s*$/i is disabled getByRole('button', { name: /^\s*sa
