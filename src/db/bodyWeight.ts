import { db } from './database';
import { assertLogDate } from '../logic/dates';

export async function saveBodyWeight(date: string, weightKg: number, previousDate?: string, database = db): Promise<void> {
  assertLogDate(date);
  if (!Number.isFinite(weightKg) || weightKg <= 0 || weightKg > 1000) throw new Error('Enter a body weight above 0 and no more than 1,000 kg.');
  await database.transaction('rw', database.bodyWeights, async () => {
    if (previousDate !== undefined && !await database.bodyWeights.get(previousDate)) throw new Error('This entry no longer exists.');
    if (date !== previousDate && await database.bodyWeights.get(date)) throw new Error('An entry already exists for that date. Edit it from the list.');
    await database.bodyWeights.put({ date, weightKg });
    if (previousDate !== undefined && previousDate !== date) await database.bodyWeights.delete(previousDate);
  });
}
