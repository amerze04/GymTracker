# Gym Tracker specification

## Goal and references

A gym tracking web app for the owner and a few friends, inspired by Android
FitNotes. Each installation has its own local data. Primary use is iPhone,
installed on the Home Screen, feeling as native as a web app can.

Reference layouts: `screenshots/main screen.png` (exercise cards and day arrows)
and `screenshots/set screen.png` (Track/History/graph tabs, weight/reps steppers,
set rows and record marks). Follow their layout and flow where compatible;
this spec wins. Label the third tab **Progress**. Omit screenshot features that
are outside scope, such as timers.

## Technology and structure

- React, TypeScript with strict mode, Vite.
- PWA with `vite-plugin-pwa`, fully offline after first load.
- All data in IndexedDB through Dexie. No backend, accounts, analytics, or
  network calls for user data. No online sync.
- Recharts for graphs; React Router with hash routing.
- GitHub Pages deployment through a GitHub Actions workflow.
- Few dependencies; no global state library or heavy layering. Readable for one
  person.
- `src/db/`: schema, versioned migrations, seed data, backup.
- `src/logic/`: pure prefill, records, 1RM, dates, units functions.
- `src/screens/`: one folder per screen. `src/components/`: shared UI.

## Data model

Identifiers and foreign keys connect these entities:

| Entity | Fields |
| --- | --- |
| Exercise | name, category, type (`weighted` or `bodyweight`), note, isCustom, isArchived |
| DayExercise | date, exerciseId, position; may have no sets |
| Set | dayExerciseId, optional weightKg for bodyweight, reps, createdAt |
| BodyWeightEntry | date, weightKg; one entry per date |
| Settings | unit (`kg` or `lb`), default `kg` |

Store calendar dates as **local `YYYY-MM-DD` strings** and weights in **kg**.
Never convert calendar dates through UTC. Store last-export metadata as well.

## Day (home)

- Open on today. Show one card per exercise, its sets (weight and reps), or an
  empty state if nothing is logged. Tap a card to open that exercise for that day.
- Swipe right for previous day; left for next day. Never navigate past today.
  Also provide arrow buttons and a Today button.
- Calendar button opens a month view. Dots mark days with logged sets. Tap a day
  to jump to it.
- Add exercise opens a searchable picker with categories, then the exercise
  screen. The central plus on an empty day opens the same picker for the selected
  day. An exercise can exist on a day before any sets are entered.
- Copy previous workout lets the user choose an earlier day and adds its
  exercises **without sets**.
- Today must update if the app is reopened after midnight.

## Exercise: Track / History / Progress

Track:

- Weight and reps inputs with +/- buttons and Add set. Show the selected day's
  sets and last session's sets for comparison. Tap a set to edit or delete it.
- Last session means the latest **earlier date with sets** for this exercise.
  Prefill set N from set N of that session. If it has no set N, use the latest
  set entered on the selected day. Without history, leave fields empty.
- Show a short exercise note (e.g. seat height, bench angle) and allow editing.

History: all past sessions, newest first.

Progress:

- Weighted: best estimated 1RM per session using Epley; one rep equals weight.
  Toggles for top weight and total volume.
- Bodyweight: most reps, total reps, and added weight instead.
- Ranges: 1M / 3M / 6M / 1Y / All. Tap a point to view that session.

## Records

- Weighted: a set is a record when its estimated 1RM strictly beats all earlier
  sets of that exercise.
- Bodyweight: reps must strictly beat all earlier sets performed with the same
  or greater added weight.
- Nothing in the first ever session counts as a record.
- Derive record marks from data; do not store flags. Edits and deletes must
  update the result correctly.

## Exercise management

Create, edit, and archive custom exercises. Archiving never deletes history.
Removing an exercise from a day or deleting sets requires confirmation or undo.

## Body weight

A separate menu destination; never prompt for weight. Add, edit, and delete
dated entries. Show a chart over time.

## Settings and backup

- kg / lb, default kg; conversion is at the input/display boundary.
- Export **all data** to JSON. Use the iOS share sheet when available, with file
  download fallback.
- Import JSON: validate first, then confirm before replacing existing data.
- Show the date of the last export.

## Seed data

Seed once with about 60 common exercises across Chest, Back, Shoulders, Biceps,
Triceps, Legs, and Core. Include bodyweight exercises such as pull-ups and dips.
Must include **Cable Lateral Raise** and **Seated Incline Bicep Curl**.

## iPhone and offline requirements

- Web app manifest, app icon, apple-touch-icon, standalone display.
- Respect safe areas and provide in-app back buttons on all non-home screens
  and dismissible overlays; Home is the root destination.
- Inputs at least 16px; numeric keyboards; accept `,` and `.` as decimal separators.
- Large tap targets, one-handed use, system light and dark mode.
- Request persistent storage. Handle unsupported or denied requests gracefully.
- Updates must never wipe data; use Dexie versioned migrations.

## Excluded

Timers, routines, cardio tracking, profiles, accounts, online sync, analytics,
and backend services.

## Documentation and working agreement

Before code, create AGENTS.md, this complete specification, ARCHITECTURE.md,
DECISIONS.md, PROGRESS.md, and README.md. Document how to resume without chat
memory. Keep docs short, accurate, and updated with every change. Comments only
explain why.

Original milestones: setup/docs; data layer; logging; calendar/day navigation;
history/progress; body weight/backup; PWA/deployment. Group them into **fewer than
five phases**, with deployment its own phase to undertake together. Run type
check, tests, and build after each milestone/phase, update PROGRESS, and commit
once Git exists. Required Vitest tests: prefill, records, 1RM, local dates, units,
and backup export/import round trip. Choose the simplest interpretation of
ambiguities and record it in DECISIONS.

**Current authorization:** phase 1 is complete and the user initialized Git.
Phases 2 and 3 are complete; phase 3 was committed as one change (`fc7ae84`).
The user authorized phase 4 deployment to `amerze04/GymTracker` and making that
repository public if needed for GitHub Pages. The user made it public and enabled
Actions as the Pages source. Phase 4 is complete: release `a31ae54` is live at
`https://amerze04.github.io/GymTracker/`. Other repositories remain out of scope.
At final product handoff, provide a short real-iPhone test checklist and never
claim those manual checks are verified.
