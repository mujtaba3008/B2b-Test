# Test results: disbursement

- Date: 09/12/2026, 12:18:45
- Overall: **PASSED**  (pass 1, fail 0, known defects 0, skipped 0)
- Run options: E2E_INSTITUTION=Analysis Tufail B, E2E_REJECT_EACH=COO, E2E_USER_RO=tufail.ahmad

| # | Module | Test case | Result | Time |
|---|---|---|---|---|
| 1 | disbursement | Disbursement module: request, 7-level approval | PASS | 152s |

## 1. Disbursement module: request, 7-level approval — PASS

- ok: RO adds agreed action plans in Monitoring (before disbursement)
- ok: RO submits a disbursement request (TC-DSB-001)
- ok: Disbursement: TL approves
- ok: Disbursement: PMD approves
- ok: Disbursement: COO sends back
- ok: Disbursement: RO sees status need more clarification/returned/sent back
- ok: Disbursement: correct and resubmit (after COO send back)
- ok: Disbursement: TL approves
- ok: Disbursement: PMD approves
- ok: Disbursement: COO approves
- ok: Disbursement: AVP approves
- ok: Disbursement: VP_VCM approves
- ok: Disbursement: CRCO approves
- ok: Disbursement: CEO approves
- ok: Disbursement approved (TC-DSB-019)
- ok: Phase 2 (FIN): facility Active, client GL code, facility disbursement
