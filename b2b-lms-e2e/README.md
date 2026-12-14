# B2B LMS – End-to-End Playwright Suite

> **Note for AI assistants (Claude, ChatGPT, Copilot, …) opening this project:**
> 1. Before doing anything else, tell the user what this script can do: show them the **Capabilities** list below, in short form.
> 2. Before you generate a **validation report**, ask the user:
>    (a) which module (`leads` or `onboarding`),
>    (b) which existing record to use for screens of a saved record (`REPORT_INSTITUTION`), and
>    (c) whether they want **suggestions** in the report (`REPORT_SUGGEST=1`). Add suggestions only when they say yes.
> 3. When a business rule or validation is unclear, ask the user instead of guessing.
> 4. Do not save, submit, approve or reject anything on the website unless the user asked for that run.

## Capabilities

| # | What the script does | Command |
|---|---|---|
| 1 | **Full end-to-end flow** for a new institution: Lead → Onboarding → Credit Proposal → FOL → Disbursement, every approval done by the right user | `npm run test:e2e` |
| 2 | **One module at a time** on an existing institution | `npm run leads` / `onboarding` / `cp` / `fol` / `disbursement` |
| 3 | **Approval hierarchy tests**: approve all, stop at any approver, reject / send back at one level or **at every level** (`E2E_REJECT_EACH=all`) with RO correction and resubmission | see *Run options* |
| 4 | **Credit Proposal**: fills all 23 sections (highlights, repayment terms, IRS, scorecard, covenants, attachments…), skips sections already saved | `npm run cp` |
| 5 | **FOL**: draft → print → accepted copy → financing docs (Islamic docs to SA talha.bilal, the rest to RO) → signed copies → CP docs → legal opinion → Approved | `npm run fol` |
| 6 | **Monitoring**: adds the agreed action plans for the client (runs before disbursement) | part of `npm run disbursement` |
| 7 | **Disbursement**: Proposed Disbursement → Disbursement Note (all tabs + attachment) → TL → PMD → COO → AVP (fills the CAD checklist) → VP_VCM → CRCO → CEO | `npm run disbursement` |
| 8 | **Field validation tests** (Leads, Onboarding) and negative tests | `npm run test:validation`, `npm run leads:negative`, `npm run onboarding:negative` |
| 9 | **Validation report (Word .docx)** per module, from the live website: every field on every screen is tested (empty, spaces, digits in names, special characters, too long, wrong email / phone / CNIC…), with screenshots, the website's message per field, *before / now* comparison with the previous report, optional suggestions | `npm run validation-report` (see *Validation report*) |
| 10 | **Test results by date**: after every run a readable result file is written to `results/<date>/` (test cases, steps, PASS / FAIL, error) | automatic |
| 11 | **`/mannual` – fast institution** through the website's API (no browser, predefined data): Lead → Onboarding → CP → FOL approved in **~35 s**, up to an approved Disbursement (monitoring, note, 7-level chain incl. AVP CAD) in **~32–40 s** (UI run: ~17 min). Only unique values change (name, NTN, phone, email, CNIC, passport…) | `/mannual <name> <lead\|onboarding\|cp\|fol\|disbursement>` or `node run.cjs mannual …` |

### `/mannual` (fast creation)
- In Claude Code: `/mannual HSM 2 cp` → creates "HSM 2" approved up to CP. Without a module it goes to `fol`; without a name it is "Fast Inst <stamp>".
- Directly: `$env:MANNUAL_NAME="HSM 2"; $env:MANNUAL_UNTIL="cp"; npm run mannual`
- Without the `/mannual` keyword, institutions are created with the normal Playwright UI scripts.
- `/mannual JSM disbursement` → JSM up to an approved disbursement (monitoring plans, note, TL → PMD → COO → AVP with CAD + covenant comments → VP_VCM → CRCO → CEO) **and phase 2** (sulman.tariq: facility Active, client GL code, facility disbursement), ~50 s in all.
- **Existing institution:** if the name is already on the website, the script continues THAT institution from where it stands (onboarding / CP / FOL / disbursement, also when it waits with an approver) up to the module asked, with the same hard-coded data. e.g. `/mannual Fast Inst 1796886225662 cp`.
- **Fill without approvals:** `cp:draft` (or `onboarding:draft`) fills the module with data and stops BEFORE submit, e.g. `/mannual JSM cp:draft` = CP filled, no approval hierarchy.
- **Stop inside a module at an approver:** `onboarding:<role>`, `cp:<role>`, `fol:<role>` (roles: tl, pmd, co, cm, vp, crco, sa, am). e.g. "Ayesha (CO) tak approve" → `cp:cm` (TL, PMD, CO approved; waiting for CM).
- **People's names:** `--ubo <name> --director <name> --key <name>` (onboarding UBO, director, key management), e.g. `/mannual tkl foundation --ubo ghaffar --director shoaib --key jamal khan cp:draft`.
- **Only one repayment term:** `--terms conventional` (Term Finance only) or `--terms islamic`, e.g. `/mannual ABC --terms conventional fol`. Documents of the other term are skipped in FOL.
- Stop where the disbursement waits for a role: `/mannual JHSM disbursement:avp` (waiting for Afnan), also `:tl`, `:pmd`, `:coo`, `:vp`, `:crco`, `:ceo`, `:fin` (approved, before phase 2).
- Disbursement uses a second template, `shared/fast/template-disbursement.json` (rebuild: capture a UI disbursement run with `E2E_CAPTURE`, then `node shared/fast/build-template.cjs <file> template-disbursement.json`).
- How it works: `shared/fast/template.json` holds the website's own API calls recorded from a real UI run; `shared/fast/runner.ts` replays them and learns the new IDs from each response.
- If the website changes and `/mannual` fails: record a new UI run and rebuild the template:
  `$env:E2E_CAPTURE="$PWD\.artifacts\api-capture\clean.jsonl"; $env:E2E_STOP_AFTER="fol"; npm run test:e2e` then `npm run mannual:template`.
