# Gym Tracker

A private workout notebook for iPhone Home Screen use, inspired by FitNotes.
Workouts, exercise notes, history/progress, body weight and settings stay in
IndexedDB. JSON backup and an offline PWA are implemented. No accounts, backend,
analytics or online sync. Deployment uses GitHub Pages and GitHub Actions.

**[Open Gym Tracker](https://amerze04.github.io/GymTracker/)** ·
[Deployment checks](https://github.com/amerze04/GymTracker/actions/workflows/pages.yml)

## Run and resume

Use current Node 24 LTS (24.15+) and npm; `nvm use` reads `.nvmrc`.
Node 22.22.2+ or 26+ also satisfies the test dependencies.

```sh
npm ci
npm run dev
```

Open Vite's printed URL. To resume work, read [AGENTS.md](AGENTS.md),
[PROGRESS](docs/PROGRESS.md), [SPEC](docs/SPEC.md),
[ARCHITECTURE](docs/ARCHITECTURE.md), then [DECISIONS](docs/DECISIONS.md).
Layout references are in `screenshots/`. Phase 3 is committed as `fc7ae84`;
phase 4 adds the release workflow and hosted verification.

## Use the app

- Add exercises from search/categories. Track weight/reps with +/- controls;
  tap a set to edit/delete. The last session stays visible and prefills set N.
- Edit short notes, and manage custom exercises through the Home menu.
  Archiving preserves workouts and can be reversed.
- Navigate by day arrows, horizontal swipes, Today or the calendar. Dots mean
  logged sets. Copy previous workout adds missing active exercises without sets.
- Exercise tabs show Track, newest-first History and Progress. Choose a metric
  and range; tap a point or use Session values to open that session.
- Home menu → Body weight adds/edits/deletes dated entries and charts them.
  Home menu → Settings & backup switches kg/lb and handles backups.

## Check and build

```sh
npm run check
npm run preview
```

The gate runs strict typecheck, Vitest and a production build. Individual
commands: `npm run typecheck`, `npm test`, `npm run build`.
`npm run test:watch` is interactive. Build also checks the generated manifest,
icon dimensions and complete offline precache coverage. Output is `dist/`.
`npm run icons` regenerates committed PNGs from the geometric icon source.

For browser checks, run `npm run test:browser` from a normal terminal. It needs
installed Chrome (or `CHROME_BIN`), uses a temporary profile with test data and
serves the build under `/gym-smoke/`. It checks logging/backup, offline reload,
lazy charts, offline writes, update confirmation/data retention and a 320px
calendar. Results/screenshots go to ignored `.cache/browser-smoke/`. The agent
sandbox blocks localhost binding; see PROGRESS for the actual result. This is
desktop Chrome testing, not real iPhone verification.

## Install on iPhone

Open [Gym Tracker](https://amerze04.github.io/GymTracker/) in Safari → Share → Add to Home Screen, then
launch its icon. On the first online load, wait for **Ready for offline use**
before testing airplane mode. Subsequent views and charts are precached.
Service workers are disabled in `npm run dev`; use the production preview for
local testing. Plain HTTP on an iPhone's LAN address is not a valid offline/PWA
installation test; deployment supplies HTTPS.

When an update is ready, finish saving inputs, choose Review update and confirm
Reload app. Updates preserve saved IndexedDB data; unsaved input is discarded
only after the explicit reload confirmation. Persistent storage is requested
as a best effort and may be unsupported or denied.

## Back up and restore

Settings & backup → Export all data prepares a complete JSON snapshot. Then
Share backup → Save to Files, or Download backup. Keep a copy somewhere safe.
Preparing/cancelling does not update Last export; successful share/download
handoff does. The browser cannot confirm that you kept the file.

Import backup reads and validates the file first, then shows its counts and
asks before replacing **all** current data. Cancel leaves data untouched.
Replacement is atomic: a failed write rolls back. Backup schema v1 includes all
five tables, IDs, archived exercises, notes, dates, units and export metadata.
Unsupported/malformed files are rejected. The limit is 50 MiB.

Each installation/origin has its own data. Clearing website data or losing the
device can lose logs. Export regularly; persistent storage and offline caching
are not backups. Native iOS sharing and Home Screen behavior still need testing.

## Deployment

[The Pages workflow](.github/workflows/pages.yml) runs on pushes to main, PRs and
manual Actions runs. It uses Node from `.nvmrc`, `npm ci`, the full check and the
Chrome offline/update smoke before uploading `dist/`. Only main deploys; PRs
never publish. A final job verifies the exact hosted commit, HTTPS, manifest
scope, every precached asset and Workbox runtime. Actions are pinned to release
SHAs and only the deploy job has Pages/OIDC write permission.

One-time repository setup: Settings → Pages → Source → GitHub Actions. If the
account plan does not support Pages for a private repo, use public visibility
(authorized for this project). After setup, push to main or use Actions →
Check and deploy to GitHub Pages → Run workflow on main. See
[Actions](https://github.com/amerze04/GymTracker/actions/workflows/pages.yml)
and [PROGRESS](docs/PROGRESS.md) for actual release status.

Live URL: https://amerze04.github.io/GymTracker/. Relative asset/manifest
paths and hash routing support this subpath. To check a published release:

```sh
npm run verify:deployment -- https://amerze04.github.io/GymTracker/ COMMIT_SHA
```

The commit marker is invisible metadata, not analytics. Only app assets are
deployed; workouts and backups are never uploaded. Real iPhone verification
remains separate from CI and desktop Chrome tests.

Code release `a31ae54` passed all three workflow jobs, including hosted checks
of 14 URLs and every precache asset. See [the phase 4 report](docs/PHASE_4_REPORT.md).
Documentation-only verification commits may use `[skip ci]`; the hosted build
marker identifies the deployed code commit, not a later documentation commit.
