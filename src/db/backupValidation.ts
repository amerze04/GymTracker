import { CATEGORIES, type BodyWeightEntry, type DayExercise, type Exercise, type Settings, type WorkoutSet } from './types';
import { isLocalDate } from '../logic/dates';

export const MAX_BACKUP_BYTES = 50 * 1024 * 1024;
export interface Backup {
  format: 'gym-tracker';
  schemaVersion: 1;
  exportedAt: number;
  data: { exercises: Exercise[]; dayExercises: DayExercise[]; sets: WorkoutSet[]; bodyWeights: BodyWeightEntry[]; settings: Settings[] };
}

function object(value: unknown, label: string, keys: string[]): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Error(`${label} must be an object.`);
  const row = value as Record<string, unknown>;
  if (Object.keys(row).some((key) => !keys.includes(key))) throw new Error(`${label} has unsupported fields.`);
  return row;
}

function array(value: unknown, label: string): unknown[] {
  if (!Array.isArray(value)) throw new Error(`${label} must be a list.`);
  return value;
}

function text(value: unknown, label: string, max: number, allowEmpty = false): string {
  if (typeof value !== 'string' || value.length > max || (!allowEmpty && !value.trim())) throw new Error(`${label} is invalid.`);
  return value;
}

function number(value: unknown, label: string, min: number, max: number, integer = false): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max || (integer && !Number.isSafeInteger(value))) throw new Error(`${label} is invalid.`);
  return value;
}

function id(value: unknown, label: string): number { return number(value, label, 1, Number.MAX_SAFE_INTEGER, true); }
function timestamp(value: unknown, label: string): number { return number(value, label, 0, 8.64e15, true); }
function date(value: unknown, label: string): string {
  if (typeof value !== 'string' || !isLocalDate(value)) throw new Error(`${label} must be a valid local date.`);
  return value;
}
function bool(value: unknown, label: string): boolean {
  if (typeof value !== 'boolean') throw new Error(`${label} must be true or false.`);
  return value;
}
function unique<T>(rows: T[], key: (row: T) => string | number, label: string) {
  const keys = rows.map(key);
  if (new Set(keys).size !== keys.length) throw new Error(`${label} contains duplicates.`);
}

export function validateBackup(value: unknown): Backup {
  const envelope = object(value, 'Backup', ['format', 'schemaVersion', 'exportedAt', 'data']);
  if (envelope.format !== 'gym-tracker' || envelope.schemaVersion !== 1) throw new Error('This is not a supported Gym Tracker backup (version 1).');
  const data = object(envelope.data, 'Data', ['exercises', 'dayExercises', 'sets', 'bodyWeights', 'settings']);
  const exercises: Exercise[] = array(data.exercises, 'Exercises').map((value) => {
    const row = object(value, 'Exercise', ['id', 'name', 'category', 'type', 'note', 'isCustom', 'isArchived']);
    if (!CATEGORIES.some((category) => category === row.category) || (row.type !== 'weighted' && row.type !== 'bodyweight')) throw new Error('Exercise category or type is invalid.');
    return { id: id(row.id, 'Exercise ID'), name: text(row.name, 'Exercise name', 100), category: row.category as Exercise['category'], type: row.type,
      note: text(row.note, 'Exercise note', 500, true), isCustom: bool(row.isCustom, 'Custom flag'), isArchived: bool(row.isArchived, 'Archive flag') };
  });
  unique(exercises, (row) => row.id, 'Exercise IDs');
  unique(exercises, (row) => row.name.trim().toLocaleLowerCase(), 'Exercise names');
  const exerciseMap = new Map(exercises.map((row) => [row.id, row]));
  const dayExercises: DayExercise[] = array(data.dayExercises, 'Day exercises').map((value) => {
    const row = object(value, 'Day exercise', ['id', 'date', 'exerciseId', 'position']);
    const exerciseId = id(row.exerciseId, 'Exercise reference');
    if (!exerciseMap.has(exerciseId)) throw new Error('A day exercise refers to a missing exercise.');
    return { id: id(row.id, 'Day exercise ID'), date: date(row.date, 'Workout date'), exerciseId, position: number(row.position, 'Position', 0, Number.MAX_SAFE_INTEGER, true) };
  });
  unique(dayExercises, (row) => row.id, 'Day exercise IDs');
  unique(dayExercises, (row) => `${row.date}:${row.exerciseId}`, 'Exercises per day');
  unique(dayExercises, (row) => `${row.date}:${row.position}`, 'Positions per day');
  const dayMap = new Map(dayExercises.map((row) => [row.id, row]));
  const sets: WorkoutSet[] = array(data.sets, 'Sets').map((value) => {
    const row = object(value, 'Set', ['id', 'dayExerciseId', 'weightKg', 'reps', 'createdAt']);
    const dayExerciseId = id(row.dayExerciseId, 'Day exercise reference');
    const day = dayMap.get(dayExerciseId);
    if (!day) throw new Error('A set refers to a missing day exercise.');
    const weightKg = row.weightKg === undefined ? undefined : number(row.weightKg, 'Set weight', 0, 100000);
    if (weightKg === undefined && exerciseMap.get(day.exerciseId)?.type === 'weighted') throw new Error('A weighted set is missing its weight.');
    return { id: id(row.id, 'Set ID'), dayExerciseId, reps: number(row.reps, 'Reps', 1, 10000, true), createdAt: timestamp(row.createdAt, 'Set timestamp'), ...(weightKg === undefined ? {} : { weightKg }) };
  });
  unique(sets, (row) => row.id, 'Set IDs');
  const bodyWeights: BodyWeightEntry[] = array(data.bodyWeights, 'Body weights').map((value) => {
    const row = object(value, 'Body weight', ['date', 'weightKg']);
    const weightKg = number(row.weightKg, 'Body weight', 0, 1000);
    if (weightKg === 0) throw new Error('Body weight must be above zero.');
    return { date: date(row.date, 'Body weight date'), weightKg };
  });
  unique(bodyWeights, (row) => row.date, 'Body weight dates');
  const settings: Settings[] = array(data.settings, 'Settings').map((value) => {
    const row = object(value, 'Settings', ['id', 'unit', 'seedVersion', 'lastExportAt']);
    if (row.id !== 'preferences' || (row.unit !== 'kg' && row.unit !== 'lb') || row.seedVersion !== 1) throw new Error('Settings are unsupported or invalid.');
    return { id: 'preferences', unit: row.unit, seedVersion: 1, ...(row.lastExportAt === undefined ? {} : { lastExportAt: timestamp(row.lastExportAt, 'Last export timestamp') }) };
  });
  if (settings.length !== 1) throw new Error('The backup must contain exactly one settings row.');
  return { format: 'gym-tracker', schemaVersion: 1, exportedAt: timestamp(envelope.exportedAt, 'Export timestamp'), data: { exercises, dayExercises, sets, bodyWeights, settings } };
}

export function parseBackup(text: string): Backup {
  if (new TextEncoder().encode(text).byteLength > MAX_BACKUP_BYTES) throw new Error('Choose a backup smaller than 50 MB.');
  let value: unknown;
  try { value = JSON.parse(text); } catch { throw new Error('This file is not valid JSON.'); }
  return validateBackup(value);
}
