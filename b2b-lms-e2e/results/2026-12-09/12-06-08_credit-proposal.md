# Test results: credit-proposal

- Date: 09/12/2026, 12:06:08
- Overall: **FAILED**  (pass 0, fail 1, known defects 0, skipped 0)
- Run options: E2E_INSTITUTION=Analysis Tufail B, E2E_REJECT_EACH=CM, E2E_USER_RO=tufail.ahmad

| # | Module | Test case | Result | Time |
|---|---|---|---|---|
| 1 | credit-proposal | Credit proposal module: RO fills 23 sections, submit, approve | FAIL | 34s |

## 1. Credit proposal module: RO fills 23 sections, submit, approve — FAIL

- FAIL: RO fills and submits the CP (LST-02, LST-06, DBC-07, SUB-01)

**Error:** TimeoutError: locator.click: Timeout 20000ms exceeded. Call log: - waiting for getByRole('button', { name: /add highlight/i }).first() - locator resolved to <button disabled type="button" class="section-add-btn" title="All highlight titles are already used.">…</button> - attempting click action 2 × 
