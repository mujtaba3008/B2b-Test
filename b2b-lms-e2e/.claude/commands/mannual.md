---
description: Fast institution creation through the website API (predefined data) up to a module, or continue an existing one
argument-hint: "<institution name> [--terms conventional|islamic] [--ubo X --director Y --key Z] [lead|onboarding|cp|fol|disbursement][:role|:draft]"
allowed-tools: Bash(node b2b-lms-e2e/mannual.cjs:*), Bash(node mannual.cjs:*)
---

Run this right away, without asking anything and without reading other files first (run it from the repository root):

`node b2b-lms-e2e/mannual.cjs $ARGUMENTS`

(If the current folder is already `b2b-lms-e2e`, run `node mannual.cjs $ARGUMENTS`.)

## How to turn the user's words into arguments
| User says | Arguments |
|---|---|
| new institution "X" up to FOL | `X` (default module is `fol`) |
| up to a module | `X lead` / `X onboarding` / `X cp` / `X fol` / `X disbursement` |
| "… tak le ja aur <approver> par rok" (waiting for that approver) | `X onboarding:cm`, `X cp:cm`, `X cp:vp`, `X fol:am`, `X disbursement:avp` … |
| "<approver> tak approve" (that approver approves, next one waits) | stop at the NEXT role, e.g. "Ayesha (CO) tak approve" in CP → `X cp:cm` |
| CP / onboarding filled but no approvals | `X cp:draft` / `X onboarding:draft` |
| disbursement phase 1 only (CEO approved, before Sulman) | `X disbursement:fin` |
| whole disbursement incl. phase 2 (Sulman: facility Active, client GL code, facility disbursement) | `X disbursement` |
| only Term Finance / only Islamic term in the CP | `--terms conventional` / `--terms islamic` |
| names of UBO / director / key management | `--ubo Ghaffar --director Shoaib --key Jamal Khan` |
| "8 UBOs", "4 committees (1 ChairPerson + 1 Member each)" | `--ubos 8 --committees 4` (2 directors per committee) |
| a different RO user | set `E2E_USER_RO=maliha` before the command |
| no name given | leave it out ("Fast Inst <stamp>") |

Roles: `tl` (ali.said), `pmd`/`dh` (bilal.razzaq), `co` (Ayesha), `cm` (Shariq), `vp`/`vcm` (ailya.zaidi), `crco` (m.rashid), `ceo` (yasir), `coo` (Saqib.Siddiqui), `avp`/`cad` (afnan.iqbal), `am` (nabeera), `sa` (talha.bilal), `fin`/`phase2` (sulman.tariq).
Chains: onboarding TL → PMD → CO → CM; CP TL → PMD → CO → CM → VP_VCM → CRCO; disbursement TL → PMD → COO → AVP → VP_VCM → CRCO → CEO → phase 2 (FIN).

## Existing institutions
If the name already exists on the website, the script continues THAT institution from where it stands
(onboarding / CP / FOL / disbursement; also when it waits with an approver, or an FOL that is half done) up to the module asked.
A rejected onboarding / CP stops with "REJECTED … use a new name". A lead that is not approved yet cannot be continued.

## Website changes the script handles by itself (Dec-2026)
- Onboarding document types removed from setup (56–59) → skipped.
- Onboarding needs a ChairPerson → director = ChairPerson (5555), UBO / key management = Member (5556).
- CP repayment start = disbursement month + grace (6 months) → dates calculated.
- FOL: documents not applicable to the CP's terms (Conventional docs on an Islamic-only CP, or the reverse) → skipped with their SA / RO reviews.
- FOL: new CP document types (60 "CTC of AOA", 61–63 "doc 1/2/3") → uploaded automatically before the legal opinion.
- Dates of the recording day → today's date; server 502/503/504 or a dropped login → retried.

## Reply
- One or two lines, in the user's language: institution name, module it reached (approved / waiting for whom / filled not submitted), time taken.
- On failure: show the failing step line (`[n/N] ROLE METHOD url -> error`) in plain words and stop. Do not fall back to the browser scripts unless the user asks.
- The first run on a fresh clone installs the npm packages by itself (~1 min); later runs take ~35 s up to FOL, ~50 s up to disbursement with phase 2.
