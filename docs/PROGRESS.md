# Progress

## Current checkpoint

**All four phases complete.** Live app:
https://amerze04.github.io/GymTracker/.

Initial code release **a31ae54ba95889ecd030ba9466bbe043256433c5** passed every job in
[Actions run 52509886162](https://github.com/amerze04/GymTracker/actions/runs/52509886162):
build (including real offline/update Chrome smoke), deploy, and hosted verify.
Hosted verification confirmed the exact commit, **11 precache assets and 14
HTTPS URLs**. The user made the repo public and chose Actions as Pages source.
See [the phase 4 report](PHASE_4_REPORT.md). Real iPhone checks remain manual.

## Post-launch updates

The user tested the app on iPhone and reported that it generally works, but the
central plus on an empty day did nothing. It was a decorative span. Replaced it
with a labelled native button opening the selected day's exercise picker.
Regression tests cover selecting an exercise via the plus for today and a past
day; the Chrome smoke also starts through it. The local full gate passed:
**67 tests in 14 files**, strict typecheck, build and PWA checks. The existing
[release workflow](https://github.com/amerze04/GymTracker/actions/workflows/pages.yml)
gates publication with the browser regression and hosted checks. Fix release
**ea3f63e** passed build/browser/deploy/hosted verification in
[run 52513146888](https://github.com/amerze04/GymTracker/actions/runs/52513146888).
Hosted checks confirmed its SHA and all 14 expected URLs. The user's iPhone
regression retest is still pending. General device feedback does not
certify every item in the detailed iPhone checklist.

## Phase results

| Phase | Scope | Verified result |
| --- | --- | --- |
| 1. Foundation | Docs, strict React/TypeScript/Vite, routing, shell and scripts. | 2 tests/typecheck/build passed. Commit 71d0ce5. |
| 2. Data and logging | Dexie/seed/rules, Day/Track/custom management, calendar/navigation/copy. | Milestone gates: 22 → 27 → 38 tests. Commits 5909126, 943ba3c, bcd972e. [Report](PHASE_2_REPORT.md). |
| 3. Complete local app | History/Progress, body weight/settings/backup, PWA/offline/update support. | Milestone gates: 44 → 56 → 60 tests; desktop Chrome smoke passed. Single commit fc7ae84. [Report](PHASE_3_REPORT.md). |
| 4. Deployment | Pinned Actions, browser gate, Pages, exact hosted-release verification. | Local 65 tests/14 files + typecheck/build/PWA checks passed; all three actual CI jobs passed on a31ae54. [Report](PHASE_4_REPORT.md). |

Use the full typecheck/test/build gate for future changes. Phase 3's single-
commit override was fulfilled; phase 4 is a separate deployment commit plus a
verification-documentation commit.

## Verification coverage

- Pure prefill/records/Epley/local dates/DST/midnight/units/decimal parsing and
  progress summaries/ranges.
- Actual Dexie seed-once/reopen, constraints, archive/history, workout copies,
  body-weight conflicts, JSON round trip and atomic rollback on write failure.
- UI flows for logging/edit/delete confirmations, notes, custom exercises,
  navigation/calendar, tabs, body weight, units, import/export and update consent.
- Best-effort storage, share/download/cancellation, complete PWA artifact cache.
- Isolated desktop Chrome: subpath/worker scope, logging/weight/units/backup,
  offline relaunch/lazy charts/new writes/reload, waiting-worker update retaining
  every saved table and respecting unsaved input until consent, 320px calendar.
- Hosted release: HTTPS/exact commit, manifest scope, all precache URLs and
  Workbox runtime; tests reject stale builds, external/wrong-scope/missing assets.

Local tests used Node 26.7.0/npm 11.19.0. GitHub's actual build and Chrome smoke
also passed on Node 24 from .nvmrc. Browser screenshot results in ignored
.cache/browser-smoke are desktop checks, not iOS verification.

## Source control and deployment

Publishing used the connected GitHub API because local .git writes are protected.
Only GymTracker was modified. Phase 3 was already pushed by the user as fc7ae84.
Initial code deployment was a31ae54; documentation-only [skip ci] commits record
verified outcomes without redeploying. Post-launch releases are listed above.
The live build marker identifies the code release. Local working files mirror
publication; local Git metadata may
need a fetch/mixed-reset to origin/main to align with the API-created commits.
A mixed reset preserves working files. Do not resume permission troubleshooting.

Future main pushes run npm ci → full gate → Chrome smoke → Pages deploy → hosted
verify. PRs check but never deploy. Only the deploy job has Pages/OIDC write.
Actions are pinned to official release SHAs, and only dist is uploaded.

## Remaining manual checks / limits

No known automated-check failures. Real iPhone Home Screen/standalone, safe
areas/theme, touch/decimal keyboards/dialog focus, Files sharing/restore,
midnight return and actual iOS offline/update retention are **not verified**;
use the checklist in the phase 3 report. Desktop Chrome/CI is not a substitute.

Service workers are production-only. Wait for Ready for offline use on first
online load. Persistent storage can be unsupported or denied; export backups.
No account, backend, analytics or sync. Clearing browser/app data can remove logs.
