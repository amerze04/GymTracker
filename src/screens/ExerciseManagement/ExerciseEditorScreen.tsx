import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { db } from '../../db/database';
import { CATEGORIES, type Category, type Exercise, type ExerciseType } from '../../db/types';
import { saveCustomExercise, setArchived } from '../../db/workouts';
import { ConfirmDialog } from '../../components/Dialog';
import { ActionError, Message, PageHeader } from '../../components/PageHeader';
import { useAction } from '../../components/useAction';

export default function ExerciseEditorScreen() {
  const { exerciseId } = useParams();
  const [params] = useSearchParams();
  const returnParam = params.get('return') ?? '/exercises';
  const backTo = returnParam.startsWith('/') && !returnParam.startsWith('//') ? returnParam : '/exercises';
  const id = exerciseId === undefined ? undefined : Number(exerciseId);
  const data = useLiveQuery(async () => id === undefined || !Number.isSafeInteger(id) || id < 1 ? null : (await db.exercises.get(id)) ?? null, [id]);
  if (data === undefined) return <main className="app-shell"><Message>Loading exercise…</Message></main>;
  if (id !== undefined && !data?.isCustom) return <main className="app-shell"><PageHeader title="Custom exercise not found" backTo={backTo} /></main>;
  return <Editor key={id ?? 'new'} exercise={data} backTo={backTo} />;
}

function Editor({ exercise, backTo }: { exercise: Exercise | null; backTo: string }) {
  const navigate = useNavigate();
  const [name, setName] = useState(exercise?.name ?? '');
  const [category, setCategory] = useState<Category>(exercise?.category ?? 'Chest');
  const [type, setType] = useState<ExerciseType>(exercise?.type ?? 'weighted');
  const [note, setNote] = useState(exercise?.note ?? '');
  const [archiveOpen, setArchiveOpen] = useState(false);
  const action = useAction();
  return <main className="app-shell">
    <PageHeader title={exercise ? 'Edit exercise' : 'Create exercise'} backTo={backTo} />
    <form className="panel stacked-form" onSubmit={(e) => { e.preventDefault(); void action.run(async () => {
      await saveCustomExercise({ name, category, type, note }, exercise?.id); navigate(backTo);
    }); }}>
      <label>Name<input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} required disabled={action.busy} /></label>
      <label>Category<select value={category} onChange={(e) => setCategory(e.target.value as Category)} disabled={action.busy}>{CATEGORIES.map((value) => <option key={value}>{value}</option>)}</select></label>
      <label>Type<select value={type} onChange={(e) => setType(e.target.value as ExerciseType)} disabled={action.busy}><option value="weighted">Weighted</option><option value="bodyweight">Bodyweight (optional added weight)</option></select></label>
      <label>Exercise note<textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={3} disabled={action.busy} /></label>
      <p className="muted small">Exercise type can be changed until the first set is logged.</p>
      <ActionError error={action.error} /><button type="submit" className="primary" disabled={action.busy}>{action.busy ? 'Saving…' : 'Save exercise'}</button>
    </form>
    {exercise && <button type="button" className="danger-text full-width" disabled={action.busy} onClick={() => {
      if (!exercise.isArchived) setArchiveOpen(true);
      else void action.run(async () => { await setArchived(exercise.id, false); navigate(backTo); });
    }}>{exercise.isArchived ? 'Restore exercise' : 'Archive exercise'}</button>}
    {archiveOpen && exercise && <ConfirmDialog title="Archive exercise?" description="It will be hidden from the picker. Your existing workouts and history will stay available."
      confirmLabel="Archive" busy={action.busy} error={action.error} onCancel={() => setArchiveOpen(false)} onConfirm={() => { void action.run(async () => { await setArchived(exercise.id, true); navigate(backTo); }); }} />}
  </main>;
}
