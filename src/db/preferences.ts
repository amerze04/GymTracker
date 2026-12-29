import { db } from './database';
import type { Unit } from './types';

export async function saveUnit(unit: Unit, database = db): Promise<void> {
  if (unit !== 'kg' && unit !== 'lb') throw new Error('Choose kg or lb.');
  if (!await database.settings.update('preferences', { unit })) throw new Error('Settings could not be found.');
}
