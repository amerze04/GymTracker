# Architecture

## Current foundation

Vite serves a strict TypeScript React app. `src/main.tsx` mounts React and a
HashRouter; `src/App.tsx` defines Day, Exercise Track, exercise picker, and custom
exercise management routes, plus unknown-route recovery. Day includes calendar,
copy-workout and gesture navigation. CSS provides system
colors, safe-area padding, and a mobile layout. DatabaseGate opens Dexie before
rendering routes; StorageBoundary provides a retry screen without clearing data.
There is no service worker or deployed site yet.

## Target structure

```text
src/
  db/          Dexie schema, explicit migrations, once-only seed, JSON backup
  logic/       pure dates, units, 1RM, prefill, records and session summaries
  screens/     Day, Exercise, ExercisePicker/Management, BodyWeight, Settings
  components/  shared controls, calendar, dialogs, charts, navigation
```

Screens query Dexie through useLiveQuery; `db/workouts.ts` holds validated writes
and shared day/session queries. Local React state handles forms and dialogs.
The shared useAction hook prevents duplicate submissions and displays errors.
Native dialogs provide focus trapping, Escape dismissal and modal semantics.
No separate store or repository/service hierarchy.

## Planned schema and indexes

Numeric auto-increment IDs identify exercises, day exercises, and sets. Use
`WorkoutSet` as the TypeScript name to avoid colliding with JavaScript `Set`.

| Table | Keys and useful indexes | Relationship/invariant |
| --- | --- | --- |
| exercises | `++id`, category, name | note/type/custom/archive flags |
| dayExercises | `++id`, date, exerciseId, unique `[date+exerciseId]` | exercise FK; position orders cards |
| sets | `++id`, dayExerciseId | day exercise FK; kg/reps/createdAt |
| bodyWeights | date primary key | one kg value per local date |
| settings | fixed singleton key | unit, seed version, last-export metadata |

Dexie version 1 implements these indexes in `src/db/database.ts`. Its populate
transaction seeds 60 exercises and singleton settings only on database creation.
IndexedDB does not enforce foreign keys; `workouts.ts` validates relationships
and owns transactional writes. Removing a day exercise deletes its sets
atomically after confirmation. Archiving only changes the exercise flag.

## Data flow and rules

1. A route selects a local date and optionally an exercise.
2. A live Dexie query supplies exercises/sets. Pure functions derive prefill,
   records, and chart series from those rows.
3. Controlled inputs retain decimal text; parse comma or dot on validation and
   convert display units to kg once at the persistence boundary.
4. Transactional writes update Dexie; dependent views refresh. Records remain
   derived, so editing/deleting history cannot leave stale flags.

Track derives the next draft from the last earlier nonempty session and refreshes
it after writes; background query updates do not overwrite a draft the user has
started editing. Notes and set edits use dialogs. Custom exercise management
uses separate hash routes; archiving preserves all DayExercise/Set rows.

Calendar strings use local Date components and local calendar arithmetic.
`useToday` recomputes today on focus/visibility and at local midnight, preserving
an explicit historical selection. Home `/` follows today; `/day/YYYY-MM-DD`
selects history, and the current day's dated route canonicalizes to home.
`createdAt` is a timestamp, not a calendar date;
order sets by createdAt and then ID. Render weights in the selected unit.

The calendar renders six Monday-first weeks using local calendar arithmetic;
only dates with sets get dots. Copy runs in one transaction and appends missing
active exercises in source position order, without touching any sets. Horizontal
touch gestures on Day use a pure direction/threshold function and never advance
past today; controls/dialogs are excluded from gesture handling.

## Migrations and backups (planned)

Keep released Dexie versions; append versions and `upgrade` transforms for
changes. Populate the initial catalog and singleton settings atomically once.
Never reseed on render or reset a database during a service worker update.

Backups use a versioned JSON envelope containing every table and export metadata.
Validate types, finite numbers, ranges, local date validity, unique keys, and
foreign keys before asking to replace anything. Replace all tables in a single
transaction, preserving IDs and archived history. Unsupported backup versions
are rejected without altering the current database. Test real Dexie operations
against fake IndexedDB, including rollback on failure.

## PWA and hosting (later phases)

Phase 3 adds manifest/icons, local app-shell precaching through vite-plugin-pwa,
persistent storage request, and an explicit update prompt to protect unsaved
inputs. All fonts/assets stay local. Phase 4 adds the GitHub Pages Actions
workflow and verifies repository subpath/scope behavior with the user. Relative
Vite asset paths and hash routes keep the foundation independent of repo name.
