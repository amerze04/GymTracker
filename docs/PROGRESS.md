# Progress

## Current checkpoint

**Phase 2 underway.** The user initialized Git (initial commit `71d0ce5`) and
authorized phase 2 on 2026-12-29. Data layer/pure rules milestone is complete;
logging screens are complete; next milestone: calendar and day navigation.
Stop after the three phase 2 milestones, checks, commits, and a short report.

Written: all six documentation files, React/strict TypeScript/Vite configuration,
HashRouter and unknown-route recovery, setup screen, safe-area/system-theme CSS,
two Vitest rendering smoke tests, npm scripts, dependency lockfile, ignores,
editor settings, Node version hint, and requested source folders. No Git
initialization or commits.

## Four-phase execution plan

| Phase | Scope and smaller milestones | Exit gate |
| --- | --- | --- |
| 1. Foundation | Initial docs, strict React/TypeScript/Vite, hash routing, mobile shell, Vitest and scripts. **Current session only.** | Typecheck, setup smoke test, production build; document results, then stop before Git initialization. |
| 2. Data and workout logging | Dexie schema/migrations/once-only ~60-exercise seed and pure rules; then Day/Exercise Track, picker/custom management/notes and confirmations; then calendar, swipes, arrows, Today/midnight and copy workout. | Typecheck/tests/build after each smaller milestone; prefill/records/1RM/dates/units tests, persistence and logging/navigation smoke checks; update docs and commit each milestone. |
| 3. Complete local app | History/Progress with Recharts and required metrics/ranges; body weight and validated transactional JSON backup/share/import/settings; then PWA/icons/offline/persistence/update UX. | Typecheck/tests/build after each smaller milestone; Dexie backup round trip and invalid-import checks; production offline/update smoke checks; update docs and commit each milestone. |
| 4. Deployment together | Confirm GitHub repo/Pages path with user; add Actions workflow, deploy and check hosted hash routes/assets/service worker scope. | Typecheck/tests/build; successful Actions deployment; hosted smoke checks and real-iPhone checklist. Update docs and commit. |

Do not build on a failing milestone. A phase ends only after its accumulated
features pass the full gate. Once Git exists, keep commits small and reviewable.

## Not implemented yet

Calendar/day navigation and workout copy, charts, backup, PWA/offline support, icons,
persistence request, deployment workflow, and hosting.

## Phase 2 milestone results

1. Data and rules: Dexie v1, creation-only 60-exercise catalog, validated
   transactional logging/custom exercise operations, local dates, units/decimal
   parsing, prefill, Epley and derived records. `npm run check` passed: strict
   typecheck, 22 tests in 3 files, production build. Includes real database
   reopen, seed-once, validation, uniqueness and archive/history tests.
   The agent's Git write was blocked by `.git` permissions; the user created
   the milestone commit from their terminal.
2. Logging complete: Day cards, Track/last-session comparison/record marks,
   decimal steppers, note editing, searchable category picker, custom exercise
   creation/edit/archive/restore, native confirmation dialogs, and storage-error
   handling implemented. `npm run check` passed: strict typecheck, 27 tests in
   4 files, production build. Interactive tests cover picker → logging → edit →
   confirmed deletion, prefill advancement and records, bodyweight, note editing,
   invalid input rejection, day-exercise removal, and custom archive/restore.

## Verification

- Static checks passed: package/TypeScript JSON parses, required docs and source
  folders exist, supplied screenshots are preserved, and no `.git` was created.
- Dependencies installed by the user after sandbox network access blocked the
  agent's npm install. `npm ls --depth=0` reported a valid dependency tree.
- `npm run check`: **passed** (strict TypeScript check, Vitest: 1 file / 2 tests
  passed, production Vite build). Checked with Node 26.7.0 and npm 11.19.0.
- Production output generated in `dist/` (ignored by Git). Commit the lockfile
  with the initial setup. Node 24 LTS is recommended in `.nvmrc`; it has not been
  independently tested in this session.

## Known limitations

No Git repository yet, intentionally. Startup tests use server rendering; no
interactive browser or iPhone checks were performed. All workout functionality
is still pending. The eventual real-iPhone checks include Home Screen installation,
offline relaunch, safe areas/dark mode, comma/dot input without zoom, gestures,
midnight return, file sharing/import, and updates retaining existing logs.
