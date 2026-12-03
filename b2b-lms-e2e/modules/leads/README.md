# Leads module

Starts a new lead (random name, or `E2E_INSTITUTION`). Without `E2E_INSTITUTION`, a module after Leads uses the institution from the last run.

## Files
- `LeadsPage.ts` — screen actions: Add Lead form, documents, term sheet, submit, correct & resubmit
- `leads.flow.ts` — the module flow: RO creates & submits → TL → PMD → VP_VCM → RO final approval
- `leads.spec.ts` — runs only this module
- `leads-validation.spec.ts` — Add Lead field validations (TC-L-007…036)
- `LeadsApi.ts` — optional API fast path (LEAD_VIA_API=1)

Shared code (login, waits, approval chain, selectors) is in `../../shared/`.

## Run only this module
```powershell
npm run leads                  # headless (fastest)
npm run leads -- --headed      # watch the browser
```

| Stop option | What happens |
|---|---|
| `$env:STOP_AT="leads:submit"` | maker submits, nobody approves |
| `$env:STOP_AT="leads:PMD"` | approvals up to and including that role, then stop (roles: TL, PMD, VP_VCM, RO) |

All other run options in the main README (`E2E_REJECT_BY`, `E2E_SEND_BACK_BY`, `E2E_RESUME_FROM`, …) also work here.

