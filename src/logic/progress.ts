import type { ExerciseType, Session, Unit } from '../db/types';
import { addMonths } from './dates';
import { estimatedOneRepMax } from './oneRepMax';
import { fromKg } from './units';

export const RANGES = ['1M', '3M', '6M', '1Y', 'All'] as const;
export type ProgressRange = typeof RANGES[number];
export type Metric = 'oneRepMax' | 'topWeight' | 'volume' | 'mostReps' | 'totalReps' | 'addedWeight';
export const METRICS: Record<ExerciseType, { key: Metric; label: string }[]> = {
  weighted: [{ key: 'oneRepMax', label: 'Estimated 1RM' }, { key: 'topWeight', label: 'Top weight' }, { key: 'volume', label: 'Total volume' }],
  bodyweight: [{ key: 'mostReps', label: 'Most reps' }, { key: 'totalReps', label: 'Total reps' }, { key: 'addedWeight', label: 'Added weight' }],
};

export interface ChartPoint { date: string; value: number }

export function metricUnit(metric: Metric, unit: Unit): string {
  return metric === 'mostReps' || metric === 'totalReps' ? 'reps' : metric === 'volume' ? `${unit}·reps` : unit;
}

export function rangeStart(anchor: string, range: ProgressRange): string | null {
  if (range === 'All') return null;
  const months = { '1M': 1, '3M': 3, '6M': 6, '1Y': 12 }[range];
  return addMonths(anchor, -months);
}

export function progressSeries(sessions: Session[], type: ExerciseType, metric: Metric, range: ProgressRange, anchor: string, unit: Unit): ChartPoint[] {
  if (!METRICS[type].some((m) => m.key === metric)) throw new Error('Choose a metric for this exercise type.');
  const start = rangeStart(anchor, range);
  return sessions.filter((s) => s.sets.length > 0 && s.date <= anchor && (!start || s.date >= start))
    .sort((a, b) => a.date.localeCompare(b.date)).map((session) => {
      let value = 0;
      for (const set of session.sets) {
        const weight = set.weightKg ?? 0;
        switch (metric) {
          case 'oneRepMax': value = Math.max(value, estimatedOneRepMax(weight, set.reps)); break;
          case 'topWeight': case 'addedWeight': value = Math.max(value, weight); break;
          case 'volume': value += weight * set.reps; break;
          case 'mostReps': value = Math.max(value, set.reps); break;
          case 'totalReps': value += set.reps; break;
        }
      }
      return { date: session.date, value: metric === 'mostReps' || metric === 'totalReps' ? value : fromKg(value, unit) };
    });
}
