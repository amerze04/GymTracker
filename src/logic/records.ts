import type { ExerciseType, Session } from '../db/types';
import { estimatedOneRepMax } from './oneRepMax';
import { orderedSets } from './prefill';

export function recordSetIds(type: ExerciseType, sessions: Session[]): Set<number> {
  const records = new Set<number>();
  const ordered = [...sessions].filter((s) => s.sets.length).sort((a, b) => a.date.localeCompare(b.date));
  const firstDate = ordered[0]?.date;
  const earlier: { weight: number; reps: number }[] = [];
  let best = -Infinity;
  for (const session of ordered) {
    for (const set of orderedSets(session.sets)) {
      const weight = set.weightKg ?? 0;
      const score = type === 'weighted' ? estimatedOneRepMax(weight, set.reps) : set.reps;
      const benchmark = type === 'weighted' ? best
        : earlier.reduce((max, s) => s.weight >= weight ? Math.max(max, s.reps) : max, 0);
      if (session.date !== firstDate && score > benchmark) records.add(set.id);
      best = Math.max(best, score);
      earlier.push({ weight, reps: set.reps });
    }
  }
  return records;
}
