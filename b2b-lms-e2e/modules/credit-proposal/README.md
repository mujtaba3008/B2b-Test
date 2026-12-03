# Credit Proposal module

Needs an institution whose onboarding is approved. Without `E2E_INSTITUTION`, a module after Leads uses the institution from the last run.

## Files
- `CreditProposalPage.ts` — screen actions: Credit List, 23 sections, submit, send back / recreate
- `credit-proposal.flow.ts` — the module flow: RO fills & submits → TL → PMD → CO → CM → VP_VCM → CRCO
- `credit-proposal.spec.ts` — runs only this module

Shared code (login, waits, approval chain, selectors) is in `../../shared/`.

## Run only this module
```powershell
npm run cp                  # headless (fastest)
npm run cp -- --headed      # watch the browser
```

| Stop option | What happens |
|---|---|
| `$env:STOP_AT="cp:submit"` | maker submits, nobody approves |
| `$env:STOP_AT="cp:PMD"` | approvals up to and including that role, then stop (roles: TL, PMD, CO, CM, VP_VCM, CRCO) |

All other run options in the main README (`E2E_REJECT_BY`, `E2E_SEND_BACK_BY`, `E2E_RESUME_FROM`, …) also work here.

## Test case coverage
| TC ID | Scenario | Test case | Coverage | How |
|---|---|---|---|---|
| LST-01 | Credit List | Credit List loads with all columns | Manual | not automated |
| LST-02 | Credit List | New CP appears after onboarding approval | Automated: full flow | stage 3 |
| LST-03 | Credit List | Actions for Initiated CP | Manual | not automated |
| LST-04 | Credit List | Actions for Approved CP | Manual | not automated |
| LST-05 | Credit List | View CP opens read-only | Manual | not automated |
| LST-06 | Credit List | Edit opens Document Builder | Automated: full flow | stage 3 |
| LST-07 | Credit List | Delete Initiated CP | Manual | not automated |
| LST-08 | Credit List | Cancel delete | Manual | not automated |
| LST-09 | Credit List | Search by institution / NTN / Onboarding ID | Manual | not automated |
| LST-10 | Credit List | Search with no match | Manual | not automated |
| LST-11 | Credit List | Search with spaces / special characters | Manual | not automated |
| LST-12 | Credit List | Pagination | Manual | not automated |
| LST-13 | Credit List | Created By, Created Date and sort order | Manual | not automated |
| LST-14 | Credit List | Assigned To column | Manual | not automated |
| DBC-01 | Document Builder - Common | Header and section count | Manual | not automated |
| DBC-02 | Document Builder - Common | Tab navigation | Manual | not automated |
| DBC-03 | Document Builder - Common | Previous / Next section buttons | Manual | not automated |
| DBC-04 | Document Builder - Common | Section status indicator | Manual | not automated |
| DBC-05 | Document Builder - Common | Save failed indicator | Manual | not automated |
| DBC-06 | Document Builder - Common | Save Draft | Manual | not automated |
| DBC-07 | Document Builder - Common | Save and Continue | Automated: full flow | stage 3 |
| DBC-08 | Document Builder - Common | Saved Progress | Automated: full flow | stage 3 |
| DBC-09 | Document Builder - Common | Leaving section with unsaved changes | Manual | not automated |
| DBC-10 | Document Builder - Common | Back button | Manual | not automated |
| DBC-11 | Document Builder - Common | View Report | Manual | not automated |
| DBC-12 | Document Builder - Common | Data persists on reload | Manual | not automated |
| DBC-13 | Document Builder - Common | Rich text editor toolbar | Manual | not automated |
| DBC-14 | Document Builder - Common | Drag to reorder blocks | Manual | not automated |
| DBC-15 | Document Builder - Common | Long text | Manual | not automated |
| DBC-16 | Document Builder - Common | Script injection in editor | Manual | not automated |
| DBC-17 | Document Builder - Common | Session timeout while editing | Manual | not automated |
| S01-01 | S1 Company Introduction | Save narrative paragraph | Partly: generic fill | stage 3 fills each section generically; values not checked |
| S01-02 | S1 Company Introduction | Add multiple paragraphs | Manual | not automated |
| S01-03 | S1 Company Introduction | Delete paragraph | Manual | not automated |
| S01-04 | S1 Company Introduction | Save empty paragraph | Manual | not automated |
| S01-05 | S1 Company Introduction | Delete all paragraphs | Manual | not automated |
| S02-01 | S2 Highlights | Title dropdown values | Manual | not automated |
| S02-02 | S2 Highlights | Add highlight | Partly: generic fill | stage 3 fills each section generically; values not checked |
| S02-03 | S2 Highlights | Same title twice | Manual | not automated |
| S02-04 | S2 Highlights | Save without title | Manual | not automated |
| S02-05 | S2 Highlights | Save without content | Manual | not automated |
| S02-06 | S2 Highlights | Delete / collapse highlight | Manual | not automated |
| S02-07 | S2 Highlights | All 11 highlights | Manual | not automated |
| S03-01 | S3 Repayment Terms | Empty state | Manual | not automated |
| S03-02 | S3 Repayment Terms | Repayment Term dropdown | Manual | not automated |
| S03-03 | S3 Repayment Terms | Add Conventional term | Partly: generic fill | stage 3 fills each section generically; values not checked |
| S03-04 | S3 Repayment Terms | Add without selecting term | Manual | not automated |
| S03-05 | S3 Repayment Terms | Add same term twice | Manual | not automated |
| S03-06 | S3 Repayment Terms | Add Conventional and Islamic | Partly: generic fill | stage 3 fills each section generically; values not checked |
| S03-07 | S3 Repayment Terms | Disbursement amount validation | Manual | not automated |
| S03-08 | S3 Repayment Terms | Disbursement amount large value | Manual | not automated |
| S03-09 | S3 Repayment Terms | KIBOR / spread | Manual | not automated |
| S03-10 | S3 Repayment Terms | Guarantor flag | Manual | not automated |
| S03-11 | S3 Repayment Terms | Renewable flag | Manual | not automated |
| S03-12 | S3 Repayment Terms | Grace / installments / frequency | Manual | not automated |
| S03-13 | S3 Repayment Terms | Grace / installments boundary | Manual | not automated |
| S03-14 | S3 Repayment Terms | Delete term | Manual | not automated |
| S03-15 | S3 Repayment Terms | Close modal | Manual | not automated |
| S04-01 | S4 Financial | Institution Name | Manual | not automated |
| S04-02 | S4 Financial | Mandatory fields | Manual | not automated |
| S04-03 | S4 Financial | Financial Year End date | Manual | not automated |
| S04-04 | S4 Financial | Consolidated Financials toggle | Manual | not automated |
| S04-05 | S4 Financial | Add year | Partly: generic fill | stage 3 fills each section generically; values not checked |
| S04-06 | S4 Financial | Add same year twice | Manual | not automated |
| S04-07 | S4 Financial | Add Year without selection | Manual | not automated |
| S04-08 | S4 Financial | Remove year | Manual | not automated |
| S04-09 | S4 Financial | Statement type per year | Manual | not automated |
| S04-10 | S4 Financial | Type applies to all categories | Manual | not automated |
| S04-11 | S4 Financial | Row inputs enabled by checkbox | Manual | not automated |
| S04-12 | S4 Financial | Category checkbox | Manual | not automated |
| S04-13 | S4 Financial | Save values | Partly: generic fill | stage 3 fills each section generically; values not checked |
| S04-14 | S4 Financial | Non-numeric value | Manual | not automated |
| S04-15 | S4 Financial | Negative / decimal / large value | Manual | not automated |
| S04-16 | S4 Financial | Checked row left empty | Manual | not automated |
| S04-17 | S4 Financial | File Upload - valid template | Manual | not automated |
| S04-18 | S4 Financial | File Upload - invalid file | Manual | not automated |
| S05-01 | S5 Extra Terms | Save and reload | Manual | not automated |
| S05-02 | S5 Extra Terms | Mandatory fields | Manual | not automated |
| S06-01 | S6 Income Statement | Years and type carried from Financial | Manual | not automated |
| S06-02 | S6 Income Statement | Save values | Partly: generic fill | stage 3 fills each section generically; values not checked |
| S06-03 | S6 Income Statement | Non-numeric value | Manual | not automated |
| S07-01 | S7 Financial Analysis Details | Analysis calculated from financial data | Manual | not automated |
| S07-02 | S7 Financial Analysis Details | Zero denominator | Manual | not automated |
| S08-01 | S8 Repayment Plan | Inputs pulled from terms | Manual | not automated |
| S08-02 | S8 Repayment Plan | Refresh | Manual | not automated |
| S08-03 | S8 Repayment Plan | Plan without terms | Manual | not automated |
| S08-04 | S8 Repayment Plan | Term dropdown in Add Disbursement | Manual | not automated |
| S08-05 | S8 Repayment Plan | Add disbursement | Partly: generic fill | stage 3 fills each section generically; values not checked |
| S08-06 | S8 Repayment Plan | Mandatory fields | Manual | not automated |
| S08-07 | S8 Repayment Plan | Amount validation | Manual | not automated |
| S08-08 | S8 Repayment Plan | Total over facility amount | Manual | not automated |
| S08-09 | S8 Repayment Plan | Total equals facility amount | Manual | not automated |
| S08-10 | S8 Repayment Plan | Same month twice for one term | Manual | not automated |
| S08-11 | S8 Repayment Plan | Edit / delete disbursement | Manual | not automated |
| S09-01 | S9 Financial Analysis | Ratios displayed | Manual | not automated |
| S10-01 | S10 IRS Summary | Add heading / paragraph / table | Partly: generic fill | stage 3 fills each section generically; values not checked |
| S10-02 | S10 IRS Summary | Paragraph without title | Manual | not automated |
| S10-03 | S10 IRS Summary | Row before header | Manual | not automated |
| S10-04 | S10 IRS Summary | Headers and subheaders | Manual | not automated |
| S10-05 | S10 IRS Summary | Add rows and values | Manual | not automated |
| S10-06 | S10 IRS Summary | Empty table | Manual | not automated |
| S10-07 | S10 IRS Summary | Wide table | Manual | not automated |
| S10-08 | S10 IRS Summary | Delete block | Manual | not automated |
| S11-01 | S11 Key Risks and Responses | Add risk | Partly: generic fill | stage 3 fills each section generically; values not checked |
| S11-02 | S11 Key Risks and Responses | Multiple risks / delete | Manual | not automated |
| S11-03 | S11 Key Risks and Responses | Empty risk | Manual | not automated |
| S11-04 | S11 Key Risks and Responses | Overall Assessment / Conclusion | Manual | not automated |
| S12-01 | S12 Borrower Request for Funding | Save and reload | Partly: generic fill | stage 3 fills each section generically; values not checked |
| S13-01 | S13 Summary Terms and Conditions | Parameter dropdown | Manual | not automated |
| S13-02 | S13 Summary Terms and Conditions | Add Selected | Manual | not automated |
| S13-03 | S13 Summary Terms and Conditions | Add one parameter | Manual | not automated |
| S13-04 | S13 Summary Terms and Conditions | Add All Defaults | Partly: generic fill | stage 3 fills each section generically; values not checked |
| S13-05 | S13 Summary Terms and Conditions | Duplicate parameter | Manual | not automated |
| S13-06 | S13 Summary Terms and Conditions | Custom Row | Manual | not automated |
| S13-07 | S13 Summary Terms and Conditions | Custom Row without title | Manual | not automated |
| S13-08 | S13 Summary Terms and Conditions | Values match terms | Manual | not automated |
| S13-09 | S13 Summary Terms and Conditions | Previous Maximum Exposure - 1st cycle | Manual | not automated |
| S13-10 | S13 Summary Terms and Conditions | Covenants question list | Manual | not automated |
| S13-11 | S13 Summary Terms and Conditions | Select covenants across pages | Manual | not automated |
| S13-12 | S13 Summary Terms and Conditions | Search covenants | Manual | not automated |
| S13-13 | S13 Summary Terms and Conditions | Save with no covenant selected | Manual | not automated |
| S13-14 | S13 Summary Terms and Conditions | Cancel covenant selection | Manual | not automated |
| S13-15 | S13 Summary Terms and Conditions | Covenant text uses institution name | Manual | not automated |
| S13-16 | S13 Summary Terms and Conditions | Delete parameter row | Manual | not automated |
| S14-01 | S14 Introduction | Save and reload | Partly: generic fill | stage 3 fills each section generically; values not checked |
| S15-01 | S15 Score on IRS | Introduction and Conclusion | Partly: generic fill | stage 3 fills each section generically; values not checked |
| S15-02 | S15 Score on IRS | Add scorecard row | Partly: generic fill | stage 3 fills each section generically; values not checked |
| S15-03 | S15 Score on IRS | Weight / score validation | Manual | not automated |
| S15-04 | S15 Score on IRS | Score / weight limits | Manual | not automated |
| S15-05 | S15 Score on IRS | Delete scorecard row | Manual | not automated |
| S15-06 | S15 Score on IRS | Final Score | Manual | not automated |
| S16-01 | S16 Financial Performance | Empty state | Manual | not automated |
| S16-02 | S16 Financial Performance | Add heading / narrative / bullet list / table | Partly: generic fill | stage 3 fills each section generically; values not checked |
| S16-03 | S16 Financial Performance | Empty bullet item | Manual | not automated |
| S16-04 | S16 Financial Performance | Delete content | Manual | not automated |
| S17-01 | S17-19 Narrative Sections | Microfinance Plus Update - save and reload | Partly: generic fill | stage 3 fills each section generically; values not checked |
| S17-02 | S17-19 Narrative Sections | Borrower's Proposal Review - save and reload | Partly: generic fill | stage 3 fills each section generically; values not checked |
| S17-03 | S17-19 Narrative Sections | Recommendations - save and reload | Partly: generic fill | stage 3 fills each section generically; values not checked |
| S17-04 | S17-19 Narrative Sections | Recommendations mandatory | Manual | not automated |
| S20-01 | S20 Attachments | Document tab types | Manual | not automated |
| S20-02 | S20 Attachments | Attachments tab types | Manual | not automated |
| S20-03 | S20 Attachments | Upload document | Partly: generic fill | stage 3 fills each section generically; values not checked |
| S20-04 | S20 Attachments | Without Document Type | Manual | not automated |
| S20-05 | S20 Attachments | Without file | Manual | not automated |
| S20-06 | S20 Attachments | Invalid file type | Manual | not automated |
| S20-07 | S20 Attachments | File size limit | Manual | not automated |
| S20-08 | S20 Attachments | Document Name | Manual | not automated |
| S20-09 | S20 Attachments | View / delete document | Manual | not automated |
| S20-10 | S20 Attachments | Continue | Manual | not automated |
| S21-01 | S21 Calculate Repayment Plan | Generate plan | Partly: generic fill | stage 3 fills each section generically; values not checked |
| S21-02 | S21 Calculate Repayment Plan | Installment dates | Manual | not automated |
| S21-03 | S21 Calculate Repayment Plan | Installment amounts | Manual | not automated |
| S21-04 | S21 Calculate Repayment Plan | Calculate without disbursements | Manual | not automated |
| S21-05 | S21 Calculate Repayment Plan | Recalculate after change | Manual | not automated |
| S22-01 | S22-23 Consolidated / Tentative Plan | Consolidated totals | Manual | not automated |
| S22-02 | S22-23 Consolidated / Tentative Plan | Tentative Disbursements and Repayment Plan | Manual | not automated |
| SUB-01 | Submission | Submit complete CP | Automated: full flow | stage 3 |
| SUB-02 | Submission | Submit incomplete CP | Manual | not automated |
| SUB-03 | Submission | Double submit | Manual | not automated |
| SUB-04 | Submission | Edit after submit | Manual | not automated |
| APR-01 | Approval | Task in approver list | Automated: full flow | stage 3 |
| APR-02 | Approval | Approve all levels | Automated: full flow | stage 3 |
| APR-03 | Approval | Out-of-turn approval | Manual | not automated |
| APR-04 | Approval | User outside matrix | Manual | not automated |
| APR-05 | Approval | Approval history | Manual | not automated |
| SBK-01 | Send Back | Send back to AM | Automated: run option | E2E_STOP_AFTER=cp E2E_SEND_BACK_BY=<role> |
| SBK-02 | Send Back | Send back without comment | Manual | not automated |
| SBK-03 | Send Back | AM sees comment and edits | Automated: run option | E2E_SEND_BACK_BY=<role> E2E_RESUBMIT=1 |
| SBK-04 | Send Back | AM resubmits | Automated: run option | E2E_SEND_BACK_BY=<role> E2E_RESUBMIT=1 |
| SBK-05 | Send Back | Send back from final level | Automated: run option | E2E_SEND_BACK_BY=CRCO |
| SBK-06 | Send Back | Multiple send backs | Manual | not automated |
| SBK-07 | Send Back | Only AM can edit sent-back CP | Manual | not automated |
| SBK-08 | Send Back | Approver task after send back | Manual | not automated |
| REJ-01 | Reject & Recreate | Reject CP | Automated: run option | E2E_STOP_AFTER=cp E2E_REJECT_BY=<role> |
| REJ-02 | Reject & Recreate | Reject without comment | Manual | not automated |
| REJ-03 | Reject & Recreate | Rejected CP locked | Manual | not automated |
| REJ-04 | Reject & Recreate | Recreate CP button | Automated: run option | E2E_REJECT_BY=<role> E2E_RECREATE=1 |
| REJ-05 | Reject & Recreate | Recreate CP | Automated: run option | E2E_REJECT_BY=<role> E2E_RECREATE=1 |
| REJ-06 | Reject & Recreate | Button for other roles | Manual | not automated |
| REJ-07 | Reject & Recreate | Button on non-rejected CP | Manual | not automated |
| REJ-08 | Reject & Recreate | Recreate twice | Manual | not automated |
| REJ-09 | Reject & Recreate | Recreated CP workflow | Automated: run option | E2E_REJECT_BY=<role> E2E_RECREATE=1 |
| CYC-01 | 2nd Cycle | Initiate after 6 months | Manual | not automated |
| CYC-02 | 2nd Cycle | Initiate after 1st disbursement | Manual | not automated |
| CYC-03 | 2nd Cycle | Initiate before 6 months, no disbursement | Manual | not automated |
| CYC-04 | 2nd Cycle | 6-month boundary | Manual | not automated |
| CYC-05 | 2nd Cycle | Records count in lists | Manual | not automated |
| CYC-06 | 2nd Cycle | Cycle 1 unchanged | Manual | not automated |
| CYC-07 | 2nd Cycle | Previous Maximum Exposure | Manual | not automated |
| CYC-08 | 2nd Cycle | Cycle while previous in progress | Manual | not automated |
| CYC-09 | 2nd Cycle | Cycle when cycle 1 not approved | Manual | not automated |
| CYC-10 | 2nd Cycle | 2nd cycle full workflow | Manual | not automated |
| CYC-11 | 2nd Cycle | 3rd cycle | Manual | not automated |
