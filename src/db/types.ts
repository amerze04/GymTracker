export const CATEGORIES = ['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Legs', 'Core'] as const;
export type Category = typeof CATEGORIES[number];
export type ExerciseType = 'weighted' | 'bodyweight';
export type Unit = 'kg' | 'lb';

export interface Exercise {
  id: number;
  name: string;
  category: Category;
  type: ExerciseType;
  note: string;
  isCustom: boolean;
  isArchived: boolean;
}

export interface DayExercise {
  id: number;
  date: string;
  exerciseId: number;
  position: number;
}

export interface WorkoutSet {
  id: number;
  dayExerciseId: number;
  weightKg?: number;
  reps: number;
  createdAt: number;
}

export interface BodyWeightEntry {
  date: string;
  weightKg: number;
}

export interface Settings {
  id: 'preferences';
  unit: Unit;
  seedVersion: number;
  lastExportAt?: number;
}

export interface Session {
  date: string;
  dayExerciseId: number;
  sets: WorkoutSet[];
}

export interface DayCard {
  dayExercise: DayExercise;
  exercise: Exercise;
  sets: WorkoutSet[];
}
