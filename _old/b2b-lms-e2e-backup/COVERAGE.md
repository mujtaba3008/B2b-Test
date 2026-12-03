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

## Leads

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

## Onboarding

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

## Credit Proposal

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

## FOL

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

## Disbursement

| TC ID | Scenario | Test case | Coverage | How |
|---|---|---|---|---|
| TC-DSB-001 | Initiation (RO) | RO creates and submits a valid disbursement request | Automated: full flow | stage 5 |
| TC-DSB-002 | Initiation (RO) | Submit with mandatory fields left blank | Manual | not automated |
| TC-DSB-003 | Initiation (RO) | Amount greater than available/sanctioned limit | Manual | not automated |
| TC-DSB-004 | Initiation (RO) | Amount exactly equal to available limit | Manual | not automated |
| TC-DSB-005 | Initiation (RO) | Invalid amount formats | Manual | not automated |
| TC-DSB-006 | Initiation (RO) | Save as draft and resume later | Manual | not automated |
| TC-DSB-007 | Initiation (RO) | Document upload validation | Manual | not automated |
| TC-DSB-008 | Initiation (RO) | Duplicate request for same loan while one is pending | Manual | not automated |
| TC-DSB-009 | Initiation (RO) | Request for ineligible loan | Manual | not automated |
| TC-DSB-010 | Initiation (RO) | Double-click on Submit | Manual | not automated |
| TC-DSB-011 | Initiation (RO) | RO withdraws/cancels request before TL action | Manual | not automated |
| TC-DSB-012 | Workflow Routing | Full end-to-end approval path | Automated: full flow | stage 5 |
| TC-DSB-013 | Workflow Routing | TL approval routes to RMDH | Automated: full flow | stage 5 |
| TC-DSB-014 | Workflow Routing | RMDH (1st review) approval routes to COO | Automated: full flow | stage 5 |
| TC-DSB-015 | Workflow Routing | COO approval routes to AVP (CAD) – afnan.iqbal | Automated: full flow | stage 5 |
| TC-DSB-016 | Workflow Routing | AVP (CAD) approval routes to VP | Automated: full flow | stage 5 |
| TC-DSB-017 | Workflow Routing | VP approval routes to RMDH (2nd review) | Automated: full flow | stage 5 |
| TC-DSB-018 | Workflow Routing | RMDH (2nd review) approval routes to CEO, not COO | Automated: full flow | stage 5 |
| TC-DSB-019 | Workflow Routing | CEO final approval | Automated: full flow | stage 5 |
| TC-DSB-020 | Workflow Routing | RMDH queue distinguishes 1st and 2nd review | Manual | not automated |
| TC-DSB-021 | Workflow Routing | Approvers see only requests at their own stage | Manual | not automated |
| TC-DSB-022 | Reject / Return | TL rejects request | Automated: run option | E2E_STOP_AFTER=disbursement E2E_REJECT_BY=TL |
| TC-DSB-023 | Reject / Return | Reject without remarks | Manual | not automated |
| TC-DSB-024 | Reject / Return | Rejection at COO stage | Automated: run option | E2E_REJECT_BY=COO |
| TC-DSB-025 | Reject / Return | Rejection at AVP (CAD) stage | Automated: run option | E2E_REJECT_BY=AVP |
| TC-DSB-026 | Reject / Return | Rejection at CEO (last) stage | Automated: run option | E2E_REJECT_BY=CEO |
| TC-DSB-027 | Reject / Return | Send back / return for correction | Automated: run option | E2E_SEND_BACK_BY=<role> E2E_RESUBMIT=1 |
| TC-DSB-028 | Reject / Return | Return from AVP (CAD) for missing document | Automated: run option | E2E_SEND_BACK_BY=AVP E2E_RESUBMIT=1 |
| TC-DSB-029 | Reject / Return | Approval remarks visible to later approvers | Manual | not automated |
| TC-DSB-030 | Access Control | RO cannot approve own request | Manual | not automated |
| TC-DSB-031 | Access Control | Act on a request not at your stage | Manual | not automated |
| TC-DSB-032 | Access Control | Skip level via URL or API tampering | Manual | not automated |
| TC-DSB-033 | Access Control | Only afnan.iqbal can act at AVP (CAD) stage | Manual | not automated |
| TC-DSB-034 | Access Control | afnan.iqbal cannot act at other stages | Manual | not automated |
| TC-DSB-035 | Access Control | Same RMDH user acts at both RMDH stages | Manual | not automated |
| TC-DSB-036 | Access Control | Branch/team data scoping | Manual | not automated |
| TC-DSB-037 | Access Control | Request locked after submission | Manual | not automated |
| TC-DSB-038 | Access Control | Approver cannot re-act after their action | Manual | not automated |
| TC-DSB-039 | Access Control | Approver user disabled or on leave | Manual | not automated |
| TC-DSB-040 | Concurrency & Session | Two users act on the same request simultaneously | Manual | not automated |
| TC-DSB-041 | Concurrency & Session | Session timeout during approval | Manual | not automated |
| TC-DSB-042 | Notifications | Next approver notified at each transition | Manual | not automated |
| TC-DSB-043 | Notifications | RO notified of final outcome | Manual | not automated |
| TC-DSB-044 | Notifications | Notification content and link | Manual | not automated |
| TC-DSB-045 | Audit Trail | Complete history for full approval | Manual | not automated |
| TC-DSB-046 | Audit Trail | Audit trail is tamper-proof | Manual | not automated |
| TC-DSB-047 | Data Integrity | Data unchanged across stages | Manual | not automated |
| TC-DSB-048 | Data Integrity | Available limit updated after final approval | Manual | not automated |
| TC-DSB-049 | Data Integrity | Rejected/withdrawn request does not consume limit | Manual | not automated |
| TC-DSB-050 | Dashboard & Search | Pending counts update correctly | Manual | not automated |
| TC-DSB-051 | Dashboard & Search | Search and filter requests | Manual | not automated |
| TC-DSB-052 | Dashboard & Search | Workflow tracker on request detail | Manual | not automated |
| TC-DSB-053 | Dashboard & Search | Export list/report | Manual | not automated |
| TC-DSB-054 | Security | XSS in remarks and text fields | Manual | not automated |
| TC-DSB-055 | Security | SQL injection in search/filters | Manual | not automated |
| TC-DSB-056 | Security | IDOR on request ID | Manual | not automated |
| TC-DSB-057 | Security | Direct API call without/with expired token | Manual | not automated |
| TC-DSB-058 | Non-functional | Response time of approval actions | Manual | not automated |
| TC-DSB-059 | Non-functional | Browser and device compatibility | Manual | not automated |
| TC-DSB-060 | Non-functional | Timestamp and time zone consistency | Manual | not automated |
