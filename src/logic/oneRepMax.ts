export function estimatedOneRepMax(weightKg: number, reps: number): number {
  if (!Number.isFinite(weightKg) || weightKg < 0 || !Number.isInteger(reps) || reps < 1) {
    throw new Error('A set needs a non-negative weight and positive whole reps.');
  }
  return reps === 1 ? weightKg : weightKg * (1 + reps / 30);
}
