import { useEffect, useId, useRef, useState } from 'react';
import type { ExerciseType, Unit, WorkoutSet } from '../db/types';
import { inputWeight, parseDecimal, toKg } from '../logic/units';
import { ActionError } from './PageHeader';
import { useAction } from './useAction';

export interface SetDraft { weight: string; reps: string }

export function draftFromSet(set: WorkoutSet | undefined, unit: Unit): SetDraft {
  return { weight: set?.weightKg === undefined ? '' : inputWeight(set.weightKg, unit), reps: set ? String(set.reps) : '' };
}

function NumberField({ label, name, value, onChange, step, min, disabled }: {
  label: string; name: string; value: string; onChange: (value: string) => void; step: number; min: number; disabled: boolean;
}) {
  const id = useId();
  function adjust(direction: number) {
    onChange(String(Number(Math.max(min, (parseDecimal(value) ?? 0) + step * direction).toFixed(2))));
  }
  return <div className="number-field">
    <label htmlFor={id}>{label}</label>
    <div className="stepper">
      <button type="button" className="step-button" disabled={disabled} onClick={() => adjust(-1)} aria-label={`Decrease ${name}`}>−</button>
      <input id={id} type="text" inputMode={name === 'reps' ? 'numeric' : 'decimal'} autoComplete="off" value={value} disabled={disabled}
        onChange={(e) => onChange(e.target.value)} placeholder="—" />
      <button type="button" className="step-button" disabled={disabled} onClick={() => adjust(1)} aria-label={`Increase ${name}`}>+</button>
    </div>
  </div>;
}

export function SetForm({ type, unit, initial, label, onSave }: {
  type: ExerciseType; unit: Unit; initial: SetDraft; label: string;
  onSave: (weightKg: number | undefined, reps: number) => Promise<SetDraft | void>;
}) {
  const [draft, setDraft] = useState(initial);
  const dirty = useRef(false);
  const action = useAction();
  useEffect(() => {
    if (!dirty.current) setDraft({ weight: initial.weight, reps: initial.reps });
  }, [initial.weight, initial.reps]);
  function change(next: SetDraft) { dirty.current = true; setDraft(next); }
  return <form className="set-form" onSubmit={(e) => {
    e.preventDefault();
    void action.run(async () => {
      const weight = parseDecimal(draft.weight);
      const reps = parseDecimal(draft.reps);
      if (reps === null || !Number.isInteger(reps) || reps < 1) throw new Error('Enter positive whole reps.');
      if (weight === null && (type === 'weighted' || draft.weight.trim() !== '')) throw new Error('Enter a valid weight using a comma or dot.');
      const next = await onSave(weight === null ? undefined : toKg(weight, unit), reps);
      dirty.current = false;
      if (next) setDraft(next);
    });
  }}>
    <NumberField label={type === 'bodyweight' ? `Added weight (${unit}, optional)` : `Weight (${unit})`} name="weight" value={draft.weight}
      onChange={(weight) => change({ ...draft, weight })} step={unit === 'kg' ? 2.5 : 5} min={0} disabled={action.busy} />
    <NumberField label="Reps" name="reps" value={draft.reps} onChange={(reps) => change({ ...draft, reps })} step={1} min={1} disabled={action.busy} />
    <ActionError error={action.error} />
    <button type="submit" className="primary full-width" disabled={action.busy}>{action.busy ? 'Saving…' : label}</button>
  </form>;
}
