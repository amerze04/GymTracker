import Dexie, { type EntityTable } from 'dexie';
import { seedExercises } from './seed';
import type { BodyWeightEntry, DayExercise, Exercise, Settings, WorkoutSet } from './types';

export class GymDatabase extends Dexie {
  exercises!: EntityTable<Exercise, 'id'>;
  dayExercises!: EntityTable<DayExercise, 'id'>;
  sets!: EntityTable<WorkoutSet, 'id'>;
  bodyWeights!: EntityTable<BodyWeightEntry, 'date'>;
  settings!: EntityTable<Settings, 'id'>;

  constructor(name = 'gym-tracker') {
    super(name);
    // Retain released versions; future schema changes append version + upgrade.
    this.version(1).stores({
      exercises: '++id, name, category',
      dayExercises: '++id, date, exerciseId, &[date+exerciseId]',
      sets: '++id, dayExerciseId',
      bodyWeights: 'date',
      settings: 'id',
    });
    this.on('populate', async (transaction) => {
      await transaction.table('exercises').bulkAdd(seedExercises);
      await transaction.table('settings').add({ id: 'preferences', unit: 'kg', seedVersion: 1 });
    });
  }
}

export const db = new GymDatabase();
