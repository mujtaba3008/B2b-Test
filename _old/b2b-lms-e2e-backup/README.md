# B2B LMS – End-to-End Playwright Suite

Built from the module test case workbooks (Leads v1.1, Onboarding v1.1, Credit Proposal v1.1,
FOL – confirmed flow 30-Nov-2026, Disbursement). Test case IDs are noted in the code.
`COVERAGE.md` lists every test case and whether/how the script covers it.

Flow for one institution: **Lead → Onboarding → Credit Proposal → FOL → Disbursement**

## Setup (Windows PowerShell)
```powershell
npm install
npx playwright install chromium
npm run typecheck
```

## Run
```powershell
npm run test:headed          # full flow, browser visible
npm run test:e2e             # full flow, headless
npm run test:validation      # Add Lead field validations
npm run report               # HTML report: error + failure screenshot
$env:E2E_DEBUG="1"           # also record trace + video for failed tests (slower; use when debugging a failure)
Remove-Item Env:E2E_* -ErrorAction SilentlyContinue   # clear options before a new run
```

## Who does what (from the test cases)
| Module | Maker | Approvers (in order) | Where approvers act | Other actions |
|---|---|---|---|---|
| Lead | RO: create, Documents, Term Sheet, Submit | TL → PMD → VP_VCM → RO (final) | Leads list → Review | Reject → back to RO, edit, resubmit (restarts at TL) |
| Onboarding | RO: Corporate, Risk & FATCA, Directors & Key Mgmt, Committees, Documents, Submit | TL → PMD → CO → CM | My Tasks → Review | Reject → back to RO, edit, resubmit (restarts at TL) |
| Credit Proposal | RO: Credit List → Edit → 23 sections → Submit | TL → PMD → CO → CM → VCM → CRCO (confirmed) | My Tasks | Send Back → RO, resubmit; Reject → ends (Rejected) |
| FOL | AM / RO / VCM / SAC steps (below) | – | FOL tabs | RO Recommendations, VCM approve/reject, SAC reject, AM re-upload |
| Disbursement | RO: New Request | TL → PMDH (bilal.razzaq) → COO → AVP/CAD (afnan.iqbal) → VP/VCM (ailya.zaidi) → CRCO → CEO (confirmed) | My Tasks | Reject (ends), Return/Send Back → RO, resubmit |

## Run options
| Variable | What it does |
|---|---|
| `E2E_INSTITUTION="ABC Test 01"` | Your own name (new name when starting from lead). Empty = random name |
| `E2E_START_AT=cp` | Start from a stage (existing institution; needs `E2E_INSTITUTION`) |
| `E2E_STOP_AFTER=cp` | Stop after a stage: `lead`, `onboarding`, `cp`, `fol`, `disbursement` |
| `E2E_ACTION_AT=lead` | Stage where the options below apply (default: `E2E_STOP_AFTER`) |
| `E2E_RESUME_FROM=CO` | Existing record already waiting with this role: skip create/submit, start the chain here |
| `E2E_NO_APPROVAL=1` | Submit, nobody approves |
| `E2E_APPROVE_UNTIL=PMD` | Approve up to and including this role, then stop |
| `E2E_REJECT_BY=CM` | Approve up to this role, then it rejects |
| `E2E_SEND_BACK_BY=CO` | CP / Disbursement only: approve up to this role, then it sends back to RO |
| `E2E_RESUBMIT=1` | After a lead/onboarding rejection or a CP/disbursement send back: maker corrects, resubmits, chain completes |
| `E2E_RECREATE=1` | Optional, after a CP rejection: RO clicks Recreate CP (REJ-04 in the workbook), fills, full approval |
| `FIN_TYPE=CONVENTIONAL` | Term Finance only (no Islamic docs, no SAC). Default `ISLAMIC` = both facilities |
| `OB_DIRECTORS=1`, `OB_KEY_MGMT=1` | How many directors / key management persons to declare and add |
| `DISB_AMOUNT=1000000` | Disbursement request amount |

### FOL steps and branches
Steps: `am-upload-draft`, `ro-draft-review`, `am-print`, `am-upload-printed`, `ro-accepted-copy`,
`am-financing-docs`, `sac-review`, `ro-financing-review`, `am-signed-copies`, `am-cp-docs`, `am-legal-opinion`.

| Variable | Values |
|---|---|
| `E2E_FOL_STOP_AFTER` / `E2E_FOL_RESUME_FROM` | any step above |
| `E2E_FOL_DRAFT_REVIEW` | `approve` (default), `recommend` (stop at VCM), `recommend-vcm-approve`, `recommend-vcm-reject` |
| `E2E_FOL_SAC` | `approve` (default), `reject` (stop), `reject-reupload` |
| `E2E_FOL_RO_DOCS` | `approve` (default), `recommend` (stop), `recommend-reupload` |

## Examples
```powershell
# Random institution, everything up to an approved credit proposal
$env:E2E_STOP_AFTER="cp"; npm run test:headed

# Lead rejected by PMD, RO corrects and resubmits, then continue to onboarding
$env:E2E_ACTION_AT="lead"; $env:E2E_REJECT_BY="PMD"; $env:E2E_RESUBMIT="1"; $env:E2E_STOP_AFTER="onboarding"

# CP sent back by CO to RO, RO corrects and resubmits
$env:E2E_STOP_AFTER="cp"; $env:E2E_SEND_BACK_BY="CO"; $env:E2E_RESUBMIT="1"

# Existing institution: disbursement waiting with CRCO, CRCO rejects
$env:E2E_INSTITUTION="ABC Test 05"; $env:E2E_START_AT="disbursement"; $env:E2E_RESUME_FROM="CRCO"; $env:E2E_REJECT_BY="CRCO"; $env:E2E_STOP_AFTER="disbursement"

# FOL: SAC rejects an Islamic document, AM re-uploads, flow continues
$env:E2E_STOP_AFTER="fol"; $env:E2E_FOL_SAC="reject-reupload"
```

## First runs: calibrating to the real screens
Screen texts come from the test cases, but the exact HTML is unknown. When a step fails it says
what it could not find (e.g. `"Upload Offer Letter Documents" not found`). Run `npm run codegen`,
click through that screen, fix the entry in `src/config/selectors.ts`, and resume with
`E2E_INSTITUTION` + `E2E_START_AT` (+ `E2E_RESUME_FROM` / `E2E_FOL_RESUME_FROM`).

## Open questions (marked in the code)
- CP: the workbook says the AM fills the CP and receives send backs; confirmed flow is RO (FLOW.CP_MAKER in constants.ts).
- After a CP send back: restart from level 1 or from the approver who sent back (SBK-04 remark). The script handles both.
- After VCM approves an RO recommendation: does the draft go back to AM or RO? Script continues with AM printing (TC-FOL-088).
- Disbursement: test cases describe "Disbursement > New Request"; TC-FOL-086 mentions "Proposed Disbursements" tranches. Confirm the real entry point.
