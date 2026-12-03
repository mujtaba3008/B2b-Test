# Test results: full-flow

- Date: 03/12/2026, 13:37:27
- Overall: **FAILED**  (pass 0, fail 1, known defects 0, skipped 4)
- Run options: E2E_CAPTURE=C:/Users/Mujju/Downloads/files (1)/b2b-lms-e2e/.artifacts/api-capture/clean.jsonl, E2E_STOP_AFTER=fol

| # | Module | Test case | Result | Time |
|---|---|---|---|---|
| 1 | full-flow | B2B LMS end-to-end: Lead -> Onboarding -> CP -> FOL -> Disbursement › 1. Lead: create, documents, term sheet, submit, approve | FAIL | 37s |
| 2 | full-flow | B2B LMS end-to-end: Lead -> Onboarding -> CP -> FOL -> Disbursement › 2. Onboarding: all tabs, submit, approve | SKIPPED | 0s |
| 3 | full-flow | B2B LMS end-to-end: Lead -> Onboarding -> CP -> FOL -> Disbursement › 3. Credit proposal: RO fills 23 sections, submit, approve | SKIPPED | 0s |
| 4 | full-flow | B2B LMS end-to-end: Lead -> Onboarding -> CP -> FOL -> Disbursement › 4. FOL (islamic flow) | SKIPPED | 0s |
| 5 | full-flow | B2B LMS end-to-end: Lead -> Onboarding -> CP -> FOL -> Disbursement › 5. Disbursement: request, 7-level approval | SKIPPED | 0s |

## 1. B2B LMS end-to-end: Lead -> Onboarding -> CP -> FOL -> Disbursement › 1. Lead: create, documents, term sheet, submit, approve — FAIL

- ok: RO creates and submits the lead (TC-L-004, 047, 055, 058)
- ok: Lead: TL approves
- FAIL: Lead: PMD approves

**Error:** Error: browserContext.storageState: Target crashed
