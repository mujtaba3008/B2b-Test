---
description: Fast institution creation through the website API (predefined data) up to a module
argument-hint: "<institution name> <lead|onboarding|cp|fol>"
---

Create an institution FAST with the API replay script (no browser, predefined data). Arguments: `$ARGUMENTS`

1. From the arguments take:
   - the module to stop at: the last word if it is one of `lead`, `onboarding`, `cp`, `fol` (also accept `leads`→`lead`, `credit`/`credit proposal`→`cp`, `offer letter`→`fol`). Default `fol`.
   - the institution name: everything else. If empty, leave it out (the script makes "Fast Inst <stamp>").
   If the arguments are unclear, ask the user once.
2. Run it in the `b2b-lms-e2e` folder (bash, `cd b2b-lms-e2e` first):
   `MANNUAL_NAME="<name>" MANNUAL_UNTIL=<module> npx playwright test tests/mannual.spec.ts --reporter=line`
3. Reply briefly (in the user's language): institution name, the module it is approved up to, the time taken.
   On failure: show the failing step line from the output and stop; do not fall back to the browser script unless the user asks.

Without `/mannual`, institutions are created with the normal Playwright UI scripts (`npm run test:e2e`, `npm run leads`, …).
If the website's screens or API changed, rebuild the template: run a UI capture
(`E2E_CAPTURE=<file> E2E_STOP_AFTER=fol npm run test:e2e`) and then `node shared/fast/build-template.cjs <file>`.
