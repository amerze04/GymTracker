import { db, type GymDatabase } from './database';
import { CATEGORIES, type Category, type DayCard, type ExerciseType, type Session } from './types';
import { assertLogDate } from '../logic/dates';
import { orderedSets } from '../logic/prefill';

export async function getDay(date: string, database = db): Promise<DayCard[]> {
  const rows = await database.dayExercises.where('date').equals(date).sortBy('position');
  return Promise.all(rows.map(async (dayExercise) => {
    const exercise = await database.exercises.get(dayExercise.exerciseId);
    if (!exercise) throw new Error('An exercise is missing from this workout.');
    const sets = orderedSets(await database.sets.where('dayExerciseId').equals(dayExercise.id).toArray());
    return { dayExercise, exercise, sets };
  }));
}

export async function getSessions(exerciseId: number, database = db): Promise<Session[]> {
  const rows = await database.dayExercises.where('exerciseId').equals(exerciseId).toArray();
  return Promise.all(rows.map(async (row) => ({
    date: row.date,
    dayExerciseId: row.id,
    sets: orderedSets(await database.sets.where('dayExerciseId').equals(row.id).toArray()),
  })));
}

export async function addExerciseToDay(date: string, exerciseId: number, database = db): Promise<number> {
  assertLogDate(date);
  return database.transaction('rw', database.exercises, database.dayExercises, async () => {
    const exercise = await database.exercises.get(exerciseId);
    if (!exercise || exercise.isArchived) throw new Error('Choose an active exercise.');
    const existing = await database.dayExercises.where('[date+exerciseId]').equals([date, exerciseId]).first();
    if (existing) return existing.id;
    const rows = await database.dayExercises.where('date').equals(date).toArray();
    const position = Math.max(-1, ...rows.map((row) => row.position)) + 1;
    return database.dayExercises.add({ date, exerciseId, position });
  });
}

export async function removeDayExercise(id: number, database = db): Promise<void> {
  await database.transaction('rw', database.dayExercises, database.sets, async () => {
    await database.sets.where('dayExerciseId').equals(id).delete();
    await database.dayExercises.delete(id);
  });
}

export async function saveSet(dayExerciseId: number, weightKg: number | undefined, reps: number, id?: number, database = db): Promise<void> {
  if (!Number.isInteger(reps) || reps < 1 || reps > 10000) throw new Error('Enter whole reps from 1 to 10,000.');
  if (weightKg !== undefined && (!Number.isFinite(weightKg) || weightKg < 0 || weightKg > 100000)) {
    throw new Error('Enter a weight from 0 to 100,000 kg.');
  }
  await database.transaction('rw', database.exercises, database.dayExercises, database.sets, async () => {
    const day = await database.dayExercises.get(dayExerciseId);
    if (!day) throw new Error('This exercise is no longer on the day.');
    assertLogDate(day.date);
    const exercise = await database.exercises.get(day.exerciseId);
    if (!exercise) throw new Error('Exercise not found.');
    if (exercise.type === 'weighted' && weightKg === undefined) throw new Error('Enter a weight.');
    const previous = id === undefined ? undefined : await database.sets.get(id);
    if (id !== undefined && (!previous || previous.dayExerciseId !== dayExerciseId)) throw new Error('Set not found.');
    const values = { dayExerciseId, reps, createdAt: previous?.createdAt ?? Date.now(), ...(weightKg === undefined ? {} : { weightKg }) };
    if (id === undefined) await database.sets.add(values);
    else await database.sets.put({ ...values, id });
  });
}

export interface ExerciseDetails { name: string; category: Category; type: ExerciseType; note: string }

export async function saveCustomExercise(details: ExerciseDetails, id?: number, database: GymDatabase = db): Promise<number> {
  const name = details.name.trim();
  if (!name || name.length > 100) throw new Error('Use an exercise name from 1 to 100 characters.');
  if (!CATEGORIES.includes(details.category) || !['weighted', 'bodyweight'].includes(details.type)) throw new Error('Choose a category and exercise type.');
  if (details.note.length > 500) throw new Error('Keep the note under 500 characters.');
  return database.transaction('rw', database.exercises, database.dayExercises, database.sets, async () => {
    const all = await database.exercises.toArray();
    if (all.some((e) => e.id !== id && e.name.toLocaleLowerCase() === name.toLocaleLowerCase())) throw new Error('An exercise with that name already exists.');
    const current = id === undefined ? undefined : await database.exercises.get(id);
    if (id !== undefined && !current?.isCustom) throw new Error('Only custom exercises can be edited.');
    if (current && current.type !== details.type) {
      const rows = await database.dayExercises.where('exerciseId').equals(current.id).primaryKeys();
      if (rows.length && await database.sets.where('dayExerciseId').anyOf(rows).count()) throw new Error('The type cannot change after sets have been logged.');
    }
    const values = { ...details, name, isCustom: true, isArchived: current?.isArchived ?? false };
    if (id === undefined) return database.exercises.add(values);
    await database.exercises.put({ ...values, id });
    return id;
  });
}

export async function setArchived(id: number, isArchived: boolean, database = db): Promise<void> {
  await database.transaction('rw', database.exercises, async () => {
    const exercise = await database.exercises.get(id);
    if (!exercise?.isCustom) throw new Error('Only custom exercises can be archived.');
    await database.exercises.update(id, { isArchived });
  });
}

export async function saveNote(id: number, note: string, database = db): Promise<void> {
  if (note.length > 500) throw new Error('Keep the note under 500 characters.');
  if (!await database.exercises.update(id, { note: note.trim() })) throw new Error('Exercise not found.');
}

export async function loggedDates(database = db): Promise<Set<string>> {
  const sets = await database.sets.toArray();
  const ids = [...new Set(sets.map((set) => set.dayExerciseId))];
  const days = await database.dayExercises.bulkGet(ids);
  return new Set(days.flatMap((day) => day ? [day.date] : []));
}

export async function earlierWorkouts(before: string, database = db): Promise<{ date: string; exercises: number }[]> {
  const days = await database.dayExercises.where('date').below(before).toArray();
  const counts = new Map<string, number>();
  for (const day of days) counts.set(day.date, (counts.get(day.date) ?? 0) + 1);
  return [...counts].sort(([a], [b]) => b.localeCompare(a)).map(([date, exercises]) => ({ date, exercises }));
}

export async function copyWorkout(source: string, target: string, database = db): Promise<number> {
  assertLogDate(source);
  assertLogDate(target);
  if (source >= target) throw new Error('Choose an earlier workout to copy.');
  return database.transaction('rw', database.exercises, database.dayExercises, async () => {
    const sourceRows = await database.dayExercises.where('date').equals(source).sortBy('position');
    if (!sourceRows.length) throw new Error('This day has no exercises to copy.');
    const targetRows = await database.dayExercises.where('date').equals(target).toArray();
    const existing = new Set(targetRows.map((row) => row.exerciseId));
    let position = Math.max(-1, ...targetRows.map((row) => row.position)) + 1;
    let added = 0;
    for (const row of sourceRows) {
      const exercise = await database.exercises.get(row.exerciseId);
      if (!exercise || exercise.isArchived || existing.has(exercise.id)) continue;
      await database.dayExercises.add({ date: target, exerciseId: exercise.id, position: position++ });
      existing.add(exercise.id);
      added++;
    }
    return added;
  });
}
