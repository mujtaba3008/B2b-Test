---
description: Fast institution creation through the website API (predefined data) up to a module
argument-hint: "<institution name> [lead|onboarding|cp|fol|disbursement]"
allowed-tools: Bash(node b2b-lms-e2e/mannual.cjs:*), Bash(node mannual.cjs:*)
---

Run this right away, without asking anything and without reading other files first (run it from the repository root):

`node b2b-lms-e2e/mannual.cjs $ARGUMENTS`

(If the current folder is already `b2b-lms-e2e`, run `node mannual.cjs $ARGUMENTS`.)

- Disbursement can stop where it waits for a role: `disbursement:avp` (up to Afnan), `:tl`, `:pmd`, `:coo`, `:vp`, `:crco`, `:ceo`, `:fin` (before phase 2). Plain `disbursement` = whole chain + phase 2.
- **Existing institution:** if the name is already on the website, the script continues THAT institution from where it stands (onboarding / CP / FOL / disbursement, also when it waits with an approver) up to the module asked, with the same hard-coded data. e.g. `/mannual Fast Inst 1796886225662 cp`.
- **Fill without approvals:** `cp:draft` (or `onboarding:draft`) fills the module with data and stops BEFORE submit, e.g. `/mannual JSM cp:draft` = CP filled, no approval hierarchy.
- **Stop inside a module at an approver:** `onboarding:<role>`, `cp:<role>`, `fol:<role>` (roles: tl, pmd, co, cm, vp, crco, sa, am). e.g. "Ayesha (CO) tak approve" → `cp:cm` (TL, PMD, CO approved; waiting for CM).
- **People's names:** `--ubo <name> --director <name> --key <name>` (onboarding UBO, director, key management), e.g. `/mannual tkl foundation --ubo ghaffar --director shoaib --key jamal khan cp:draft`.
- **Only one repayment term:** `--terms conventional` (Term Finance only) or `--terms islamic`, e.g. `/mannual ABC --terms conventional fol`. Documents of the other term are skipped in FOL.
- Arguments: institution name, then optionally the module to stop at: `lead`, `onboarding`, `cp`, `fol` or `disbursement` (default `fol`). No name → "Fast Inst <stamp>".
- The first run on a fresh clone installs the npm packages by itself (~1 min); later runs take ~35 s up to FOL.
- Reply in one or two lines, in the user's language: institution name, module it is approved up to, time taken.
- On failure: show the failing step line (`[n/N] ROLE METHOD url -> error`) and stop. Do not fall back to the browser scripts unless the user asks.
