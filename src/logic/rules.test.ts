import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Session, WorkoutSet } from '../db/types';
import { addDays, addMonths, assertLogDate, isLocalDate, localDate, millisecondsUntilMidnight, monthGrid, parseLocalDate } from './dates';
import { swipeDirection } from './navigation';
import { estimatedOneRepMax } from './oneRepMax';
import { lastSession, prefill } from './prefill';
import { recordSetIds } from './records';
import { fromKg, inputWeight, parseDecimal, toKg } from './units';

const set = (id: number, weightKg = 50, reps = 5, createdAt = id): WorkoutSet => ({ id, dayExerciseId: 1, weightKg, reps, createdAt });
const session = (date: string, sets: WorkoutSet[]): Session => ({ date, sets, dayExerciseId: 1 });
afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs(); });

describe('prefill', () => {
  const previous = session('2026-01-02', [set(1, 50, 8), set(2, 55, 6)]);
  it('leaves no-history fields empty, then uses the latest current set', () => {
    expect(prefill([], '2026-01-03')).toBeUndefined();
    expect(prefill([session('2026-01-03', [set(3)])], '2026-01-03')?.id).toBe(3);
  });
  it('uses set N from the last earlier nonempty session and ignores future sessions', () => {
    const rows = [previous, session('2026-01-03', []), session('2026-01-05', [set(9, 90)])];
    expect(lastSession(rows, '2026-01-04')?.date).toBe('2026-01-02');
    expect(prefill(rows, '2026-01-04')?.id).toBe(1);
    expect(prefill([...rows, session('2026-01-04', [set(3)])], '2026-01-04')?.id).toBe(2);
  });
  it('falls back to the latest current set when the previous session is shorter', () => {
    expect(prefill([previous, session('2026-01-04', [set(4), set(3, 60, 4, 10)])], '2026-01-04')?.id).toBe(3);
  });
  it('preserves missing added weight on bodyweight sets', () => {
    const body: WorkoutSet = { id: 10, dayExerciseId: 1, reps: 8, createdAt: 1 };
    expect(prefill([session('2026-01-01', [body])], '2026-01-02')?.weightKg).toBeUndefined();
  });
});

describe('records', () => {
  it('excludes every set in the first session and requires strictly better 1RM', () => {
    const rows = [session('2026-01-01', [set(1), set(2, 60)]), session('2026-01-02', [set(3, 60), set(4, 65), set(5, 64)])];
    expect([...recordSetIds('weighted', rows)]).toEqual([4]);
  });
  it('recomputes after edits/deletes including a change to the first session', () => {
    const initial = [session('2026-01-01', [set(1, 50)]), session('2026-01-02', [set(2, 60)])];
    expect([...recordSetIds('weighted', initial)]).toEqual([2]);
    expect([...recordSetIds('weighted', [session('2026-01-01', [set(1, 70)]), initial[1]!])]).toEqual([]);
    expect([...recordSetIds('weighted', [initial[1]!])]).toEqual([]);
  });
  it('compares bodyweight reps against earlier sets with the same or more added weight', () => {
    const rows = [session('2026-01-01', [set(1, 0, 10), set(2, 10, 6)]), session('2026-01-02', [set(3, 5, 7), set(4, 0, 10), set(5, 0, 11), set(6, 20, 2)])];
    expect([...recordSetIds('bodyweight', rows)]).toEqual([3, 5, 6]);
  });
  it('orders by calendar date, timestamp, then ID rather than input order', () => {
    expect([...recordSetIds('weighted', [session('2026-01-03', [set(4, 70, 5, 3), set(3, 60, 5, 3)]), session('2026-01-01', [set(1)])])]).toEqual([3, 4]);
  });
});

