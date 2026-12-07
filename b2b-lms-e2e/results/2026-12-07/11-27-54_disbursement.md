# Test results: disbursement

- Date: 07/12/2026, 11:27:54
- Overall: **FAILED**  (pass 0, fail 1, known defects 0, skipped 0)
- Run options: E2E_CAPTURE=C:/Users/Mujju/Downloads/files (1)/b2b-lms-e2e/.artifacts/api-capture/avp4.jsonl, E2E_INSTITUTION=Auto Inst 1796624841277

| # | Module | Test case | Result | Time |
|---|---|---|---|---|
| 1 | disbursement | Disbursement module: request, 7-level approval | FAIL | 151s |

## 1. Disbursement module: request, 7-level approval — FAIL

- ok: RO adds agreed action plans in Monitoring (before disbursement)
- ok: RO submits a disbursement request (TC-DSB-001)
- ok: Disbursement: TL approves
- ok: Disbursement: PMD approves
- ok: Disbursement: COO approves
- ok: Disbursement: AVP approves
- ok: Disbursement: VP_VCM approves
- ok: Disbursement: CRCO approves
- ok: Disbursement: CEO approves
- FAIL: Disbursement approved (TC-DSB-019)

**Error:** Error: status of "Auto Inst 1796624841277" expect(locator).toContainText(expected) failed Locator: getByRole('row').filter({ hasText: 'Auto Inst 1796624841277' }).or(locator('.card, mat-card, .task-item, .list-item').filter({ hasText: 'Auto Inst 1796624841277' })).first() Expected pattern: /approved
