# Test results: full-flow

- Date: 03/12/2026, 13:38:11
- Overall: **FAILED**  (pass 1, fail 1, known defects 0, skipped 3)
- Run options: E2E_CAPTURE=C:/Users/Mujju/Downloads/files (1)/b2b-lms-e2e/.artifacts/api-capture/clean.jsonl, E2E_STOP_AFTER=fol

| # | Module | Test case | Result | Time |
|---|---|---|---|---|
| 1 | full-flow | B2B LMS end-to-end: Lead -> Onboarding -> CP -> FOL -> Disbursement › 1. Lead: create, documents, term sheet, submit, approve | PASS | 59s |
| 2 | full-flow | B2B LMS end-to-end: Lead -> Onboarding -> CP -> FOL -> Disbursement › 2. Onboarding: all tabs, submit, approve | FAIL | 70s |
| 3 | full-flow | B2B LMS end-to-end: Lead -> Onboarding -> CP -> FOL -> Disbursement › 3. Credit proposal: RO fills 23 sections, submit, approve | SKIPPED | 0s |
| 4 | full-flow | B2B LMS end-to-end: Lead -> Onboarding -> CP -> FOL -> Disbursement › 4. FOL (islamic flow) | SKIPPED | 0s |
| 5 | full-flow | B2B LMS end-to-end: Lead -> Onboarding -> CP -> FOL -> Disbursement › 5. Disbursement: request, 7-level approval | SKIPPED | 0s |

## 1. B2B LMS end-to-end: Lead -> Onboarding -> CP -> FOL -> Disbursement › 1. Lead: create, documents, term sheet, submit, approve — PASS

- ok: RO creates and submits the lead (TC-L-004, 047, 055, 058)
- ok: Lead: TL approves
- ok: Lead: PMD approves
- ok: Lead: VP_VCM approves
- ok: Lead: RO approves
- ok: Lead approved (TC-L-070)

## 2. B2B LMS end-to-end: Lead -> Onboarding -> CP -> FOL -> Disbursement › 2. Onboarding: all tabs, submit, approve — FAIL

- FAIL: RO completes onboarding (TC-O-005, 044, 057, 058, 095, 103, 108)

**Error:** Error: Onboarding submitted failed: × Please add at least one active member for committeeAudit and Risk Committee