## Test case coverage
| TC ID | Scenario | Test case | Coverage | How |
|---|---|---|---|---|
| TC-L-001 | Login | Verify user can log in with valid credentials | Automated: full flow | every run logs in |
| TC-L-002 | Login | Verify user cannot log in with an invalid password | Manual | not automated |
| TC-L-003 | Login | Verify the Leads page cannot be opened without logging in | Manual | not automated |
| TC-L-004 | Create Lead | Verify a new lead is created with valid data | Automated: full flow | stage 1 |
| TC-L-005 | Create Lead | Verify saved lead details are displayed correctly | Manual | not automated |
| TC-L-006 | Create Lead | Verify all mandatory fields are marked with an asterisk (*) | Manual | not automated |
| TC-L-007 | Create Lead | Verify an empty form cannot be saved | Automated: validation spec | lead-validation.spec.ts |
| TC-L-008 | Create Lead | Verify the "Cancel" button discards the new lead | Manual | not automated |
| TC-L-009 | Field Validation – Institution Name | Verify Institution Name is required | Automated: validation spec | lead-validation.spec.ts |
| TC-L-010 | Field Validation – Institution Name | Verify Institution Name does not accept only spaces | Automated: validation spec | lead-validation.spec.ts |
| TC-L-011 | Field Validation – Institution Name | Verify Institution Name does not accept only special characters | Automated: validation spec | lead-validation.spec.ts |
| TC-L-012 | Field Validation – Institution Name | Verify Institution Name does not accept only numbers | Automated: validation spec | lead-validation.spec.ts |
| TC-L-013 | Field Validation – Institution Name | Verify Institution Name maximum length | Manual | not automated |
| TC-L-014 | Field Validation – Institution Name | Verify a duplicate Institution Name is not allowed | Manual | not automated |
| TC-L-015 | Field Validation – Institution Name | Verify leading and trailing spaces are trimmed | Manual | not automated |
| TC-L-016 | Field Validation – Contact Person | Verify Contact Person Name is required | Automated: validation spec | lead-validation.spec.ts |
| TC-L-017 | Field Validation – Contact Person | Verify Contact Person Name does not accept numbers | Automated: validation spec | lead-validation.spec.ts |
| TC-L-018 | Field Validation – Contact Person | Verify Contact Person Name does not accept special characters | Automated: validation spec | lead-validation.spec.ts |
| TC-L-019 | Field Validation – Contact Person | Verify Contact Person Name does not accept only spaces | Manual | not automated |
| TC-L-020 | Field Validation – Contact Person | Verify Contact Person Name maximum length | Manual | not automated |
| TC-L-021 | Field Validation – Contact Number | Verify Contact Number is required | Automated: validation spec | lead-validation.spec.ts |
| TC-L-022 | Field Validation – Contact Number | Verify Contact Number does not accept alphabets | Automated: validation spec | lead-validation.spec.ts |
| TC-L-023 | Field Validation – Contact Number | Verify Contact Number does not accept special characters | Automated: validation spec | lead-validation.spec.ts |
| TC-L-024 | Field Validation – Contact Number | Verify Contact Number with fewer than 11 digits is rejected | Automated: validation spec | lead-validation.spec.ts |
| TC-L-025 | Field Validation – Contact Number | Verify Contact Number with more than 11 digits is rejected | Automated: validation spec | lead-validation.spec.ts |
| TC-L-026 | Field Validation – Contact Number | Verify Contact Number must start with 03 | Automated: validation spec | lead-validation.spec.ts |
| TC-L-027 | Field Validation – Contact Number | Verify Contact Number does not accept spaces | Manual | not automated |
| TC-L-028 | Field Validation – Contact Number | Verify Contact Number with exactly 11 digits is accepted | Automated: full flow | stage 1 |
| TC-L-029 | Field Validation – Email | Verify Email is required | Automated: validation spec | lead-validation.spec.ts |
| TC-L-030 | Field Validation – Email | Verify Email without "@" is rejected | Automated: validation spec | lead-validation.spec.ts |
| TC-L-031 | Field Validation – Email | Verify Email without a domain is rejected | Automated: validation spec | lead-validation.spec.ts |
| TC-L-032 | Field Validation – Email | Verify Email without a username is rejected | Automated: validation spec | lead-validation.spec.ts |
| TC-L-033 | Field Validation – Email | Verify Email without a domain extension is rejected | Automated: validation spec | lead-validation.spec.ts |
| TC-L-034 | Field Validation – Email | Verify Email with two "@" is rejected | Automated: validation spec | lead-validation.spec.ts |
| TC-L-035 | Field Validation – Email | Verify Email with spaces is rejected | Automated: validation spec | lead-validation.spec.ts |
| TC-L-036 | Field Validation – Email | Verify Email with invalid special characters is rejected | Automated: validation spec | lead-validation.spec.ts |
| TC-L-037 | Field Validation – Email | Verify a valid Email Address is accepted | Automated: full flow | stage 1 |
| TC-L-038 | Edit Lead | Verify a draft lead can be edited | Manual | not automated |
| TC-L-039 | Edit Lead | Verify field validations also apply when editing | Manual | not automated |
| TC-L-040 | Edit Lead | Verify a submitted lead cannot be edited by the Creator | Manual | not automated |
| TC-L-041 | Delete Lead | Verify a draft lead can be deleted | Manual | not automated |
| TC-L-042 | Delete Lead | Verify a submitted lead cannot be deleted | Manual | not automated |
| TC-L-043 | Leads List | Verify a lead can be searched by Institution Name | Manual | not automated |
| TC-L-044 | Leads List | Verify the leads list can be filtered by status | Manual | not automated |
| TC-L-045 | Leads List | Verify a search with no match shows an empty-state message | Manual | not automated |
| TC-L-046 | Lead Documents | Verify the required document types are listed on the lead | Manual | not automated |
| TC-L-047 | Lead Documents | Verify all required documents can be uploaded | Automated: full flow | stage 1 |
| TC-L-048 | Lead Documents | Verify an unsupported file type is not accepted | Manual | not automated |
| TC-L-049 | Lead Documents | Verify a file larger than the size limit is not accepted | Manual | not automated |
| TC-L-050 | Lead Documents | Verify an empty (0 KB) file is not accepted | Manual | not automated |
| TC-L-053 | Lead Documents | Verify an uploaded document can be viewed and replaced | Manual | not automated |
| TC-L-054 | Lead Documents | Verify an uploaded document can be deleted | Manual | not automated |
| TC-L-055 | Term Sheet | Verify the term sheet can be saved on the lead | Automated: full flow | stage 1 |
| TC-L-056 | Term Sheet | Verify the term sheet cannot be saved without a Term Code | Manual | not automated |
| TC-L-057 | Term Sheet | Verify the term sheet cannot be saved with empty terms | Manual | not automated |
| TC-L-058 | Submit Lead | Verify a complete lead is submitted to the Team Lead | Automated: full flow | stage 1 |
| TC-L-059 | Submit Lead | Verify a lead cannot be submitted without documents and term sheet | Manual | not automated |
| TC-L-060 | Submit Lead | Verify a lead cannot be submitted with some documents missing | Manual | not automated |
| TC-L-061 | Submit Lead | Verify cancelling the submit confirmation keeps the lead in Draft | Manual | not automated |
| TC-L-062 | Lead Approval | Verify a draft lead is not available for approval | Manual | not automated |
| TC-L-063 | Lead Approval | Verify approver 1 (ali.said) can approve the lead | Automated: full flow | stage 1 |
| TC-L-064 | Lead Approval | Verify approver 2 (bilal.razzaq) can approve the lead | Automated: full flow | stage 1 |
| TC-L-065 | Lead Approval | Verify approver 3 (ailya.zaidi) can approve the lead | Automated: full flow | stage 1 |
| TC-L-066 | Lead Approval | Verify approver 2 cannot approve before approver 1 | Manual | not automated |
| TC-L-067 | Lead Approval | Verify an approver cannot approve the same lead twice | Manual | not automated |
| TC-L-068 | Lead Approval | Verify a user outside the approval hierarchy cannot approve | Manual | not automated |
| TC-L-069 | Lead Approval | Verify the approval history shows each approver and comment | Manual | not automated |
| TC-L-070 | Lead Approval | Verify final approval by the Creator creates the onboarding | Automated: full flow | stage 1 |
| TC-L-071 | Lead Approval | Verify an approved lead cannot be approved again | Manual | not automated |
| TC-L-072 | Lead Rejection | Verify approver 1 (ali.said) can reject the lead | Automated: run option | E2E_STOP_AFTER=lead E2E_REJECT_BY=TL |
| TC-L-073 | Lead Rejection | Verify approver 2 (bilal.razzaq) can reject the lead | Automated: run option | E2E_REJECT_BY=PMD |
| TC-L-074 | Lead Rejection | Verify approver 3 (ailya.zaidi) can reject the lead | Automated: run option | E2E_REJECT_BY=VP_VCM |
| TC-L-075 | Lead Rejection | Verify the Creator can reject the lead at final approval | Automated: run option | E2E_REJECT_BY=RO |
| TC-L-076 | Lead Rejection | Verify a rejection reason is required | Manual | not automated |
| TC-L-077 | Lead Rejection | Verify the rejection reason does not accept only spaces | Manual | not automated |
| TC-L-078 | Lead Rejection | Verify cancelling the reject popup keeps the lead pending | Manual | not automated |
| TC-L-079 | Lead Rejection | Verify the Creator sees the rejected lead with the rejection reason | Automated: run option | status check after any lead rejection |
| TC-L-080 | Lead Rejection | Verify the Creator can edit a rejected lead | Automated: run option | E2E_REJECT_BY=<role> E2E_RESUBMIT=1 |
| TC-L-081 | Lead Rejection | Verify a resubmitted lead restarts from the first approver | Automated: run option | E2E_REJECT_BY=<role> E2E_RESUBMIT=1 |
| TC-L-082 | Lead Rejection | Verify a lead rejected by approver 2 is removed from all approver queues | Manual | not automated |
| TC-L-083 | Lead Rejection | Verify earlier approvals are kept in history after rejection | Manual | not automated |
| TC-L-084 | Lead Rejection | Verify the approver cannot act on a lead after rejecting it | Manual | not automated |
