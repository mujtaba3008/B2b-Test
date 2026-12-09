# Test results: credit-proposal

- Date: 09/12/2026, 12:37:08
- Overall: **PASSED**  (pass 1, fail 0, known defects 0, skipped 0)
- Run options: E2E_INSTITUTION=Auto Inst 1796801813181, E2E_REJECT_BY=CM

| # | Module | Test case | Result | Time |
|---|---|---|---|---|
| 1 | credit-proposal | Credit proposal module: RO fills 23 sections, submit, approve | PASS | 427s |

## 1. Credit proposal module: RO fills 23 sections, submit, approve — PASS

- ok: RO fills and submits the CP (LST-02, LST-06, DBC-07, SUB-01)
- ok: Credit proposal: TL approves
- ok: Credit proposal: PMD approves
- ok: Credit proposal: CO approves
- ok: Credit proposal: CM rejects
- ok: Credit proposal: RO sees status reject
