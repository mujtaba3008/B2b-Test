# Disbursement module

Needs an institution whose FOL is approved. Without `E2E_INSTITUTION`, a module after Leads uses the institution from the last run.

## Files
- `DisbursementPage.ts` — screen actions: New Request, correct & resubmit
- `disbursement.flow.ts` — the module flow: RO request → TL → PMD → COO → AVP → VP_VCM → CRCO → CEO
- `disbursement.spec.ts` — runs only this module

Shared code (login, waits, approval chain, selectors) is in `../../shared/`.

## Run only this module
```powershell
npm run disbursement                  # headless (fastest)
npm run disbursement -- --headed      # watch the browser
```

| Stop option | What happens |
|---|---|
| `$env:STOP_AT="disbursement:submit"` | maker submits, nobody approves |
| `$env:STOP_AT="disbursement:PMD"` | approvals up to and including that role, then stop (roles: TL, PMD, COO, AVP, VP_VCM, CRCO, CEO) |

All other run options in the main README (`E2E_REJECT_BY`, `E2E_SEND_BACK_BY`, `E2E_RESUME_FROM`, …) also work here.

## Test case coverage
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