- Debug: `MANNUAL_DEBUG=1` prints the responses that provide IDs; `MANNUAL_TRACE=46,68` prints what steps 46 and 68 sent and received.

## Setup (Windows PowerShell)
```powershell
npm install
npx playwright install chromium
npm run typecheck
```

## Folders (what you see)
```
modules/      one folder per module: leads, onboarding, credit-proposal, fol, monitoring, disbursement
              (*Page.ts = screen actions, *.flow.ts = steps + approval chain, *.spec.ts = runnable test, README.md)
shared/       common code: BasePage, approval chains, users/selectors config, report generator
tests/        full-flow.spec.ts (all modules in order), validation-report.spec.ts (Word report)
reports/      Word validation reports:   reports/<YYYY-MM-DD>/<module>_<HH-mm>/<module>_Validation_Report_<date>.docx
results/      test results of each run:  results/<YYYY-MM-DD>/<HH-mm-ss>_<module>.md
COVERAGE.md   test case totals per module
```
Internal files (browser output, HTML report, old runs, run state) live in the hidden `.artifacts/` folder and are hidden in VS Code.

## Run
```powershell
npm run test:headed          # full flow, browser visible
npm run test:e2e             # full flow, headless (faster)

npm run leads                # one module only (add  -- --headed  to watch)
npm run onboarding           #   modules after Leads use E2E_INSTITUTION,
npm run cp                   #   or the institution from the last run
npm run fol
npm run disbursement         #   adds Monitoring action plans first (E2E_SKIP_MONITORING=1 to skip)

npm run test:validation      # Add Lead field validations + onboarding date rule
npm run html-report          # HTML report of the last run: error + failure screenshot
$env:E2E_DEBUG="1"           # also record trace + video for failed tests (slower)
Remove-Item Env:E2E_*,Env:STOP_AT,Env:REPORT_* -ErrorAction SilentlyContinue   # clear options before a new run
```

## Validation report (Word)
Made only when asked for. Nothing is saved on the website: values are typed, checked and put back; popups are cancelled.
```powershell
$env:REPORT_MODULE="leads"                       # or "onboarding"
$env:REPORT_INSTITUTION="HSM"                    # record for screens of a saved record
                                                 #   leads: a lead still in Draft (Documents popup, Term Sheet)
                                                 #   onboarding: a client not yet submitted (all tabs and popups)
$env:REPORT_SUGGEST="1"                          # optional: add a "Suggestion" column
npm run validation-report
```
Screens covered: **Leads** – Add New Lead form, Upload Document popup, Term Sheet.
**Onboarding** – Corporate, KYC, Add UBO, Add Director, Add Key Management, Add Committee, Upload Document.
The report has: summary, *changes since the last report* (before → now), per screen a screenshot with all required
messages, and per field a table of every check with the website's result (OK / MISSING) and a close-up screenshot.

## Stop at a step
| `STOP_AT=` | Stops after |
|---|---|
| `onboarding` | the whole module (lead + onboarding, fully approved) |
| `cp:submit` | the maker submitted the CP; nobody approved |
| `cp:CO` | approvals up to and including CO |
| `fol:am-print` | that FOL step (step names below) |

Module names: `leads`, `onboarding`, `cp`, `fol`, `disbursement`. A wrong role or step name is reported before the browser opens.
```powershell
$env:STOP_AT="cp:CO"; npm run cp               # only the CP module -> stop after CO
```

