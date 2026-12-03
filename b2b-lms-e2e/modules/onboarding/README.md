# Onboarding module

Needs an institution whose lead is approved. Without `E2E_INSTITUTION`, a module after Leads uses the institution from the last run.

## Files
- `OnboardingPage.ts` — screen actions: Corporate, Risk & FATCA, Directors & Key Mgmt, Committees, Documents
- `onboarding.flow.ts` — the module flow: RO completes & submits → TL → PMD → CO → CM
- `onboarding.spec.ts` — runs only this module
- `onboarding-validation.spec.ts` — Date of Incorporation rule (TC-O-019)

Shared code (login, waits, approval chain, selectors) is in `../../shared/`.

## Run only this module
```powershell
npm run onboarding                  # headless (fastest)
npm run onboarding -- --headed      # watch the browser
```

| Stop option | What happens |
|---|---|
| `$env:STOP_AT="onboarding:submit"` | maker submits, nobody approves |
| `$env:STOP_AT="onboarding:PMD"` | approvals up to and including that role, then stop (roles: TL, PMD, CO, CM) |

All other run options in the main README (`E2E_REJECT_BY`, `E2E_SEND_BACK_BY`, `E2E_RESUME_FROM`, …) also work here.

## Test case coverage
| TC ID | Scenario | Test case | Coverage | How |
|---|---|---|---|---|
| TC-O-001 | Onboarding Record | Verify the onboarding record is created after lead approval | Automated: full flow | stage 2 |
| TC-O-002 | Onboarding Record | Verify lead details are carried over to the onboarding | Manual | not automated |
| TC-O-003 | Onboarding Record | Verify onboarding can be searched and filtered by status | Manual | not automated |
| TC-O-004 | Onboarding Record | Verify the Onboarding page cannot be opened without logging in | Manual | not automated |
| TC-O-005 | Corporate Information | Verify corporate information is saved with valid data | Automated: full flow | stage 2 |
| TC-O-006 | Corporate Information | Verify an empty Corporate Information form cannot be saved | Manual | not automated |
| TC-O-007 | Corporate Information | Verify mandatory fields are marked with an asterisk (*) | Manual | not automated |
| TC-O-008 | Field Validation – Corporate Information | Verify Name of Institution is required | Manual | not automated |
| TC-O-009 | Field Validation – Corporate Information | Verify Name of Institution does not accept only special characters | Manual | not automated |
| TC-O-010 | Field Validation – Corporate Information | Verify Registration Number is required | Manual | not automated |
| TC-O-011 | Field Validation – Corporate Information | Verify Registration Number does not accept alphabets | Manual | not automated |
| TC-O-012 | Field Validation – Corporate Information | Verify Registration Number with fewer than 15 digits is rejected | Manual | not automated |
| TC-O-013 | Field Validation – Corporate Information | Verify Registration Number with more than 15 digits is rejected | Manual | not automated |
| TC-O-014 | Field Validation – Corporate Information | Verify NTN is required | Manual | not automated |
| TC-O-015 | Field Validation – Corporate Information | Verify NTN does not accept alphabets or special characters | Manual | not automated |
| TC-O-016 | Field Validation – Corporate Information | Verify NTN with fewer than 13 digits is rejected | Manual | not automated |
| TC-O-017 | Field Validation – Corporate Information | Verify NTN with more than 13 digits is rejected | Manual | not automated |
| TC-O-018 | Field Validation – Corporate Information | Verify Date of Incorporation is required | Manual | not automated |
| TC-O-019 | Field Validation – Corporate Information | Verify Date of Incorporation cannot be a future date | Automated: validation spec | needs E2E_INSTITUTION (onboarding in Draft) |
| TC-O-021 | Field Validation – Corporate Information | Verify Licence Issue Date cannot be a future date | Manual | not automated |
| TC-O-022 | Field Validation – Corporate Information | Verify Licence Number is required | Manual | not automated |
| TC-O-023 | Field Validation – Corporate Information | Verify Licence Number does not accept special characters | Manual | not automated |
| TC-O-024 | Field Validation – Corporate Information | Verify Legal Status is required | Manual | not automated |
| TC-O-025 | Field Validation – Corporate Information | Verify Company is required | Manual | not automated |
| TC-O-026 | Field Validation – Corporate Information | Verify NBFC Type is required | Manual | not automated |
| TC-O-027 | Field Validation – Corporate Information | Verify City is required | Manual | not automated |
| TC-O-028 | Field Validation – Corporate Information | Verify Residential Status is required | Manual | not automated |
| TC-O-029 | Field Validation – Corporate Information | Verify Mailing City is required | Manual | not automated |
| TC-O-030 | Field Validation – Corporate Information | Verify Mailing Province is required | Manual | not automated |
| TC-O-031 | Field Validation – Corporate Information | Verify Registered Address is required | Manual | not automated |
| TC-O-032 | Field Validation – Corporate Information | Verify Registered Address maximum length | Manual | not automated |
| TC-O-033 | Field Validation – Corporate Information | Verify Mailing Address is required | Manual | not automated |
| TC-O-034 | Field Validation – Corporate Information | Verify Contact Person Name does not accept numbers or special characters | Manual | not automated |
| TC-O-035 | Field Validation – Corporate Information | Verify Mobile Number is required | Manual | not automated |
| TC-O-036 | Field Validation – Corporate Information | Verify Mobile Number does not accept alphabets | Manual | not automated |
| TC-O-037 | Field Validation – Corporate Information | Verify Mobile Number with fewer than 11 digits is rejected | Manual | not automated |
| TC-O-038 | Field Validation – Corporate Information | Verify Mobile Number with more than 11 digits is rejected | Manual | not automated |
| TC-O-039 | Field Validation – Corporate Information | Verify Mobile Number must start with 03 | Manual | not automated |
| TC-O-040 | Field Validation – Corporate Information | Verify Email is required | Manual | not automated |
| TC-O-041 | Field Validation – Corporate Information | Verify Email without "@" is rejected | Manual | not automated |
| TC-O-042 | Field Validation – Corporate Information | Verify Email without a domain is rejected | Manual | not automated |
| TC-O-043 | Field Validation – Corporate Information | Verify Email with spaces is rejected | Manual | not automated |
| TC-O-044 | Risk & FATCA | Verify the Risk and FATCA questionnaire is saved with valid answers | Automated: full flow | stage 2 |
| TC-O-045 | Risk & FATCA | Verify the questionnaire cannot be saved with unanswered questions | Manual | not automated |
| TC-O-046 | Field Validation – Risk & FATCA | Verify IBAN is required | Manual | not automated |
| TC-O-048 | Field Validation – Risk & FATCA | Verify IBAN with fewer than 24 characters is rejected | Manual | not automated |
| TC-O-049 | Field Validation – Risk & FATCA | Verify IBAN with more than 24 characters is rejected | Manual | not automated |
| TC-O-050 | Field Validation – Risk & FATCA | Verify IBAN does not accept special characters | Manual | not automated |
| TC-O-051 | Field Validation – Risk & FATCA | Verify Bank Name is required | Manual | not automated |
| TC-O-052 | Field Validation – Risk & FATCA | Verify Number of Directors does not accept alphabets or decimals | Manual | not automated |
| TC-O-053 | Field Validation – Risk & FATCA | Verify Number of Directors cannot be zero or negative | Manual | not automated |
| TC-O-054 | Field Validation – Risk & FATCA | Verify financial amount fields do not accept alphabets | Manual | not automated |
| TC-O-055 | Field Validation – Risk & FATCA | Verify financial amount fields do not accept negative values | Manual | not automated |
| TC-O-056 | Field Validation – Risk & FATCA | Verify the questionnaire date can be a future date | Manual | not automated |
| TC-O-057 | Directors & Key Management | Verify a director is added with valid data | Automated: full flow | stage 2 |
| TC-O-058 | Directors & Key Management | Verify a key management person is added with valid data | Automated: full flow | stage 2 |
| TC-O-059 | Directors & Key Management | Verify Shareholding field is shown only for directors | Manual | not automated |
| TC-O-060 | Directors & Key Management | Verify the number of directors added matches the Risk & FATCA answer | Manual | not automated |
| TC-O-061 | Directors & Key Management | Verify a single-holder designation cannot be given to two people | Manual | not automated |
| TC-O-062 | Directors & Key Management | Verify a director can be edited | Manual | not automated |
| TC-O-063 | Directors & Key Management | Verify a director can be deleted | Manual | not automated |
| TC-O-064 | Directors & Key Management | Verify a director who is a committee member cannot be deleted | Manual | not automated |
| TC-O-065 | Field Validation – Directors & Key Mgmt | Verify Full Name is required | Manual | not automated |
| TC-O-066 | Field Validation – Directors & Key Mgmt | Verify Full Name does not accept numbers or special characters | Manual | not automated |
| TC-O-067 | Field Validation – Directors & Key Mgmt | Verify Father/Husband Name is required | Manual | not automated |
| TC-O-068 | Field Validation – Directors & Key Mgmt | Verify CNIC is required | Manual | not automated |
| TC-O-069 | Field Validation – Directors & Key Mgmt | Verify CNIC does not accept alphabets | Manual | not automated |
| TC-O-070 | Field Validation – Directors & Key Mgmt | Verify CNIC with fewer than 13 digits is rejected | Manual | not automated |
| TC-O-071 | Field Validation – Directors & Key Mgmt | Verify CNIC with more than 13 digits is rejected | Manual | not automated |
| TC-O-072 | Field Validation – Directors & Key Mgmt | Verify a duplicate CNIC is not allowed | Manual | not automated |
| TC-O-073 | Field Validation – Directors & Key Mgmt | Verify CNIC Issue Date cannot be a future date | Manual | not automated |
| TC-O-074 | Field Validation – Directors & Key Mgmt | Verify CNIC Expiry Date cannot be before CNIC Issue Date | Manual | not automated |
| TC-O-075 | Field Validation – Directors & Key Mgmt | Verify an expired CNIC is not accepted | Manual | not automated |
| TC-O-076 | Field Validation – Directors & Key Mgmt | Verify Passport Number does not accept special characters | Manual | not automated |
| TC-O-077 | Field Validation – Directors & Key Mgmt | Verify Passport Expiry Date cannot be before Passport Issue Date | Manual | not automated |
| TC-O-078 | Field Validation – Directors & Key Mgmt | Verify Date of Birth is required | Manual | not automated |
| TC-O-079 | Field Validation – Directors & Key Mgmt | Verify Date of Birth cannot be a future date | Manual | not automated |
| TC-O-080 | Field Validation – Directors & Key Mgmt | Verify a person under 18 years cannot be added | Manual | not automated |
| TC-O-081 | Field Validation – Directors & Key Mgmt | Verify Years of Experience does not accept alphabets | Manual | not automated |
| TC-O-082 | Field Validation – Directors & Key Mgmt | Verify Years of Experience cannot be negative | Manual | not automated |
| TC-O-083 | Field Validation – Directors & Key Mgmt | Verify Shareholding cannot be more than 100% | Manual | not automated |
| TC-O-084 | Field Validation – Directors & Key Mgmt | Verify Shareholding cannot be negative | Manual | not automated |
| TC-O-085 | Field Validation – Directors & Key Mgmt | Verify Shareholding does not accept alphabets | Manual | not automated |
| TC-O-086 | Field Validation – Directors & Key Mgmt | Verify total shareholding of all directors cannot exceed 100% | Manual | not automated |
| TC-O-087 | Field Validation – Directors & Key Mgmt | Verify Designation is required | Manual | not automated |
| TC-O-088 | Field Validation – Directors & Key Mgmt | Verify Nationality is required | Manual | not automated |
| TC-O-089 | Field Validation – Directors & Key Mgmt | Verify Qualification is required | Manual | not automated |
| TC-O-090 | Field Validation – Directors & Key Mgmt | Verify City is required | Manual | not automated |
| TC-O-091 | Field Validation – Directors & Key Mgmt | Verify Residential Address is required | Manual | not automated |
| TC-O-092 | Field Validation – Directors & Key Mgmt | Verify the CNIC/Passport document is required | Manual | not automated |
| TC-O-093 | Field Validation – Directors & Key Mgmt | Verify the CNIC/Passport document does not accept unsupported file types | Manual | not automated |
| TC-O-094 | Field Validation – Directors & Key Mgmt | Verify the same validations apply to the Key Management form | Manual | not automated |
| TC-O-095 | Committee | Verify a committee is created with members | Automated: full flow | stage 2 |
| TC-O-096 | Committee | Verify Committee Name is required | Manual | not automated |
| TC-O-097 | Committee | Verify a committee cannot be saved without members | Manual | not automated |
| TC-O-098 | Committee | Verify a duplicate Committee Name is not allowed | Manual | not automated |
| TC-O-099 | Committee | Verify Committee Name does not accept only special characters | Manual | not automated |
| TC-O-100 | Committee | Verify committee members can be edited | Manual | not automated |
| TC-O-101 | Committee | Verify a committee can be deleted | Manual | not automated |
| TC-O-102 | Onboarding Documents | Verify the required onboarding document types are listed | Manual | not automated |
| TC-O-103 | Onboarding Documents | Verify all required documents can be uploaded | Automated: full flow | stage 2 |
| TC-O-104 | Onboarding Documents | Verify an unsupported file type is not accepted | Manual | not automated |
| TC-O-105 | Onboarding Documents | Verify a file larger than the size limit is not accepted | Manual | not automated |
| TC-O-106 | Onboarding Documents | Verify an empty (0 KB) file is not accepted | Manual | not automated |
| TC-O-107 | Onboarding Documents | Verify an uploaded document can be viewed, replaced and deleted | Manual | not automated |
| TC-O-108 | Submit Onboarding | Verify a complete onboarding is submitted for review | Automated: full flow | stage 2 |
| TC-O-109 | Submit Onboarding | Verify an empty onboarding cannot be submitted | Manual | not automated |
| TC-O-110 | Submit Onboarding | Verify onboarding cannot be submitted when Risk & FATCA is not saved | Manual | not automated |
| TC-O-111 | Submit Onboarding | Verify onboarding cannot be submitted when no directors are added | Manual | not automated |
| TC-O-112 | Submit Onboarding | Verify onboarding cannot be submitted when no committee is created | Manual | not automated |
| TC-O-113 | Submit Onboarding | Verify onboarding cannot be submitted when one required document is not uploaded | Manual | not automated |
| TC-O-114 | Submit Onboarding | Verify a submitted onboarding cannot be edited | Manual | not automated |
| TC-O-115 | Onboarding Approval | Verify approvers get no task for an onboarding that is not submitted | Manual | not automated |
| TC-O-116 | Onboarding Approval | Verify approver 1 (ali.said) can approve the onboarding | Automated: full flow | stage 2 |
| TC-O-117 | Onboarding Approval | Verify approver 2 (bilal.razzaq) can approve the onboarding | Automated: full flow | stage 2 |
| TC-O-118 | Onboarding Approval | Verify approver 3 (ayesha) can approve the onboarding | Automated: full flow | stage 2 |
| TC-O-119 | Onboarding Approval | Verify approver 4 (shariq) can approve the onboarding | Automated: full flow | stage 2 |
| TC-O-120 | Onboarding Approval | Verify approver 2 cannot see the task before approver 1 approves | Manual | not automated |
| TC-O-121 | Onboarding Approval | Verify an approver cannot approve the same onboarding twice | Manual | not automated |
| TC-O-122 | Onboarding Approval | Verify a user outside the hierarchy cannot approve | Manual | not automated |
| TC-O-123 | Onboarding Approval | Verify the approval history shows each approver and comment | Manual | not automated |
| TC-O-124 | Onboarding Approval | Verify a credit proposal is created after the final onboarding approval | Automated: full flow | stage 3 checks the CP is Initiated |
| TC-O-125 | Onboarding Rejection | Verify approver 1 (ali.said) can reject the onboarding | Automated: run option | E2E_STOP_AFTER=onboarding E2E_REJECT_BY=TL |
| TC-O-126 | Onboarding Rejection | Verify approver 2 (bilal.razzaq) can reject the onboarding | Automated: run option | E2E_STOP_AFTER=onboarding E2E_REJECT_BY=PMD |
| TC-O-127 | Onboarding Rejection | Verify approver 3 (ayesha) can reject the onboarding | Automated: run option | E2E_STOP_AFTER=onboarding E2E_REJECT_BY=CO |
| TC-O-128 | Onboarding Rejection | Verify approver 4 (shariq) can reject the onboarding | Automated: run option | E2E_STOP_AFTER=onboarding E2E_REJECT_BY=CM |
| TC-O-129 | Onboarding Rejection | Verify a rejection reason is required | Manual | not automated |
| TC-O-130 | Onboarding Rejection | Verify the rejection reason does not accept only spaces | Manual | not automated |
| TC-O-131 | Onboarding Rejection | Verify cancelling the reject popup keeps the task pending | Manual | not automated |
| TC-O-132 | Onboarding Rejection | Verify the Creator sees the rejected onboarding with the reason | Automated: run option | status check after any onboarding rejection |
| TC-O-133 | Onboarding Rejection | Verify the Creator can edit a rejected onboarding | Automated: run option | E2E_REJECT_BY=<role> E2E_RESUBMIT=1 |
| TC-O-134 | Onboarding Rejection | Verify a resubmitted onboarding restarts from the first approver | Automated: run option | E2E_REJECT_BY=<role> E2E_RESUBMIT=1 |
| TC-O-135 | Onboarding Rejection | Verify a rejected onboarding is removed from all approvers' tasks | Manual | not automated |
| TC-O-136 | Onboarding Rejection | Verify earlier approvals are kept in history after rejection | Manual | not automated |
| TC-O-137 | Onboarding Rejection | Verify no credit proposal is created for a rejected onboarding | Automated: run option | E2E_REJECT_BY=CM (then check Credit List manually) |
