# FOL module

Needs an institution whose credit proposal is approved. Without `E2E_INSTITUTION`, a module after Leads uses the institution from the last run.

## Files
- `FolPage.ts` — screen actions for every FOL tab (AM / RO / VCM / SAC)
- `fol.flow.ts` — the module flow: 11 steps from draft upload to legal opinion
- `fol.spec.ts` — runs only this module

Shared code (login, waits, approval chain, selectors) is in `../../shared/`.

## Run only this module
```powershell
npm run fol                  # headless (fastest)
npm run fol -- --headed      # watch the browser
```

| Stop option | What happens |
|---|---|
| `$env:STOP_AT="fol:am-print"` | runs FOL up to and including that step (steps: see main README) |

All other run options in the main README (`E2E_REJECT_BY`, `E2E_SEND_BACK_BY`, `E2E_RESUME_FROM`, …) also work here.

## Test case coverage
| TC ID | Scenario | Test case | Coverage | How |
|---|---|---|---|---|
| TC-FOL-001 | Access & Navigation | Account Manager sees the correct FOL tabs | Manual | not automated |
| TC-FOL-002 | Access & Navigation | Relationship Officer sees the correct FOL tabs | Manual | not automated |
| TC-FOL-003 | Access & Navigation | Team Lead sees review tabs but cannot upload the accepted copy | Manual | not automated |
| TC-FOL-004 | Access & Navigation | Shariah Advisor (SAC) sees the SA Review tab | Manual | not automated |
| TC-FOL-005 | Access & Navigation | VCM sees the recommendation and extension tabs | Manual | not automated |
| TC-FOL-006 | Access & Navigation | Approved credit proposal appears in All FO Letters | Automated: full flow | stage 4 (Islamic) |
| TC-FOL-007 | Access & Navigation | Row actions on All FO Letters depend on role | Manual | not automated |
| TC-FOL-008 | Access & Navigation | FOL Documents tab lists issued letters | Manual | not automated |
| TC-FOL-009 | Access & Navigation | Spelling of FOL labels | Manual | not automated |
| TC-FOL-010 | Offer Letter Draft | Download the generated offer letter at Initiated | Manual | not automated |
| TC-FOL-011 | Offer Letter Draft | Upload the FOL draft | Automated: full flow | stage 4 (Islamic) |
| TC-FOL-012 | Offer Letter Draft | Save without choosing a file | Manual | not automated |
| TC-FOL-013 | Offer Letter Draft | Upload Date in the future or too far in the past | Manual | not automated |
| TC-FOL-014 | Offer Letter Draft | File larger than 25 MB | Manual | not automated |
| TC-FOL-015 | Offer Letter Draft | File exactly at the size limit | Manual | not automated |
| TC-FOL-016 | Offer Letter Draft | Unsupported file type | Manual | not automated |
| TC-FOL-017 | Offer Letter Draft | Facility Offer Letter document cannot be deleted | Manual | not automated |
| TC-FOL-018 | Offer Letter Draft | Non-AM users cannot upload offer letter documents | Manual | not automated |
| TC-FOL-019 | RO Draft Review | Draft appears in Pending FOL | Manual | not automated |
| TC-FOL-020 | RO Draft Review | Download and open the draft | Manual | not automated |
| TC-FOL-021 | RO Draft Review | Approve the draft (no change required) | Automated: full flow | stage 4 (Islamic) |
| TC-FOL-022 | RO Draft Review | Cancel the approval confirmation | Manual | not automated |
| TC-FOL-023 | RO Draft Review | Recommendation without a comment | Manual | not automated |
| TC-FOL-024 | RO Draft Review | Recommendation comment length limit | Manual | not automated |
| TC-FOL-025 | RO Draft Review | Send the draft to the VCM with a recommendation | Automated: run option | E2E_FOL_DRAFT_REVIEW=recommend |
| TC-FOL-026 | RO Draft Review | Read-only view from the client list | Manual | not automated |
| TC-FOL-027 | VCM Recommendation | Recommendation appears in Client Recommendation | Manual | not automated |
| TC-FOL-028 | VCM Recommendation | View the RO's recommendation | Manual | not automated |
| TC-FOL-029 | VCM Recommendation | Edit Term Parameters opens with the proposal's terms | Manual | not automated |
| TC-FOL-030 | VCM Recommendation | Disbursement end date before start date | Manual | not automated |
| TC-FOL-031 | VCM Recommendation | Renewable amount greater than disbursement amount | Manual | not automated |
| TC-FOL-032 | VCM Recommendation | Proposed exposure above total disbursement | Manual | not automated |
| TC-FOL-033 | VCM Recommendation | Field limits on term parameters | Manual | not automated |
| TC-FOL-034 | VCM Recommendation | Approve the recommendation with revised terms | Automated: run option | E2E_FOL_DRAFT_REVIEW=recommend-vcm-approve |
| TC-FOL-035 | VCM Recommendation | Reject the recommendation | Automated: run option | E2E_FOL_DRAFT_REVIEW=recommend-vcm-reject |
| TC-FOL-036 | Print & Printed Copy | Print the offer letter | Automated: full flow | stage 4 (Islamic) |
| TC-FOL-037 | Print & Printed Copy | Download again after printing | Manual | not automated |
| TC-FOL-038 | Print & Printed Copy | Upload the printed (CEO-signed) copy | Automated: full flow | stage 4 (Islamic) |
| TC-FOL-039 | Print & Printed Copy | History keeps every version of the offer letter | Manual | not automated |
| TC-FOL-040 | Client Acceptance | Letter appears in Client Approval | Manual | not automated |
| TC-FOL-041 | Client Acceptance | Upload Accepted Copy validations | Manual | not automated |
| TC-FOL-042 | Client Acceptance | Upload the copy accepted by the borrower | Automated: full flow | stage 4 (Islamic) |
| TC-FOL-043 | Financing Documents | Required financing documents with an Islamic facility | Automated: full flow | stage 4 (Islamic) |
| TC-FOL-044 | Financing Documents | Required financing documents without an Islamic facility | Automated: run option | FIN_TYPE=CONVENTIONAL |
| TC-FOL-045 | Financing Documents | Upload form fields for a financing document | Manual | not automated |
| TC-FOL-046 | Financing Documents | Date rules on the upload form | Manual | not automated |
| TC-FOL-047 | Financing Documents | Conventional documents go to the RO, Islamic documents to the SAC | Automated: full flow | stage 4 (Islamic) |
| TC-FOL-048 | Financing Documents | A document type cannot be uploaded twice | Manual | not automated |
| TC-FOL-049 | Financing Documents | Delete a financing document while under review | Manual | not automated |
| TC-FOL-050 | Financing Documents | Financing document cannot be deleted after RO approval | Manual | not automated |
| TC-FOL-051 | Financing Documents | CP document upload is blocked while any signed copy is missing | Manual | not automated |
| TC-FOL-052 | Financing Documents | CP document upload opens once every signed copy is uploaded | Manual | not automated |
| TC-FOL-053 | SAC Review | Islamic documents appear in SA Review | Manual | not automated |
| TC-FOL-054 | SAC Review | SAC approves an Islamic document | Automated: full flow | stage 4 (Islamic) |
| TC-FOL-055 | SAC Review | SAC rejects an Islamic document | Automated: run option | E2E_FOL_SAC=reject |
| TC-FOL-056 | SAC Review | Decision comment length limit | Manual | not automated |
| TC-FOL-057 | RO Financing Review | Documents appear in Financing Docs Review | Manual | not automated |
| TC-FOL-058 | RO Financing Review | RO approves a financing document | Automated: full flow | stage 4 (Islamic) |
| TC-FOL-059 | RO Financing Review | RO sends a document back with a recommendation | Automated: run option | E2E_FOL_RO_DOCS=recommend |
| TC-FOL-060 | RO Financing Review | AM re-uploads a document returned by the RO | Automated: run option | E2E_FOL_RO_DOCS=recommend-reupload |
| TC-FOL-061 | Signed Copies | Upload the signed copy of a financing document | Automated: full flow | stage 4 (Islamic) |
| TC-FOL-062 | Signed Copies | Charge Type is required for Letter of Hypothecation | Automated: full flow | stage 4 (Islamic) |
| TC-FOL-063 | Signed Copies | Charge Type is not asked for other documents | Manual | not automated |
| TC-FOL-064 | Signed Copies | Signed copy needs no RO approval | Manual | not automated |
| TC-FOL-065 | Signed Copies | Letter moves on once all signed copies are uploaded | Automated: full flow | stage 4 (Islamic) |
| TC-FOL-066 | Signed Copies | Original documents no longer show Signed Copy Pending | Manual | not automated |
| TC-FOL-067 | Hard Copy Date | RO updates the signing dates (soft copy and hard copy) | Manual | not automated |
| TC-FOL-068 | Hard Copy Date | Update the hard copy date of a document | Manual | not automated |
| TC-FOL-069 | Hard Copy Date | Signing dates cannot be changed on the offer letter or by other roles | Manual | not automated |
| TC-FOL-070 | CP Documents | Only the remaining CP document types are offered | Manual | not automated |
| TC-FOL-071 | CP Documents | Upload a CP document | Automated: full flow | stage 4 (Islamic) |
| TC-FOL-072 | CP Documents | Letter waits for the legal opinion after all required CP documents | Automated: full flow | stage 4 (Islamic) |
| TC-FOL-073 | CP Documents | Delete a CP document | Manual | not automated |
| TC-FOL-074 | Legal Opinion | Letter appears in the Legal Opinion tab | Manual | not automated |
| TC-FOL-075 | Legal Opinion | Legal opinion form validations | Manual | not automated |
| TC-FOL-076 | Legal Opinion | Facility Effective Date accepts any date | Manual | not automated |
| TC-FOL-077 | Legal Opinion | Submit the legal opinion | Automated: full flow | stage 4 (Islamic) |
| TC-FOL-078 | Extensions | Documents needing an extension appear in Extension List | Manual | not automated |
| TC-FOL-079 | Extensions | Request an extension | Manual | not automated |
| TC-FOL-080 | Extensions | Approve an extension | Manual | not automated |
| TC-FOL-081 | Extensions | Reject an extension | Manual | not automated |
| TC-FOL-082 | Document Handling | Downloaded documents open in the right application | Manual | not automated |
| TC-FOL-083 | Document Handling | Document History for each document type | Manual | not automated |
| TC-FOL-084 | Document Handling | Large image is compressed before upload | Manual | not automated |
| TC-FOL-085 | End-to-End | Full FOL flow with Term Finance and Islamic facilities | Automated: full flow | stage 4 (Islamic) |
| TC-FOL-086 | End-to-End | Approved FOL releases the proposed disbursements | Manual | not automated |
| TC-FOL-087 | End-to-End | Full FOL flow with Term Finance only | Automated: run option | FIN_TYPE=CONVENTIONAL |
| TC-FOL-088 | End-to-End | Full flow with a VCM recommendation on the draft | Automated: run option | E2E_FOL_DRAFT_REVIEW=recommend-vcm-approve |
| TC-FOL-089 | End-to-End | Full flow with SAC rejection and RO recommendation | Automated: run option | E2E_FOL_SAC=reject-reupload E2E_FOL_RO_DOCS=recommend-reupload |