describe('estimated 1RM', () => {
  it('uses Epley with a one-rep exception', () => {
    expect(estimatedOneRepMax(100, 1)).toBe(100);
    expect(estimatedOneRepMax(100, 6)).toBe(120);
  });
  it('rejects invalid sets', () => {
    for (const [weight, reps] of [[-1, 5], [NaN, 5], [50, 0], [50, 1.5]]) {
      expect(() => estimatedOneRepMax(weight!, reps!)).toThrow();
    }
  });
});

describe('local calendar dates', () => {
  it('validates actual calendar dates, including leap years', () => {
    expect(isLocalDate('2024-02-29')).toBe(true);
    for (const date of ['2026-02-29', '2026-04-31', '2026-13-01', '2026-1-02', 'invalid']) expect(isLocalDate(date)).toBe(false);
    expect(localDate(parseLocalDate('2026-12-31'))).toBe('2026-12-31');
  });
  it('does local arithmetic across months, years and daylight saving transitions', () => {
    vi.stubEnv('TZ', 'Europe/Sarajevo');
    expect(addDays('2026-03-28', 1)).toBe('2026-03-29');
    expect(addDays('2026-03-29', 1)).toBe('2026-03-30');
    expect(addDays('2026-10-25', 1)).toBe('2026-10-26');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2024-03-01', -1)).toBe('2024-02-29');
  });
  it('keeps local dates near midnight on both sides of UTC', () => {
    vi.stubEnv('TZ', 'Pacific/Auckland');
    expect(localDate(new Date(2026, 0, 2, 0, 15))).toBe('2026-01-02');
    vi.stubEnv('TZ', 'America/Los_Angeles');
    expect(localDate(new Date(2026, 0, 2, 23, 45))).toBe('2026-01-02');
  });
  it('computes the next local midnight and rejects future logging dates', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 0, 2, 23, 59, 59));
    expect(millisecondsUntilMidnight()).toBe(1000);
    expect(() => assertLogDate('2026-01-03')).toThrow();
    expect(() => assertLogDate('2026-01-02')).not.toThrow();
  });
  it('clamps calendar months and starts month grids on Monday', () => {
    expect(addMonths('2024-03-31', -1)).toBe('2024-02-29');
    expect(addMonths('2026-12-31', 1)).toBe('2027-01-31');
    const grid = monthGrid('2026-03-15');
    expect(grid).toHaveLength(6);
    expect(grid[0]).toHaveLength(7);
    expect(grid[0]?.[0]).toBe('2026-02-23');
    expect(grid.flat()).toContain('2026-03-31');
  });
});

describe('day swipes', () => {
  it('maps right to previous and left to next while ignoring vertical and short gestures', () => {
    expect(swipeDirection({ x: 100, y: 100 }, { x: 180, y: 110 })).toBe(-1);
    expect(swipeDirection({ x: 100, y: 100 }, { x: 20, y: 100 })).toBe(1);
    expect(swipeDirection({ x: 100, y: 100 }, { x: 110, y: 190 })).toBeNull();
    expect(swipeDirection({ x: 100, y: 100 }, { x: 150, y: 100 })).toBeNull();
  });
});

describe('units and decimal input', () => {
  it('accepts comma and dot without interpreting thousands or exponent notation', () => {
    expect(parseDecimal(' 12,5 ')).toBe(12.5);
    expect(parseDecimal('.5')).toBe(0.5);
    expect(parseDecimal('12.5')).toBe(12.5);
    for (const text of ['', ' ', '-1', '1,234.5', '1e3', 'NaN', '.', 'Infinity']) expect(parseDecimal(text)).toBeNull();
  });
  it('converts at the boundary without rounding stored kg', () => {
    expect(toKg(100, 'lb')).toBeCloseTo(45.359237, 7);
    expect(fromKg(toKg(123.45, 'lb'), 'lb')).toBeCloseTo(123.45, 10);
    expect(toKg(52.5, 'kg')).toBe(52.5);
    expect(inputWeight(52.5, 'kg')).toBe('52.5');
  });
});
