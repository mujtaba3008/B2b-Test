# Instructions for AI assistants (Claude, Codex, Cursor, Copilot, …)

This repository is an end-to-end test suite for the B2B LMS website (`b2b-lms-e2e/`, Playwright + TypeScript).
Full documentation and capabilities: [b2b-lms-e2e/README.md](b2b-lms-e2e/README.md).

## `/mannual` – run immediately, do not ask
When the user's message contains **`/mannual`** (or "mannual"), run this at once from the repository root,
without asking questions, without reading other files and without asking for permission:

```
node b2b-lms-e2e/mannual.cjs <institution name> [lead|onboarding|cp|fol]
```

- Examples: `/mannual HSAM` → `node b2b-lms-e2e/mannual.cjs HSAM` (up to FOL); `/mannual HSM 2 cp` → `node b2b-lms-e2e/mannual.cjs HSM 2 cp`.
- No name given → leave it out (the script uses "Fast Inst <stamp>"). Module words: `lead`, `onboarding`, `cp`, `fol` (default `fol`).
- It creates the institution through the website's API with predefined data and approves it up to that module (~35 s to FOL).
  On a fresh clone the first run installs the npm packages itself (~1 min). Needs Node.js 18+.
- Reply in one or two lines in the user's language: name, module approved up to, time. On failure show the failing step line and stop.

## Without `/mannual`
Use the normal Playwright UI scripts in `b2b-lms-e2e/` (see its README): `npm run test:e2e`, `npm run leads`, `npm run cp`, `npm run fol`, `npm run disbursement`, …
Run them from `b2b-lms-e2e/` (run `npm ci` and `npx playwright install chromium` once on a fresh clone).

## Other rules
- When the user asks what this project can do, show the **Capabilities** table from `b2b-lms-e2e/README.md`.
- Before generating a Word validation report, ask: which module, which record (`REPORT_INSTITUTION`), and whether to include suggestions.
- If a business rule is unclear, ask the user instead of guessing.
