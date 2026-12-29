import type { ExerciseType, Unit, WorkoutSet } from '../db/types';
import { orderedSets } from '../logic/prefill';
import { setWeightLabel } from '../logic/units';

export function SessionSets({ sets, type, unit, records }: { sets: WorkoutSet[]; type: ExerciseType; unit: Unit; records?: Set<number> }) {
  return <div>{orderedSets(sets).map((set, index) => <div className="set-row" key={set.id}>
    <span className="set-number">{index + 1}</span><strong>{setWeightLabel(set.weightKg, unit, type === 'bodyweight')}</strong><span>{set.reps} reps</span>
    <span className="record-mark">{records?.has(set.id) && <span aria-label="Record">★</span>}</span>
  </div>)}</div>;
}
