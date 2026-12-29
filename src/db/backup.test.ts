import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GymDatabase } from './database';
import { exportBackup, importBackup, serializeBackup } from './backup';
import { parseBackup, validateBackup } from './backupValidation';
import { saveBodyWeight } from './bodyWeight';
import { saveUnit } from './preferences';
import { addExerciseToDay, saveCustomExercise, saveNote, saveSet, setArchived } from './workouts';

let source: GymDatabase;
let target: GymDatabase;
beforeEach(async () => {
  source = new GymDatabase(`backup-source-${crypto.randomUUID()}`);
  target = new GymDatabase(`backup-target-${crypto.randomUUID()}`);
  await Promise.all([source.open(), target.open()]);
});
afterEach(async () => { vi.restoreAllMocks(); await Promise.all([source.delete(), target.delete()]); });

describe('backup export/import', () => {
  it('round-trips every table, IDs, archived history, notes, bodyweight and settings through JSON', async () => {
    const exercise = await saveCustomExercise({ name: 'My Pull-up', type: 'bodyweight', category: 'Back', note: 'Wide grip' }, undefined, source);
    const day = await addExerciseToDay('2026-01-02', exercise, source);
    await saveSet(day, undefined, 8, undefined, source);
    await saveSet(day, 10.25, 5, undefined, source);
    await setArchived(exercise, true, source);
    await saveNote(1, 'Bench 30°', source);
    await addExerciseToDay('2026-01-03', 1, source);
    await saveBodyWeight('2026-01-02', 78.123456, undefined, source);
    await saveUnit('lb', source);
    const backup = await exportBackup(source, 1234567890);
    expect((await source.settings.get('preferences'))?.lastExportAt).toBeUndefined();
    const parsed = parseBackup(serializeBackup(backup));
    await importBackup(parsed, target);
    expect(await target.exercises.toArray()).toEqual(backup.data.exercises);
    expect(await target.dayExercises.toArray()).toEqual(backup.data.dayExercises);
    expect(await target.sets.toArray()).toEqual(backup.data.sets);
    expect(await target.bodyWeights.toArray()).toEqual(backup.data.bodyWeights);
    expect(await target.settings.toArray()).toEqual(backup.data.settings);
    target.close(); await target.open();
    expect(await target.exercises.count()).toBe(61);
    expect((await target.exercises.get(exercise))?.isArchived).toBe(true);
    const newId = await saveCustomExercise({ name: 'New exercise', type: 'weighted', category: 'Legs', note: '' }, undefined, target);
    expect(newId).toBeGreaterThan(exercise);
  });

  it('leaves existing data unchanged when validation rejects a backup', async () => {
    const original = await addExerciseToDay('2026-01-01', 1, target);
    await saveSet(original, 50, 8, undefined, target);
    const backup = await exportBackup(source);
    const invalid = structuredClone(backup);
    invalid.data.sets.push({ id: 1, dayExerciseId: 999, weightKg: 50, reps: 8, createdAt: 1 });
    await expect(importBackup(invalid, target)).rejects.toThrow('missing day exercise');
    expect(await target.sets.count()).toBe(1);
    expect(await target.dayExercises.get(original)).toBeDefined();
  });

  it('rolls back all cleared tables if a database write fails during replacement', async () => {
    await saveNote(1, 'Keep this note', target);
    await saveBodyWeight('2026-01-01', 80, undefined, target);
    await saveUnit('lb', target);
    const backup = await exportBackup(source);
    vi.spyOn(target.exercises, 'bulkAdd').mockRejectedValueOnce(new Error('Simulated quota/write failure'));
    await expect(importBackup(backup, target)).rejects.toThrow('Simulated');
    expect(await target.exercises.count()).toBe(60);
    expect((await target.exercises.get(1))?.note).toBe('Keep this note');
    expect(await target.bodyWeights.count()).toBe(1);
    expect((await target.settings.get('preferences'))?.unit).toBe('lb');
  });

  it('rejects malformed versions, non-finite values, duplicate keys and broken references', async () => {
    const day = await addExerciseToDay('2026-01-01', 1, source);
    await saveSet(day, 50, 8, undefined, source);
    const valid = await exportBackup(source);
    const variants: unknown[] = [
      { ...valid, schemaVersion: 2 },
      { ...valid, exportedAt: NaN },
      { ...valid, unexpected: true },
      { ...valid, data: { ...valid.data, settings: [] } },
      { ...valid, data: { ...valid.data, exercises: [...valid.data.exercises, valid.data.exercises[0]] } },
      { ...valid, data: { ...valid.data, dayExercises: [{ ...valid.data.dayExercises[0], exerciseId: 999 }] } },
      { ...valid, data: { ...valid.data, dayExercises: [{ ...valid.data.dayExercises[0], date: '2026-02-30' }] } },
      { ...valid, data: { ...valid.data, sets: [{ ...valid.data.sets[0], weightKg: Infinity }] } },
      { ...valid, data: { ...valid.data, sets: [{ ...valid.data.sets[0], weightKg: undefined }] } },
      { ...valid, data: { ...valid.data, sets: [{ ...valid.data.sets[0], reps: 1.5 }] } },
      { ...valid, data: { ...valid.data, bodyWeights: [{ date: '2026-01-01', weightKg: 0 }] } },
      { ...valid, data: { ...valid.data, bodyWeights: [{ date: '2026-01-01', weightKg: 80 }, { date: '2026-01-01', weightKg: 81 }] } },
    ];
    for (const variant of variants) expect(() => validateBackup(variant)).toThrow();
    expect(() => parseBackup('{ broken')).toThrow('valid JSON');
    expect(() => parseBackup('{}')).toThrow('supported');
  });
});

describe('body weight persistence', () => {
  it('requires positive finite weights and prevents duplicate dates without losing entries', async () => {
    await saveBodyWeight('2026-01-01', 80.5, undefined, source);
    await expect(saveBodyWeight('2026-01-01', 81, undefined, source)).rejects.toThrow('already exists');
    await saveBodyWeight('2026-01-02', 81, undefined, source);
    await expect(saveBodyWeight('2026-01-02', 82, '2026-01-01', source)).rejects.toThrow('already exists');
    expect(await source.bodyWeights.count()).toBe(2);
    await saveBodyWeight('2026-01-03', 80.5, '2026-01-01', source);
    expect(await source.bodyWeights.get('2026-01-01')).toBeUndefined();
    expect((await source.bodyWeights.get('2026-01-03'))?.weightKg).toBe(80.5);
    for (const weight of [0, -1, NaN, Infinity, 1001]) await expect(saveBodyWeight('2026-01-04', weight, undefined, source)).rejects.toThrow();
  });
});
