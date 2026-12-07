# Test results: disbursement

- Date: 07/12/2026, 10:38:59
- Overall: **FAILED**  (pass 0, fail 1, known defects 0, skipped 0)
- Run options: E2E_CAPTURE=C:/Users/Mujju/Downloads/files (1)/b2b-lms-e2e/.artifacts/api-capture/avp2.jsonl, E2E_INSTITUTION=HSM, E2E_RESUME_FROM=AVP, E2E_SKIP_MONITORING=1

| # | Module | Test case | Result | Time |
|---|---|---|---|---|
| 1 | disbursement | Disbursement module: request, 7-level approval | FAIL | 100s |

## 1. Disbursement module: request, 7-level approval — FAIL

- FAIL: Disbursement: AVP approves

**Error:** Error: approve on "HSM" did nothing: the confirm popup stayed open (the website sent no request)
