import type { Session, WorkoutSet } from '../db/types';

export function orderedSets(sets: WorkoutSet[]): WorkoutSet[] {
  return [...sets].sort((a, b) => a.createdAt - b.createdAt || a.id - b.id);
}

export function lastSession(sessions: Session[], date: string): Session | undefined {
  return sessions.filter((s) => s.date < date && s.sets.length > 0)
    .sort((a, b) => b.date.localeCompare(a.date))[0];
}

export function prefill(sessions: Session[], date: string): WorkoutSet | undefined {
  const current = orderedSets(sessions.find((s) => s.date === date)?.sets ?? []);
  const previous = lastSession(sessions, date);
  return orderedSets(previous?.sets ?? [])[current.length] ?? current.at(-1);
}
