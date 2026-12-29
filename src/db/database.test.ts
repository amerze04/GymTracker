import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { GymDatabase } from './database';
import { addExerciseToDay, copyWorkout, earlierWorkouts, getDay, getSessions, loggedDates, removeDayExercise, saveCustomExercise, saveNote, saveSet, setArchived } from './workouts';

let database: GymDatabase;
beforeEach(async () => { database = new GymDatabase(`test-${crypto.randomUUID()}`); await database.open(); });
afterEach(async () => { await database.delete(); });

describe('database and catalog', () => {
  it('seeds exactly 60 exercises once, with required names and bodyweight types', async () => {
    expect(await database.exercises.count()).toBe(60);
    expect((await database.exercises.where('name').equals('Cable Lateral Raise').first())?.category).toBe('Shoulders');
    expect((await database.exercises.where('name').equals('Seated Incline Bicep Curl').first())?.category).toBe('Biceps');
    expect((await database.exercises.where('name').equals('Pull-up').first())?.type).toBe('bodyweight');
    await saveNote(1, 'Seat 4', database);
    database.close();
    await database.open();
    expect(await database.exercises.count()).toBe(60);
    expect((await database.exercises.get(1))?.note).toBe('Seat 4');
    expect((await database.settings.get('preferences'))?.unit).toBe('kg');
  });
  it('enforces one exercise per day, preserves insertion order, and persists through reopen', async () => {
    const id = await addExerciseToDay('2026-01-01', 1, database);
    expect(await addExerciseToDay('2026-01-01', 1, database)).toBe(id);
    await addExerciseToDay('2026-01-01', 2, database);
    await saveSet(id, 52.5, 8, undefined, database);
    database.close(); await database.open();
    expect((await getDay('2026-01-01', database)).map((row) => row.exercise.id)).toEqual([1, 2]);
    expect((await getSessions(1, database))[0]?.sets[0]?.weightKg).toBe(52.5);
    await expect(database.dayExercises.add({ date: '2026-01-01', exerciseId: 1, position: 2 })).rejects.toThrow();
  });
  it('validates set values/relationships and removes a day exercise with its sets only', async () => {
    const id = await addExerciseToDay('2026-01-01', 1, database);
    const other = await addExerciseToDay('2026-01-02', 1, database);
    await expect(saveSet(id, undefined, 8, undefined, database)).rejects.toThrow('weight');
    await expect(saveSet(id, 50, 1.5, undefined, database)).rejects.toThrow('whole');
    await expect(saveSet(999, 50, 8, undefined, database)).rejects.toThrow();
    await saveSet(id, 50, 8, undefined, database);
    await saveSet(other, 60, 6, undefined, database);
    const firstSet = (await database.sets.where('dayExerciseId').equals(id).first())!;
    await expect(saveSet(other, 50, 8, firstSet.id, database)).rejects.toThrow('Set not found');
    await saveSet(id, 55, 7, firstSet.id, database);
    expect((await database.sets.get(firstSet.id))?.createdAt).toBe(firstSet.createdAt);
    await removeDayExercise(id, database);
    expect(await database.sets.count()).toBe(1);
    expect(await database.exercises.get(1)).toBeDefined();
  });
  it('archives custom exercises without deleting history and supports restoring them', async () => {
    const id = await saveCustomExercise({ name: 'My exercise', category: 'Core', type: 'bodyweight', note: '' }, undefined, database);
    const day = await addExerciseToDay('2026-01-01', id, database);
    await saveSet(day, undefined, 8, undefined, database);
    await setArchived(id, true, database);
    expect((await getDay('2026-01-01', database))[0]?.sets).toHaveLength(1);
    await expect(addExerciseToDay('2026-01-02', id, database)).rejects.toThrow('active');
    await expect(saveCustomExercise({ name: 'My exercise', category: 'Core', type: 'weighted', note: '' }, id, database)).rejects.toThrow('type cannot change');
    await setArchived(id, false, database);
    await expect(addExerciseToDay('2026-01-02', id, database)).resolves.toBeTypeOf('number');
    await expect(setArchived(1, true, database)).rejects.toThrow('custom');
  });

  it('copies only missing active exercises, preserving order and all existing sets', async () => {
    const source = await addExerciseToDay('2026-01-01', 2, database);
    await addExerciseToDay('2026-01-01', 1, database);
    await addExerciseToDay('2026-01-01', 3, database);
    await saveSet(source, 50, 8, undefined, database);
    const custom = await saveCustomExercise({ name: 'Archived custom', category: 'Chest', type: 'weighted', note: '' }, undefined, database);
    await addExerciseToDay('2026-01-01', custom, database);
    await setArchived(custom, true, database);
    const current = await addExerciseToDay('2026-01-02', 1, database);
    await saveSet(current, 60, 6, undefined, database);
    expect(await copyWorkout('2026-01-01', '2026-01-02', database)).toBe(2);
    const cards = await getDay('2026-01-02', database);
    expect(cards.map((c) => c.exercise.id)).toEqual([1, 2, 3]);
    expect(cards.map((c) => c.sets.length)).toEqual([1, 0, 0]);
    expect(await database.sets.count()).toBe(2);
    expect(await copyWorkout('2026-01-01', '2026-01-02', database)).toBe(0);
    await expect(copyWorkout('2026-01-02', '2026-01-01', database)).rejects.toThrow('earlier');
    await expect(copyWorkout('2025-12-01', '2026-01-02', database)).rejects.toThrow('no exercises');
    expect(await database.dayExercises.count()).toBe(7);
  });

  it('marks only dates with sets and updates the result after deleting the final set', async () => {
    const logged = await addExerciseToDay('2026-01-01', 1, database);
    await addExerciseToDay('2026-01-02', 1, database);
    await saveSet(logged, 50, 8, undefined, database);
    expect([...await loggedDates(database)]).toEqual(['2026-01-01']);
    expect(await earlierWorkouts('2026-01-03', database)).toEqual([{ date: '2026-01-02', exercises: 1 }, { date: '2026-01-01', exercises: 1 }]);
    await database.sets.clear();
    expect([...await loggedDates(database)]).toEqual([]);
  });
});
