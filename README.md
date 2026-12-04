# B2B LMS – E2E test suite

One command, no setup (packages and browser install themselves on the first run). Needs Node.js 18+.

```
node run.cjs mannual <name> [lead|onboarding|cp|fol]   # fast institution through the API (~35 s to FOL)
node run.cjs cp                                         # test one module: earlier modules made via API in seconds
node run.cjs cp --name "HSM"                            # test a module on an existing institution
node run.cjs full                                       # whole flow in the browser
node run.cjs help                                       # all commands
```

- In Claude Code you can also type `/mannual <name> [module]`.
- Details, capabilities, approval-hierarchy options: [b2b-lms-e2e/README.md](b2b-lms-e2e/README.md).
- AI assistants: read [AGENTS.md](AGENTS.md).
