# B2B LMS – E2E test suite

One command, no setup (packages and browser install themselves on the first run). Needs Node.js 18+.

**Without an AI:** double-click `RUN-TESTS.bat` (Windows) or run `node run.cjs` with no command (any terminal / IDE "Run").
It asks: institution name → RO user → up to which module (Leads / Onboarding / CP / FOL / Disbursement) → fast (API) or browser.

Commands:

```
node run.cjs mannual <name> [lead|onboarding|cp|fol|disbursement]   # fast, through the API (~35 s, even disbursement)
node run.cjs cp                                         # test one module: earlier modules made via API in seconds
node run.cjs cp --name "HSM"                            # test a module on an existing institution
node run.cjs full                                       # whole flow in the browser
node run.cjs help                                       # all commands
```

- In Claude Code you can also type `/mannual <name> [module]`.
- Details, capabilities, approval-hierarchy options: [b2b-lms-e2e/README.md](b2b-lms-e2e/README.md).
- AI assistants: read [AGENTS.md](AGENTS.md).
