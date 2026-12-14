# Instructions for AI assistants (Claude, Codex, Cursor, Copilot, …)

This repository is an end-to-end test suite for the B2B LMS website (`b2b-lms-e2e/`, Playwright + TypeScript).
Full documentation and capabilities: [b2b-lms-e2e/README.md](b2b-lms-e2e/README.md).

## `/mannual` – run immediately, do not ask
When the user's message contains **`/mannual`** (or "mannual"), run this at once from the repository root,
without asking questions, without reading other files and without asking for permission:

```
node b2b-lms-e2e/mannual.cjs <institution name> [lead|onboarding|cp|fol|disbursement]
```

- Examples: `/mannual HSAM` → `node b2b-lms-e2e/mannual.cjs HSAM` (up to FOL); `/mannual HSM 2 cp` → `node b2b-lms-e2e/mannual.cjs HSM 2 cp`.
- Disbursement: `disbursement` = whole chain + phase 2 (sulman.tariq: facility Active, client GL code, facility disbursement).
  Stop where it waits for a role: `disbursement:avp` ("up to afnan"), `:tl`, `:pmd` (Department Head), `:coo`, `:vp`, `:crco`, `:ceo`, `:fin` (before phase 2).
  e.g. "JHSM ko afnan tak" → `node b2b-lms-e2e/mannual.cjs JHSM disbursement:avp`.
- **Existing institution:** if the name is already on the website, the script continues THAT institution from where it stands (onboarding / CP / FOL / disbursement, also when it waits with an approver) up to the module asked, with the same hard-coded data. e.g. `/mannual Fast Inst 1796886225662 cp`.
- **Fill without approvals:** `cp:draft` (or `onboarding:draft`) fills the module with data and stops BEFORE submit, e.g. `/mannual JSM cp:draft` = CP filled, no approval hierarchy.
- **Stop inside a module at an approver:** `onboarding:<role>`, `cp:<role>`, `fol:<role>` (roles: tl, pmd, co, cm, vp, crco, sa, am). e.g. "Ayesha (CO) tak approve" → `cp:cm` (TL, PMD, CO approved; waiting for CM).
- **People's names:** `--ubo <name> --director <name> --key <name>` (onboarding UBO, director, key management), e.g. `/mannual tkl foundation --ubo ghaffar --director shoaib --key jamal khan cp:draft`.
- **Only one repayment term:** `--terms conventional` (Term Finance only) or `--terms islamic`, e.g. `/mannual ABC --terms conventional fol`. Documents of the other term are skipped in FOL.
- No name given → leave it out (the script uses "Fast Inst <stamp>"). Module words: `lead`, `onboarding`, `cp`, `fol`, `disbursement` (default `fol`).
- It creates the institution through the website's API with predefined data and approves it up to that module (~35 s to FOL, ~40 s to an approved disbursement).
  On a fresh clone the first run installs the npm packages itself (~1 min). Needs Node.js 18+.
- Reply in one or two lines in the user's language: name, module approved up to, time. On failure show the failing step line and stop.

## Everything else: `node run.cjs` (one entry point, no setup needed)
Always use `node run.cjs …` from the repository root. It installs the packages and the browser by itself on the first run,
then runs directly. Do not run `npm install` or other setup yourself.

| User asks for | Run |
|---|---|
| test one module (fresh institution) | `node run.cjs leads` / `onboarding` / `cp` / `fol` / `disbursement` – the earlier modules are created through the API in seconds, then only this module runs in the browser |
| test a module on an existing institution | `node run.cjs cp --name "HSM"` |
| whole flow in the browser | `node run.cjs full` |
| field validation / negative tests | `node run.cjs validation`, `node run.cjs leads:negative`, `node run.cjs onboarding:negative` |
| Word validation report (ask first, see below) | `node run.cjs report leads --name "<lead in Draft>" [--suggest]` |
| list of commands | `node run.cjs help` |

Add `--headed` to watch the browser. Approval-hierarchy options (`E2E_REJECT_EACH=all`, `STOP_AT=cp:CO`, …) are environment variables, see `b2b-lms-e2e/README.md`.
Results of every run: `b2b-lms-e2e/results/<date>/`.

## Other rules
- When the user asks what this project can do, show the **Capabilities** table from `b2b-lms-e2e/README.md`.
- Before generating a Word validation report, ask: which module, which record (`REPORT_INSTITUTION`), and whether to include suggestions.
- If a business rule is unclear, ask the user instead of guessing.
