# Test results: onboarding

- Date: 09/12/2026, 11:54:57
- Overall: **FAILED**  (pass 0, fail 1, known defects 0, skipped 0)
- Run options: E2E_INSTITUTION=Analysis Tufail B, E2E_REJECT_EACH=CO, E2E_USER_RO=tufail.ahmad

| # | Module | Test case | Result | Time |
|---|---|---|---|---|
| 1 | onboarding | Onboarding module: all tabs, submit, approve | FAIL | 106s |

## 1. Onboarding module: all tabs, submit, approve — FAIL

- ok: RO completes onboarding (TC-O-005, 044, 057, 058, 095, 103, 108)
- ok: Onboarding: TL approves
- ok: Onboarding: PMD approves
- ok: Onboarding: CO sends back
- ok: Onboarding: RO sees status need more clarification/sent back/returned
- FAIL: Onboarding: correct and resubmit (after CO send back)

**Error:** Error: Onboarding: correction saved (Registered Address) failed: × Registered address must contain only letters, digits, spaces and # , - / . (not only spaces).
