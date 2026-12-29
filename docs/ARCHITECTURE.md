# Architecture

## App and structure

Strict TypeScript React/Vite app with HashRouter. App routes: Day, Exercise
(Track/History/Progress), picker, custom management, BodyWeight and Settings.
DatabaseGate opens Dexie before views render; StorageBoundary offers retry
without clearing data. No backend or global state library.

```text
src/
  db/          types/schema/seed, validated writes, backup snapshot/validation
  logic/       local dates, units, prefill, records, 1RM, progress, storage request
  screens/     one folder per screen; interactive integration tests alongside
  components/  forms, dialogs, calendar, menu, lazy Recharts, PWA status
scripts/       icon generation, production PWA checks, isolated Chrome smoke
public/icons/  vector source and committed PNGs
```

Screens use Dexie useLiveQuery; shared writes/queries live in db modules.
Local state owns drafts, tabs and dialogs. useAction serializes submissions and
shows failures. Native dialogs supply focus trapping and modal semantics.
All fonts/assets are local. Calendar dates never pass through UTC.

## Database (released Dexie v1)

| Table | Keys/indexes | Invariants |
| --- | --- | --- |
| exercises | `++id`, name, category | name/category/type/note/custom/archive |
| dayExercises | `++id`, date, exerciseId, unique `[date+exerciseId]` | position orders cards; exercise FK |
| sets | `++id`, dayExerciseId | kg/reps/createdAt; day-exercise FK |
| bodyWeights | date primary key | one positive kg value per local date |
| settings | fixed `preferences` key | unit, seedVersion, optional lastExportAt |

WorkoutSet avoids colliding with JavaScript Set. Creation-only populate seeds
60 exercises and settings atomically. Phase 3 adds no schema fields, so v1 stays
unchanged. Future changes append Dexie versions/upgrade transforms; never reset
or reseed on render/update. IndexedDB has no FK constraints: writes and backup
validation enforce them. Day-exercise deletion cascades sets in one transaction;
archive changes a flag only. Body-weight date moves are atomic and reject conflicts.

## Derived views and input

Convert kg only at display/input boundaries; retain controlled decimal text
and accept comma/dot. Unchanged body-weight edits retain exact stored precision.
Settings unit changes do not rewrite stored weights. Order sets by createdAt,
then ID. Records and chart summaries are derived, never stored.

Prefill uses set N of the latest earlier nonempty day; otherwise the latest
selected-day set. Refresh after writes without overwriting an edited draft.
History is newest first through today. Progress filters nonempty sessions through
the selected day with locally clamped calendar ranges. Weighted/bodyweight
metrics are separate. Lazy TrendChart uses Recharts; point and text-list actions
open identical session summaries with a link to Track.

Home `/` follows useToday's local-midnight/focus/visibility clock. Explicit
historical routes stay selected; today's dated route canonicalizes to Home.
Calendar uses six Monday-first weeks; only sets produce dots. Copy appends
missing active exercises in source order without sets. Horizontal gestures
exclude controls/dialogs, preserve vertical scroll/pinch zoom and stop at today.

## Backup

Backup schema v1 is independent of Dexie's schema version. Export reads all
five tables in one readonly transaction; serialization validates the snapshot.
The file copy records its creation as last export; the live database is updated
only after successful share/download handoff. A prepared-file dialog makes the
share action synchronous with an iOS user tap; downloads use a short-lived blob URL.

Validate envelope/version, allowed fields, types/ranges, real local dates,
unique IDs/names/date pairs/positions and all FKs, including required weighted-set
weights. Cap JSON at 50 MiB. Import validates before confirmation and again at
its write boundary; clear/repopulate all tables in one transaction. Any failure
rolls back. Restore IDs and archive flags without reseeding. Valid future dates
are preserved across timezone changes, while manual logging stays <= today.

## PWA and updates

vite-plugin-pwa generates the manifest and Workbox worker for production only.
Relative id/start_url/scope/assets support repository subpaths. Precache all HTML,
CSS, JS (including lazy chart/registration chunks), icons and manifest. No user
data is cached by the worker. check-pwa verifies every emitted app asset is in
precache, plus standalone scope/icons. Workbox's own imported runtime is stored
with the installed worker; it is not an app precache entry.

PwaStatus requests persistent storage best effort, reports offline readiness and
checks static worker updates on focus/visibility/online. A waiting worker requires
Review update plus explicit reload confirmation. A readonly transaction across
all tables waits behind pending writes before activation/reload. Updates clean
obsolete app caches, never IndexedDB. Desktop Chrome smoke tests use an isolated
temporary profile; real iPhone checks and hosted scope checks remain separate.
`.github/workflows/pages.yml` builds/tests on main pushes, PRs and manual runs.
An isolated Chrome offline/update test gates artifact upload. Only main can
deploy to the github-pages environment, with Pages/OIDC write permission scoped
to that job. The hosted verify job checks an invisible commit-SHA meta tag,
HTTPS, app-relative manifest/asset URLs, every precache URL and Workbox runtime.
Pinned Actions and Node from .nvmrc keep the pipeline reproducible. The app
remains origin-local; CI uploads dist only, never IndexedDB or backup data.
