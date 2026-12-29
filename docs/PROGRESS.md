# Progress

## Current checkpoint

**Phase 2 implemented and checked on 2026-12-29. Stop here.** The user authorized
phase 2 after initializing Git. All three smaller milestones passed their gates.
The user creates milestone commits because agent writes inside `.git` are blocked.
See [phase 2 report](PHASE_2_REPORT.md) for the short handoff. Phase 3 awaits the
user's instruction; deployment remains a separate collaborative phase.

## Four-phase execution plan

| Phase | Scope | Status and exit gate |
| --- | --- | --- |
| 1. Foundation | Docs, strict React/TypeScript/Vite, hash routing, mobile shell, Vitest/scripts. | Complete. Typecheck, 2 smoke tests, production build passed. User initialized Git (`71d0ce5`). |
| 2. Data and workout logging | Dexie/seed/pure rules; Day/Track/picker/custom management; calendar/swipes/arrows/Today/midnight/copy. | Complete in code and checks. Gates passed after each milestone; results below. Final checkpoint subject: `Add calendar and day navigation`. |
| 3. Complete local app | History/Progress/Recharts; body weight/settings/validated transactional backup/share/import; PWA/icons/offline/persistence/update UX. | Not started. Run typecheck/tests/build after each smaller milestone; include backup round trip/invalid-import and production offline/update checks, docs and commits. |
| 4. Deployment together | Confirm repo/Pages path; Actions workflow, hosted routes/assets/service worker scope. | Not started. Full checks, successful deployment, hosted smoke checks and manual iPhone checklist, docs and commit. |

Do not build on a failing milestone. Every phase ends with typecheck, tests and
production build, and every smaller milestone uses the same gate.

## Phase 2 results

1. **Data and rules — `5909126`:** Dexie v1, creation-only 60-exercise catalog,
   validated transactional writes, local dates, units/decimal parsing, prefill,
   Epley and derived records. `npm run check` passed: 22 tests in 3 files plus
   strict typecheck/build. Reopen/seed-once, uniqueness, archive/history and
   relationship validation are tested.
2. **Logging — `943ba3c`:** Day cards, Track/last session/records, decimal steppers,
   notes, search/categories, custom create/edit/archive/restore, native dialogs
   and storage-error handling. Gate passed: 27 tests in 4 files plus
   typecheck/build. Interactive tests cover logging/edit/confirmed deletion,
   prefill advancement, bodyweight, invalid input, notes and custom management.
3. **Navigation — final checkpoint:** arrows/swipes/Today, local midnight/focus/
   visibility refresh, Monday-first calendar/set-only dots and transactional
   copy-without-sets. Gate passed: **38 tests in 6 files**, typecheck and build.
   Tests cover future limits, date selection, copies preserving existing sets,
   and midnight refresh preserving explicit historical selections.

## Verification and limits

- Checks ran on Node 26.7.0/npm 11.19.0. `.nvmrc` selects Node 24 LTS (24.15+);
  that runtime was not independently tested. Engines also allow 22.22.2+ / 26+.
- The user installed Dexie/hooks and fake IndexedDB/jsdom/Testing Library because
  sandbox npm access failed. Dependency versions are locked.
- Tests use fake IndexedDB and jsdom; native dialog show/close are simulated.
  No interactive real-browser or real-iPhone verification was performed.
- Git writes need the user's terminal. Verify the final navigation checkpoint
  with `git log`; no push/deployment was attempted.
- No full History/Progress tabs/charts, body-weight UI, unit switch UI, backup,
  persistent storage request, service worker/icons, or hosting yet. Default unit
  is kg; kg/lb logic and schema are ready for phase 3 settings.
- Keep test logs until backups exist. App assets are not precached yet, so
  offline relaunch is not guaranteed. Data remains in IndexedDB on this origin.
- Real iPhone still needs safe-area/dark-mode, decimal keyboard/no-zoom, dialog
  focus, swipe/scroll, relaunch persistence and midnight checks. Installation,
  offline/update and sharing checks follow phase 3; none is claimed verified.
