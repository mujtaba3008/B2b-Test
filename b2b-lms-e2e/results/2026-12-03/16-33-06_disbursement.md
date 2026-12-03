# Test results: disbursement

- Date: 03/12/2026, 16:33:06
- Overall: **FAILED**  (pass 0, fail 1, known defects 0, skipped 0)
- Run options: E2E_INSTITUTION=HSM

| # | Module | Test case | Result | Time |
|---|---|---|---|---|
| 1 | disbursement | Disbursement module: request, 7-level approval | FAIL | 142s |

## 1. Disbursement module: request, 7-level approval — FAIL

- ok: RO adds agreed action plans in Monitoring (before disbursement)
- ok: RO submits a disbursement request (TC-DSB-001)
- ok: Disbursement: TL approves
- ok: Disbursement: PMD approves
- ok: Disbursement: COO approves
- ok: Disbursement: AVP approves
- FAIL: Disbursement: VP_VCM approves

**Error:** Error: "HSM" is not in this user's pending approvals expect(locator).toBeVisible() failed Locator: getByRole('row').filter({ hasText: 'HSM' }).filter({ hasText: /disbursement/i }).first() Expected: visible Timeout: 30000ms Error: element(s) not found Call log: - "HSM" is not in this user's pending a
