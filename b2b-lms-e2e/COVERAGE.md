# Test case coverage

Note: the Disbursement workbook lists RMDH twice; the confirmed chain is TL → PMDH → COO → AVP → VP → CRCO → CEO (no RMDH) and the script follows that.
Note: the CP workbook says AM fills the CP and receives send backs; the confirmed flow is RO (RO -> TL -> PMD -> CO -> CM -> VCM -> CRCO). Rejection ends the CP.

Generated from the five module test case workbooks. "Automated" means the script performs the steps; a case is only verified once it passes on the live site.

| Module | Total | Full flow | Run option | Validation spec | Partly | Manual |
|---|---|---|---|---|---|---|
| Leads | 82 | 11 | 7 | 22 | 0 | 42 |
| Onboarding | 135 | 13 | 8 | 1 | 0 | 113 |
| Credit Proposal | 193 | 7 | 8 | 0 | 21 | 157 |
| FOL | 89 | 17 | 10 | 0 | 0 | 62 |
| Disbursement | 60 | 9 | 6 | 0 | 0 | 45 |
| **All** | **559** | **57** | **39** | **23** | **21** | **419** |

Automated: 119 of 559 (21%), plus 21 partly. The rest are manual: access control, file-type/size limits, negative workflow checks, audit, concurrency, security, notifications, CP section-level calculations, FOL extensions, 2nd cycle.

Per-module details: [Leads](modules/leads/README.md) · [Onboarding](modules/onboarding/README.md) · [Credit Proposal](modules/credit-proposal/README.md) · [FOL](modules/fol/README.md) · [Disbursement](modules/disbursement/README.md)
