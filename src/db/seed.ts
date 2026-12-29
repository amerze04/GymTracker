import type { Category, Exercise, ExerciseType } from './types';

const catalog: Record<Category, string[]> = {
  Chest: ['Flat Barbell Bench Press', 'Incline Barbell Bench Press', 'Decline Barbell Bench Press', 'Flat Dumbbell Bench Press', 'Incline Dumbbell Bench Press', 'Dumbbell Fly', 'Cable Fly', 'Machine Chest Press', 'Push-up', 'Dips'],
  Back: ['Deadlift', 'Barbell Row', 'Dumbbell Row', 'Seated Cable Row', 'Lat Pulldown', 'Close Grip Lat Pulldown', 'Pull-up', 'Chin-up', 'Chest Supported Row', 'Straight Arm Pulldown'],
  Shoulders: ['Barbell Overhead Press', 'Seated Dumbbell Shoulder Press', 'Dumbbell Lateral Raise', 'Cable Lateral Raise', 'Dumbbell Front Raise', 'Reverse Pec Deck', 'Face Pull', 'Arnold Press'],
  Biceps: ['Barbell Curl', 'Dumbbell Curl', 'Hammer Curl', 'Seated Incline Bicep Curl', 'Preacher Curl', 'Cable Curl', 'Concentration Curl'],
  Triceps: ['Tricep Pushdown', 'Rope Tricep Pushdown', 'Overhead Cable Tricep Extension', 'Skull Crusher', 'Close Grip Barbell Bench Press', 'Dumbbell Tricep Extension', 'Bench Dips'],
  Legs: ['Barbell Back Squat', 'Front Squat', 'Leg Press', 'Romanian Deadlift', 'Leg Extension', 'Seated Leg Curl', 'Lying Leg Curl', 'Bulgarian Split Squat', 'Standing Calf Raise', 'Seated Calf Raise', 'Hip Thrust', 'Dumbbell Lunge'],
  Core: ['Crunch', 'Hanging Leg Raise', 'Cable Crunch', 'Ab Wheel Rollout', 'Reverse Crunch', 'Decline Sit-up'],
};

const bodyweight = new Set(['Push-up', 'Dips', 'Pull-up', 'Chin-up', 'Bench Dips', 'Crunch', 'Hanging Leg Raise', 'Ab Wheel Rollout', 'Reverse Crunch', 'Decline Sit-up']);

export const seedExercises: Omit<Exercise, 'id'>[] = Object.entries(catalog).flatMap(
  ([category, names]) => names.map((name) => ({
    name,
    category: category as Category,
    type: (bodyweight.has(name) ? 'bodyweight' : 'weighted') as ExerciseType,
    note: '',
    isCustom: false,
    isArchived: false,
  })),
);
