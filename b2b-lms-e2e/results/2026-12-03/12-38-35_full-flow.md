# Test results: full-flow

- Date: 03/12/2026, 12:38:35
- Overall: **PASSED**  (pass 4, fail 0, known defects 0, skipped 1)
- Run options: E2E_CAPTURE=C:/Users/Mujju/Downloads/files (1)/b2b-lms-e2e/.artifacts/api-capture/full.jsonl, E2E_STOP_AFTER=fol

| # | Module | Test case | Result | Time |
|---|---|---|---|---|
| 1 | full-flow | B2B LMS end-to-end: Lead -> Onboarding -> CP -> FOL -> Disbursement › 1. Lead: create, documents, term sheet, submit, approve | PASS | 61s |
| 2 | full-flow | B2B LMS end-to-end: Lead -> Onboarding -> CP -> FOL -> Disbursement › 2. Onboarding: all tabs, submit, approve | PASS | 110s |
| 3 | full-flow | B2B LMS end-to-end: Lead -> Onboarding -> CP -> FOL -> Disbursement › 3. Credit proposal: RO fills 23 sections, submit, approve | PASS | 459s |
| 4 | full-flow | B2B LMS end-to-end: Lead -> Onboarding -> CP -> FOL -> Disbursement › 4. FOL (islamic flow) | PASS | 225s |
| 5 | full-flow | B2B LMS end-to-end: Lead -> Onboarding -> CP -> FOL -> Disbursement › 5. Disbursement: request, 7-level approval | SKIPPED | 0s |

## 1. B2B LMS end-to-end: Lead -> Onboarding -> CP -> FOL -> Disbursement › 1. Lead: create, documents, term sheet, submit, approve — PASS

- ok: RO creates and submits the lead (TC-L-004, 047, 055, 058)
- ok: Lead: TL approves
- ok: Lead: PMD approves
- ok: Lead: VP_VCM approves
- ok: Lead: RO approves
- ok: Lead approved (TC-L-070)

## 2. B2B LMS end-to-end: Lead -> Onboarding -> CP -> FOL -> Disbursement › 2. Onboarding: all tabs, submit, approve — PASS

- ok: RO completes onboarding (TC-O-005, 044, 057, 058, 095, 103, 108)
- ok: Onboarding: TL approves
- ok: Onboarding: PMD approves
- ok: Onboarding: CO approves
- ok: Onboarding: CM approves
- ok: Onboarding approved (TC-O-119)

## 3. B2B LMS end-to-end: Lead -> Onboarding -> CP -> FOL -> Disbursement › 3. Credit proposal: RO fills 23 sections, submit, approve — PASS

- ok: RO fills and submits the CP (LST-02, LST-06, DBC-07, SUB-01)
- ok: Credit proposal: TL approves
- ok: Credit proposal: PMD approves
- ok: Credit proposal: CO approves
- ok: Credit proposal: CM approves
- ok: Credit proposal: VP_VCM approves
- ok: Credit proposal: CRCO approves
- ok: CP approved (APR-02)

## 4. B2B LMS end-to-end: Lead -> Onboarding -> CP -> FOL -> Disbursement › 4. FOL (islamic flow) — PASS

- ok: AM uploads FOL draft (TC-FOL-011)
- ok: RO draft review: approve (TC-FOL-021/025)
- ok: AM prints the offer letter (TC-FOL-036)
- ok: AM uploads printed copy (TC-FOL-038)
- ok: RO uploads accepted copy (TC-FOL-042)
- ok: AM uploads financing documents (TC-FOL-047)
- ok: SAC review: approve (TC-FOL-054/055)
- ok: RO financing review: approve (TC-FOL-058/059)
- ok: AM uploads signed copies (TC-FOL-061/062/065)
- ok: AM uploads CP documents (TC-FOL-071/072)
- ok: AM submits legal opinion (TC-FOL-077)
