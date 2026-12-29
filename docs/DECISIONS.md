# Decisions

## 2026-12-29 — Scope and workflow

- Four phases group the requested smaller milestones; deployment remains its
  own collaborative phase. Stop after foundation checks. The user initializes
  Git and owns the first commit; later milestones end in checked commits.
- Use npm and commit its lockfile for repeatable installs. Use Node 22.12+ or
  24 LTS with a Vite-compatible dependency set (the phase 2 test dependency
  raises the minimum; see below). No lint/format framework yet:
  strict TypeScript, behavior tests, and builds are the initial gate.
- Add dependencies when first used: React/Router and build/test tools now;
  Dexie, Recharts, and the PWA plugin in their feature phases. Do not present a
  scaffold as an offline-capable tracker. No deployment workflow until phase 4.
- Target Safari 16.4+ in the production build; keep the initial setup test in
  Node with React server rendering to avoid adding a DOM simulator before
  interactive features need one. The scaffold also checks the unknown-route
  recovery link. Neither test verifies browser interactions.
- Keep the supplied screenshots as references. Follow their cards/tabs/steppers,
  while using the spec's labels and excluding screenshot-only features.

## Planned behavior where the spec leaves a choice

- Each friend uses an independent installation and database; there is no shared
  group data. Backup is the explicit transfer/recovery mechanism.
- One instance of an exercise per day, enforced by a compound unique index.
  Copying a workout appends missing exercises in source order and skips existing
  ones; never copies sets or replaces current entries.
- "Today’s sets" on a past exercise screen means that screen's selected day.
  Prefill's fallback is the latest set on that selected day, including the first
  session after its first entry. If neither source exists, fields stay empty.
- A session is a local day with at least one set. Empty DayExercise rows do not
  count as sessions, calendar dots, or record history.
- Records use date, then createdAt, then ID to define "earlier." All sets on the
  first session date are excluded. Subsequent sets can beat earlier same-day
  sets. Ties are not records. Bodyweight with no added weight means zero added
  weight; no body mass is inferred. An empty qualifying prior-set pool is
  treated as no previous reps benchmark, after the first-session exclusion.
- Epley uses `weight * (1 + reps / 30)`, except one rep returns weight. Weighted
  volume is the sum of weight × reps; bodyweight progress reports reps and added
  weight, without estimating body mass.
- Start calendar weeks on Monday. Progress ranges use local calendar subtraction
  with end-of-month clamping, anchored on the selected day; All has no lower bound.
- Archive custom exercises instead of deleting them. Hide archived exercises
  from adding to days; existing cards and history stay readable. Seeded exercise
  definitions stay fixed, but their notes remain editable.
- Prefer explicit confirmation for set/day-exercise/body-weight deletion; avoid
  complex undo state. Backup replacement always requires confirmation.
- An exported timestamp records successful share completion or download handoff;
  the browser cannot verify that the user retained the file. Store instants as
  timestamps; only calendar dates must avoid UTC conversion.
- Request persistent storage as a best effort. A denied/unsupported request must
  not block logging. Backups remain necessary; service worker caches never own
  user data, and updates must not reset IndexedDB.

Revisit a planned choice if implementation exposes a simpler correct option;
update this file and the spec if requirements change.

## Phase 2 implementation

- Dexie version 1 uses its creation-only populate event for the 60-exercise
  catalog and settings. Persistence tests reopen the same database to verify
  notes/logs survive without reseeding.
- Accept finite weights >=0 and positive integer reps (up to 10,000); cap stored
  weights at 100,000 kg to reject accidental extreme inputs. Blank added weight
  means bodyweight alone. Retain full precision in kg; display up to 2 decimals.
- Custom names must be unique ignoring case, 1–100 characters; notes are limited
  to 500 characters. Do not allow changing an exercise's type after sets exist:
  doing so would reinterpret history. Archived custom exercises can be restored.
- Test pure rules and actual Dexie transactions in Node/fake IndexedDB; use
  jsdom and Testing Library for interactive logging/navigation tests.
- Canonical home `/` follows the current local day; historical days use explicit
  date routes. Returning to today's dated route canonicalizes it to `/`, so
  midnight/focus refresh follows today while historical selections stay put.
- Calendar dots come only from actual sets, not empty exercise rows. The copy
  picker includes any earlier day with exercises, even without sets; it appends
  missing active exercises in source order and skips archived exercises.
- Recognize swipes of at least 60px that are predominantly horizontal; ignore
  gestures begun on controls or dialogs and allow vertical scrolling. Device
  gestures and native dialog focus behavior still need real-iPhone verification.
- jsdom 31 requires Node 22.22.2+, 24.15+ or 26+. Align package engines with that
  requirement; `.nvmrc` selects current Node 24 LTS. Verification in this session
  uses the installed Node 26.7.0, not an independently tested Node 24 runtime.
- Sandbox network and `.git` writes are unavailable to the agent. The user
  installed dependencies and creates milestone commits; never work around those
  restrictions or imply the agent performed the commits.
