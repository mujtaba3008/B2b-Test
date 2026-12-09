# Test results: credit-proposal

- Date: 09/12/2026, 12:07:46
- Overall: **PASSED**  (pass 1, fail 0, known defects 0, skipped 0)
- Run options: E2E_INSTITUTION=Analysis Tufail B, E2E_REJECT_EACH=CM, E2E_USER_RO=tufail.ahmad

| # | Module | Test case | Result | Time |
|---|---|---|---|---|
| 1 | credit-proposal | Credit proposal module: RO fills 23 sections, submit, approve | PASS | 441s |

## 1. Credit proposal module: RO fills 23 sections, submit, approve — PASS

- ok: RO fills and submits the CP (LST-02, LST-06, DBC-07, SUB-01)
- ok: Credit proposal: TL approves
- ok: Credit proposal: PMD approves
- ok: Credit proposal: CO approves
- ok: Credit proposal: CM sends back
- ok: Credit proposal: RO sees status need more clarification/sent back/returned
- ok: Credit proposal: correct and resubmit (after CM send back)
- ok: Credit proposal: TL approves
- ok: Credit proposal: PMD approves
- ok: Credit proposal: CO approves
- ok: Credit proposal: CM approves
- ok: Credit proposal: VP_VCM approves
- ok: Credit proposal: CRCO approves
- ok: CP approved (APR-02)
