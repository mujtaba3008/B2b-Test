# Test results: disbursement

- Date: 09/12/2026, 12:44:48
- Overall: **PASSED**  (pass 1, fail 0, known defects 0, skipped 0)
- Run options: E2E_INSTITUTION=Auto Inst 1796802256610, E2E_REJECT_BY=COO

| # | Module | Test case | Result | Time |
|---|---|---|---|---|
| 1 | disbursement | Disbursement module: request, 7-level approval | PASS | 56s |

## 1. Disbursement module: request, 7-level approval — PASS

- ok: RO adds agreed action plans in Monitoring (before disbursement)
- ok: RO submits a disbursement request (TC-DSB-001)
- ok: Disbursement: TL approves
- ok: Disbursement: PMD approves
- ok: Disbursement: COO rejects
- ok: Disbursement: RO sees status reject
