# Gym Tracker

A private, offline-first workout notebook for iPhone Home Screen use, inspired
by FitNotes. Local workout logging is now implemented: exercise cards, Track,
last-session prefill, record marks, notes, searchable picker, and custom exercise
management. Charts, backups, and PWA installation arrive in phase 3.

## Start and resume

Use Node 22.12+ or Node 24 LTS and npm. From this directory:

```sh
npm ci
npm run dev
```

Dependencies and `package-lock.json` are in place. Use `npm ci` for fresh
checkouts; use `npm install` when deliberately changing dependencies. See
PROGRESS for actual verification results.

Open the local URL printed by Vite. To resume work, read
[AGENTS.md](AGENTS.md), [progress and phase plan](docs/PROGRESS.md), then
[specification](docs/SPEC.md), [architecture](docs/ARCHITECTURE.md), and
[decisions](docs/DECISIONS.md). Layout references are in `screenshots/`.

Git is initialized. Phase 2 is underway; PROGRESS records its smaller milestones
and actual check results. The agent cannot write inside `.git` in this workspace,
so milestone commits currently require the user's terminal.

## Check, test, and build

```sh
npm run typecheck
npm test
npm run build
npm run preview
```

`npm run check` runs typecheck, tests, and build in sequence, stopping on failure.
`npm run test:watch` runs Vitest interactively. The production output is `dist/`.
Tests cover pure workout rules, real Dexie transactions with fake IndexedDB,
and interactive logging/management in jsdom. Native dialog behavior is simulated
in jsdom; its focus/keyboard behavior still needs a real browser/iPhone check.

## Deployment (phase 4, with the user)

No site or deployment workflow exists yet. The target is GitHub Pages through
GitHub Actions: install from the lockfile, run the full check, upload `dist/`,
and deploy to Pages. We will configure the repository, Pages source, URL/scope,
and workflow together. Hash routing avoids server-side route configuration.

## Install on iPhone (after PWA and deployment)

Open the eventual HTTPS Pages URL in Safari, use Share → Add to Home Screen,
then launch its icon. Load once online and allow the offline assets to finish
caching before testing airplane mode. The current scaffold is **not** an
installable offline PWA. Local plain HTTP on another device is not a valid
service-worker/offline installation test.

## Back up data (after phase 3)

The planned Settings → Export creates a complete JSON backup using the share
sheet when supported or a download otherwise. Save it in Files or another safe
location. Settings → Import validates a backup and asks before replacing all
current data. Last-export date appears in Settings. None of this is implemented
yet; do not enter real training data until persistence and backup are ready.

Each installation stores its own data; there is no account or sync. Clearing
website data or losing the device can lose logs. Persistent storage is a best
effort, not a backup.

## Tooling references

[Vite](https://vite.dev/guide/), [Vitest](https://vitest.dev/guide/), and
[Vite PWA](https://vite-pwa-org.netlify.app/guide/) are the upstream setup guides.
