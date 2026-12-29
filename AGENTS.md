# Working in Gym Tracker

Read `docs/PROGRESS.md` first, then `docs/SPEC.md`, `docs/ARCHITECTURE.md`, and
`docs/DECISIONS.md`. Use `README.md` for commands. Inspect the screenshots before
changing the Day or Exercise layouts. The spec wins over screenshot details.

## Current boundary

**Phase 2 is implemented and checked.** Stop here with the phase 2 report.
Phase 3 and deployment are not yet authorized. Git writes are blocked by the
workspace's `.git` permissions; the user creates milestone commits in their
terminal. See PROGRESS for checkpoint subjects and verification results.

## Change discipline

- Update the relevant docs **with every change**. Keep PROGRESS accurate about
  what works, what remains, and what was actually verified. Keep SPEC current
  when requirements change; record non-obvious choices in DECISIONS.
- Keep React/strict TypeScript readable for one maintainer. No global state
  library, backend, accounts, telemetry, or network calls carrying user data.
- Use the requested folders; keep business rules pure in `src/logic/` and storage
  in `src/db/`. Prefer native browser APIs to new dependencies.
- Store weights in kg and calendar dates as local `YYYY-MM-DD`. Never derive a
  calendar date through UTC, including `toISOString().slice(0, 10)`.
- Evolve IndexedDB with Dexie versioned migrations. Never reset or delete a
  database to update the app. Seed once; keep archived exercise history.
- Confirm or offer undo for destructive actions. Validate backups completely
  before confirming and replacing data in one transaction.
- Treat iPhone Home Screen usage as primary: safe areas, in-app back navigation,
  >=16px inputs, decimal keyboards, >=44px tap targets, system light/dark mode.
- Comments explain why, not what. Do not add layers or unrelated tooling.

## Milestones and verification

The four phases in PROGRESS group the original smaller milestones. For each
milestone, run `npm run typecheck`, `npm test`, and `npm run build`; fix failures
before continuing, update PROGRESS, then commit once the user has initialized
Git. Phase 1 deliberately leaves its commit to the user. Run `npm run check` for
the full gate. Do not call a check passed unless it ran successfully.

Required Vitest coverage as features arrive: prefill, records, Epley 1RM, local
dates (including DST/midnight), units/decimal parsing, and a real Dexie backup
export/import round trip. Test behavior and edge cases rather than internals.
Deployment is a separate phase undertaken with the user. Real iPhone checks are
manual; never claim they were verified by desktop builds or unit tests.
