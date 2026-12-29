import { db } from './database';
import { MAX_BACKUP_BYTES, validateBackup, type Backup } from './backupValidation';

export async function exportBackup(database = db, exportedAt = Date.now()): Promise<Backup> {
  return database.transaction('r', database.exercises, database.dayExercises, database.sets, database.bodyWeights, database.settings, async () => {
    const [exercises, dayExercises, sets, bodyWeights, storedSettings] = await Promise.all([
      database.exercises.toArray(), database.dayExercises.toArray(), database.sets.toArray(), database.bodyWeights.toArray(), database.settings.toArray(),
    ]);
    const settings = storedSettings.map((row) => ({ ...row, lastExportAt: exportedAt }));
    return validateBackup({ format: 'gym-tracker', schemaVersion: 1, exportedAt, data: { exercises, dayExercises, sets, bodyWeights, settings } });
  });
}

export function serializeBackup(backup: Backup): string {
  const text = JSON.stringify(validateBackup(backup), null, 2);
  if (new TextEncoder().encode(text).byteLength > MAX_BACKUP_BYTES) throw new Error('This backup exceeds the 50 MB import limit.');
  return text;
}

export async function importBackup(value: unknown, database = db): Promise<void> {
  const backup = validateBackup(value);
  await database.transaction('rw', database.exercises, database.dayExercises, database.sets, database.bodyWeights, database.settings, async () => {
    await Promise.all([database.sets.clear(), database.dayExercises.clear(), database.exercises.clear(), database.bodyWeights.clear(), database.settings.clear()]);
    await database.exercises.bulkAdd(backup.data.exercises);
    await database.dayExercises.bulkAdd(backup.data.dayExercises);
    await database.sets.bulkAdd(backup.data.sets);
    await database.bodyWeights.bulkAdd(backup.data.bodyWeights);
    await database.settings.bulkAdd(backup.data.settings);
  });
}
