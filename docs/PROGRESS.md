# Progress

## Current checkpoint

**Phase 4 underway.** Phase 3 is committed and pushed as `fc7ae84`. The user
authorized deployment to `amerze04/GymTracker`, connected the GitHub app and
allowed public visibility if Pages needs it. Workflow and hosted-release checker
are implemented. `npm run check` passed: **65 tests in 14 files**, strict
typecheck, production build and PWA checks. The user configured Pages in their
browser because the connected tools do not expose repository settings.
GitHub confirms the repository is now public, as authorized by the user.
Preparing the deployment commit and monitoring its real Actions/hosted result
next. No local Git permission troubleshooting.

## Four-phase execution plan

| Phase | Scope | Result / next gate |
| --- | --- | --- |
| 1. Foundation | Docs, React/strict TS/Vite, hash routing, mobile shell, tests/scripts. | Complete: typecheck, 2 tests, build. Initial commit `71d0ce5`. |
| 2. Data and logging | Dexie/seed/rules; Day/Track/picker/custom management; calendar/navigation/copy. | Complete: gates after each milestone (22 → 27 → 38 tests). Commits `5909126`, `943ba3c`, `bcd972e`. [Report](PHASE_2_REPORT.md). |
| 3. Complete local app | History/Progress; body weight/settings/backup; PWA/offline/persistence/update UX. | Complete: all milestone gates and user-run browser smoke passed. One final commit, not per-milestone commits. Details below. |
| 4. Deployment together | Confirm repo/Pages URL; add Actions, deploy, verify hosted paths/worker scope. | Local gate passed (65 tests); workflow and hosted checker ready. Publication/Actions/hosted verification in progress. |

Do not build on a failing milestone. Keep the same typecheck/test/build gate for
future work. The phase 3 one-commit instruction overrides older milestone rules.

## Phase 3 gates

1. **History/Progress:** keyboard tabs, newest-first sessions, all required metric/
   range controls, lazy Recharts, point/session summaries and text alternative.
   `npm run check` passed: **44 tests / 8 files**, typecheck and build.
2. **Body weight/settings/backup:** dated CRUD/chart, kg/lb, menu, complete JSON
   snapshot, file share/download, strict validation and confirmed atomic restore.
   Gate passed: **56 tests / 11 files**, typecheck/build. Includes actual Dexie
   round trip and rollback after simulated write failure. A share-cancel test
   found and fixed a DOMException/Error prototype mismatch.
3. **PWA:** manifest, iPhone/regular/maskable icons, all-asset precache, persistent
   storage request, explicit update confirmation and pending-write barrier.
   Gate passed: **60 tests / 13 files**, typecheck/build and PWA artifact checks.
   All **11 unique local app assets** are precached, including lazy chart and
   registration chunks. Dexie v1 was retained unchanged; no migration/reset was
   needed because all phase 3 fields/tables already existed.

## Browser verification

The sandbox cannot bind localhost (`listen EPERM`), so the user ran
`node scripts/browser-smoke.mjs` from their terminal. The first attempt exposed
a driver DOM-serialization bug; it was fixed. The rerun **passed** with no page
exceptions. Recorded checks:

- Repository subpath and worker scope; logging, body weight, units, JSON backup
  export/import and replacement confirmation.
- Offline navigation/reload, lazy chart load, new offline set and persistence
  after reload.
- Real waiting-worker update: no reload before consent, draft stays until
  confirmation, then every saved table is identical after activation/reload.
- 320px calendar without horizontal overflow. Light/dark graph and narrow
  calendar screenshots were inspected.

Results/screenshots are in ignored `.cache/browser-smoke/`; rerun with
`npm run test:browser` (installed Chrome or `CHROME_BIN`). The harness uses an
isolated temporary profile/test data and removes its profile/downloads after.
It is desktop Chrome, not real iOS.

## Environment and remaining limits

- Automated gate used Node 26.7.0/npm 11.19.0. `.nvmrc` selects Node 24 LTS
  (24.15+); that runtime was not independently tested. Engines allow 22.22.2+ / 26+.
- The user installed Recharts and vite-plugin-pwa because sandbox npm access is
  blocked. Lockfile includes them; no extra browser-test dependency was added.
- Phase 3 was committed/pushed by the user as fc7ae84. Phase 4 publishing uses
  the authorized GitHub connection, scoped only to GymTracker.
- GitHub Pages workflow is implemented; actual hosting result is pending the
  first run. Native iPhone Home Screen/standalone,
  touch/keyboard/dialog behavior, share sheet, persistence, midnight and actual
  iOS offline/update behavior remain manual checks; see the report checklist.
- Service workers are production-only. First online load must finish precaching
  (Ready for offline use) before offline testing. Persistent storage may be
  denied/unsupported; keep JSON backups. There is no server/account/sync.
