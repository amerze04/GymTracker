import { describe, expect, it } from 'vitest';
import type { Session } from '../db/types';
import { metricUnit, progressSeries, rangeStart } from './progress';

const sessions: Session[] = [
  { date: '2026-01-01', dayExerciseId: 1, sets: [{ id: 1, dayExerciseId: 1, weightKg: 100, reps: 1, createdAt: 1 }, { id: 2, dayExerciseId: 1, weightKg: 60, reps: 10, createdAt: 2 }] },
  { date: '2026-02-01', dayExerciseId: 2, sets: [{ id: 3, dayExerciseId: 2, weightKg: 100, reps: 6, createdAt: 3 }] },
  { date: '2026-03-01', dayExerciseId: 3, sets: [] },
];
describe('progress summaries', () => {
  it('computes best Epley, top weight and total volume per nonempty session', () => {
    expect(progressSeries(sessions, 'weighted', 'oneRepMax', 'All', '2026-03-01', 'kg').map((p) => p.value)).toEqual([100, 120]);
    expect(progressSeries(sessions, 'weighted', 'topWeight', 'All', '2026-03-01', 'kg').map((p) => p.value)).toEqual([100, 100]);
    expect(progressSeries(sessions, 'weighted', 'volume', 'All', '2026-03-01', 'kg').map((p) => p.value)).toEqual([700, 600]);
  });
  it('filters calendar ranges relative to the selected day and sorts chronologically', () => {
    expect(progressSeries([...sessions].reverse(), 'weighted', 'topWeight', '1M', '2026-02-28', 'kg').map((p) => p.date)).toEqual(['2026-02-01']);
    expect(progressSeries(sessions, 'weighted', 'topWeight', 'All', '2026-01-01', 'kg')).toHaveLength(1);
    expect(rangeStart('2024-03-31', '1M')).toBe('2024-02-29');
    expect(rangeStart('2026-03-31', '3M')).toBe('2025-12-31');
    expect(rangeStart('2024-02-29', '1Y')).toBe('2023-02-28');
  });
  it('uses bodyweight reps and added weight without inferring body mass', () => {
    const rows: Session[] = [{ date: '2026-01-01', dayExerciseId: 1, sets: [{ id: 1, dayExerciseId: 1, reps: 10, createdAt: 1 }, { id: 2, dayExerciseId: 1, reps: 6, weightKg: 5, createdAt: 2 }] }];
    expect(progressSeries(rows, 'bodyweight', 'mostReps', 'All', '2026-01-01', 'kg')[0]?.value).toBe(10);
    expect(progressSeries(rows, 'bodyweight', 'totalReps', 'All', '2026-01-01', 'lb')[0]?.value).toBe(16);
    expect(progressSeries(rows, 'bodyweight', 'addedWeight', 'All', '2026-01-01', 'kg')[0]?.value).toBe(5);
    expect(() => progressSeries(rows, 'bodyweight', 'oneRepMax', 'All', '2026-01-01', 'kg')).toThrow();
  });
  it('converts weights/volume for display while keeping rep metrics unit-free', () => {
    expect(progressSeries(sessions, 'weighted', 'topWeight', 'All', '2026-02-01', 'lb')[0]?.value).toBeCloseTo(220.4623, 4);
    expect(metricUnit('volume', 'lb')).toBe('lb·reps');
    expect(metricUnit('totalReps', 'kg')).toBe('reps');
  });
});