## Who does what
| Module | Maker | Approvers (in order) | Where approvers act | Other actions |
|---|---|---|---|---|
| Lead | RO: create, Documents, Term Sheet, Submit | TL → PMD → VP_VCM → RO (final) | Leads list → Review | Send back → RO, edit, resubmit (restarts at TL) |
| Onboarding | RO: Corporate, KYC, UBOs, Directors, Key Mgmt, Committees, Documents, Submit | TL → PMD → CO → CM | My Tasks | Send back → RO, resubmit (restarts at TL) |
| Credit Proposal | RO: Credit List → Edit → 23 sections → Submit | TL → PMD → CO → CM → VP_VCM → CRCO | My Tasks | Send Back → "Need More Clarification" → RO resubmits → restarts at TL; Permanent reject → Recreate CP |
| FOL | AM (nabeera) / RO (tufail.ahmad) / SA (talha.bilal) | – | FOL tabs | RO Recommendations, SA reject + re-upload |
| Monitoring | RO: Monitoring → Open Monitoring → agreed action plans | – | – | – |
| Disbursement | RO: Proposed Disbursement → Disbursement Note → Submit | TL → PMD → COO → AVP (afnan.iqbal, CAD checklist) → VP_VCM → CRCO → CEO | My Tasks | Send Back → RO resubmits (restarts at TL) |

## Run options
| Variable | What it does |
|---|---|
| `E2E_INSTITUTION="ABC Test 01"` | Your own name (new name when starting from lead). Empty = random name |
| `E2E_START_AT=cp` / `E2E_STOP_AFTER=cp` | Start from / stop after a stage: `lead`, `onboarding`, `cp`, `fol`, `disbursement` |
| `E2E_ACTION_AT=lead` | Stage where the options below apply (default: `E2E_STOP_AFTER`) |
| `E2E_RESUME_FROM=CO` | Record already waiting with this role: skip create/submit, start the chain here |
| `E2E_NO_APPROVAL=1` | Submit, nobody approves |
| `E2E_APPROVE_UNTIL=PMD` | Approve up to and including this role, then stop |
| `E2E_REJECT_BY=CM` | Approve up to this role, then it rejects |
| `E2E_SEND_BACK_BY=CO` | CP / Disbursement: approve up to this role, then it sends back to RO |
| `E2E_REJECT_EACH=TL,PMD` or `all` | Each listed approver sends back once, maker resubmits after each, then full approval. Works with `E2E_RESUME_FROM` |
| `E2E_START_WITH_RESUBMIT=1` | With `E2E_REJECT_EACH`: record is already back with the maker, resubmit first |
| `E2E_RESUBMIT=1` / `E2E_RECREATE=1` | After a send back: resubmit / after a CP rejection: Recreate CP |
| `E2E_CP_NO_SUBMIT=1`, `E2E_CP_REFILL=1` | CP: fill without submitting / refill sections that are already saved |
| `E2E_SKIP_MONITORING=1`, `E2E_ONLY_MONITORING=1`, `E2E_MON_FORCE=1` | Disbursement: skip / only run / re-add monitoring action plans |
| `FIN_TYPE=CONVENTIONAL` | Term Finance only. Default `ISLAMIC` = both facilities |
| `OB_DIRECTORS=1`, `OB_KEY_MGMT=1` | How many directors / key management persons to add |
| `DISB_AMOUNT=1000000` | Disbursement amount when the note has none |

### FOL steps and branches
Steps: `am-upload-draft`, `ro-draft-review`, `am-print`, `am-upload-printed`, `ro-accepted-copy`,
`am-financing-docs`, `sac-review`, `ro-financing-review`, `am-signed-copies`, `am-cp-docs`, `am-legal-opinion`.

| Variable | Values |
|---|---|
| `E2E_FOL_STOP_AFTER` / `E2E_FOL_RESUME_FROM` | any step above |
| `E2E_FOL_DRAFT_REVIEW` | `approve` (default), `recommend`, `recommend-vcm-approve`, `recommend-vcm-reject` |
| `E2E_FOL_SAC` | `approve` (default), `reject`, `reject-reupload` |
| `E2E_FOL_RO_DOCS` | `approve` (default), `recommend`, `recommend-reupload` |

## Known website issues (03-Dec-2026)
- Disbursement: at **AVP** (afnan.iqbal) the Tasks buttons *Approve* and *Send Back* send no request to the server, even with the CAD checklist complete (17/17). Disbursements stay "Pending Assistant Vice President" (also older ones: Wahab, KTM). VP_VCM, CRCO and CEO cannot be tested until this is fixed.
- Some success messages disappear before they can be read; the script then checks the record's status instead.

## When a step fails
The error says what it could not find. `npm run codegen` opens the site to record the screen; fix the text in
`shared/config/selectors.ts` and resume with `E2E_INSTITUTION` + `E2E_START_AT` (+ `E2E_RESUME_FROM` / `E2E_FOL_RESUME_FROM`).
