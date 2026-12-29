import { useId, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { db } from '../../db/database';
import type { Exercise, Session, Unit, WorkoutSet } from '../../db/types';
import { getSessions, removeDayExercise, saveNote, saveSet } from '../../db/workouts';
import { dateLabel, isLocalDate, localDate } from '../../logic/dates';
import { lastSession, prefill } from '../../logic/prefill';
import { recordSetIds } from '../../logic/records';
import { setWeightLabel } from '../../logic/units';
import { ConfirmDialog, Dialog } from '../../components/Dialog';
import { ActionError, Message, PageHeader } from '../../components/PageHeader';
import { draftFromSet, SetForm } from '../../components/SetForm';
import { useAction } from '../../components/useAction';
import { ExerciseHistory } from './ExerciseHistory';
import { ExerciseProgress } from './ExerciseProgress';

const TABS = ['Track', 'History', 'Progress'] as const;

export default function ExerciseScreen() {
  const { date = '', exerciseId = '' } = useParams();
  const id = Number(exerciseId);
  const valid = isLocalDate(date) && date <= localDate() && Number.isSafeInteger(id) && id > 0;
  const data = useLiveQuery(async () => {
    if (!valid) return null;
    const exercise = await db.exercises.get(id);
    const settings = await db.settings.get('preferences');
    return exercise ? { exercise, sessions: await getSessions(id), unit: settings?.unit ?? 'kg' } : null;
  }, [date, id, valid]);
  if (data === undefined) return <main className="app-shell"><Message>Loading exercise…</Message></main>;
  if (!data) return <main className="app-shell"><PageHeader title="Exercise not found" backTo="/" /><p>Choose an exercise from your workout.</p></main>;
  return <Track key={`${date}-${id}-${data.unit}`} date={date} {...data} />;
}

function Track({ date, exercise, sessions, unit }: { date: string; exercise: Exercise; sessions: Session[]; unit: Unit }) {
  const navigate = useNavigate();
  const current = sessions.find((s) => s.date === date);
  const previous = lastSession(sessions, date);
  const records = recordSetIds(exercise.type, sessions);
  const [editing, setEditing] = useState<WorkoutSet | null>(null);
  const [noteOpen, setNoteOpen] = useState(false);
  const [removeOpen, setRemoveOpen] = useState(false);
  const action = useAction();
  const [tab, setTab] = useState<typeof TABS[number]>('Track');
  const tabId = useId();
  const back = `/day/${date}`;
  return <main className="app-shell">
    <PageHeader title={exercise.name} backTo={back} />
    <p className="screen-subtitle">{dateLabel(date)} · {exercise.category}{exercise.isArchived ? ' · Archived' : ''}</p>
    <div className="tab-bar" role="tablist" aria-label="Exercise views">{TABS.map((name, index) => <button type="button" key={name}
      id={`${tabId}-${name}`} role="tab" aria-selected={tab === name} tabIndex={tab === name ? 0 : -1} aria-controls={`${tabId}-${name}-panel`}
      onClick={() => setTab(name)} onKeyDown={(event) => {
        const next = event.key === 'ArrowRight' ? (index + 1) % 3 : event.key === 'ArrowLeft' ? (index + 2) % 3 : event.key === 'Home' ? 0 : event.key === 'End' ? 2 : null;
        if (next !== null) { event.preventDefault(); setTab(TABS[next]!); document.getElementById(`${tabId}-${TABS[next]}`)?.focus(); }
      }}>{name}</button>)}</div>
    <div role="tabpanel" id={`${tabId}-Track-panel`} aria-labelledby={`${tabId}-Track`} hidden={tab !== 'Track'}>
    <div className="note-row"><p>{exercise.note || 'No exercise note'}</p><button type="button" className="text-button" onClick={() => setNoteOpen(true)}>Edit note</button></div>
    {current ? <>
      <section className="panel"><h2 className="section-title">Track</h2><SetForm key={current.dayExerciseId} type={exercise.type} unit={unit}
        initial={draftFromSet(prefill(sessions, date), unit)} label="Add set" onSave={async (weightKg, reps) => {
          await saveSet(current.dayExerciseId, weightKg, reps);
          return draftFromSet(prefill(await getSessions(exercise.id), date), unit);
        }} /></section>
      <section className="panel"><h2 className="section-title">This session <span className="muted">· {current.sets.length} sets</span></h2>
        {current.sets.length === 0 && <p className="muted">Your sets will appear here.</p>}
        {current.sets.map((set, index) => <button type="button" className="set-row editable-set" key={set.id} onClick={() => setEditing(set)} aria-label={`Edit set ${index + 1}`}>
          <span className="set-number">{index + 1}</span><strong>{setWeightLabel(set.weightKg, unit, exercise.type === 'bodyweight')}</strong><span>{set.reps} reps</span>
          <span className="record-mark">{records.has(set.id) ? <span aria-label="Record">★</span> : <span aria-hidden="true">›</span>}</span>
        </button>)}
      </section>
    </> : <Message>This exercise is not on this day. Go back to add it from the picker.</Message>}
    <section className="panel comparison"><h2 className="section-title">Last session</h2>
      {previous ? <><Link className="session-date" to={`/day/${previous.date}/exercise/${exercise.id}`}>{dateLabel(previous.date)}</Link>
        {previous.sets.map((set, index) => <div className="set-row" key={set.id}><span className="set-number">{index + 1}</span><strong>{setWeightLabel(set.weightKg, unit, exercise.type === 'bodyweight')}</strong><span>{set.reps} reps</span><span /></div>)}
      </> : <p className="muted">No earlier session yet.</p>}
    </section>
    {exercise.isCustom && <Link className="text-button full-width" to={`/exercises/${exercise.id}/edit?return=${encodeURIComponent(`/day/${date}/exercise/${exercise.id}`)}`}>Edit exercise details</Link>}
    {current && <button type="button" className="danger-text full-width" disabled={action.busy} onClick={() => setRemoveOpen(true)}>Remove exercise from day</button>}
    <ActionError error={action.error} />
    </div>
    {tab === 'History' && <div role="tabpanel" id={`${tabId}-History-panel`} aria-labelledby={`${tabId}-History`}><ExerciseHistory exercise={exercise} sessions={sessions} unit={unit} onOpen={() => setTab('Track')} /></div>}
    {tab === 'Progress' && <div role="tabpanel" id={`${tabId}-Progress-panel`} aria-labelledby={`${tabId}-Progress`}><ExerciseProgress exercise={exercise} sessions={sessions} unit={unit} date={date} onOpen={() => setTab('Track')} /></div>}
    {noteOpen && <NoteEditor exercise={exercise} onClose={() => setNoteOpen(false)} />}
    {editing && <EditSet set={editing} type={exercise.type} unit={unit} onClose={() => setEditing(null)} />}
    {removeOpen && current && <ConfirmDialog title="Remove exercise?" description="This removes the exercise and all its sets from this day. Other days and the exercise catalog are kept."
      confirmLabel="Remove" busy={action.busy} error={action.error} onCancel={() => setRemoveOpen(false)} onConfirm={() => { void action.run(async () => { await removeDayExercise(current.dayExerciseId); navigate(back, { replace: true }); }); }} />}
  </main>;
}

function NoteEditor({ exercise, onClose }: { exercise: Exercise; onClose: () => void }) {
  const [note, setNote] = useState(exercise.note);
  const action = useAction();
  return <Dialog title="Exercise note" onClose={() => { if (!action.busy) onClose(); }}><form onSubmit={(e) => {
    e.preventDefault(); void action.run(async () => { await saveNote(exercise.id, note); onClose(); });
  }}><label className="field-label" htmlFor="exercise-note">Seat height, bench angle, or a reminder</label>
    <textarea id="exercise-note" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} rows={4} disabled={action.busy} />
    <ActionError error={action.error} /><button className="primary full-width" disabled={action.busy}>Save note</button>
  </form></Dialog>;
}

function EditSet({ set, type, unit, onClose }: { set: WorkoutSet; type: Exercise['type']; unit: Unit; onClose: () => void }) {
  const [deleting, setDeleting] = useState(false);
  const action = useAction();
  return <Dialog title="Edit set" onClose={() => { if (!action.busy) onClose(); }}>
    <SetForm type={type} unit={unit} initial={draftFromSet(set, unit)} label="Save changes" onSave={async (weightKg, reps) => { await saveSet(set.dayExerciseId, weightKg, reps, set.id); onClose(); }} />
    <button type="button" className="danger-text full-width" disabled={action.busy} onClick={() => setDeleting(true)}>Delete set</button>
    <ActionError error={action.error} />
    {deleting && <ConfirmDialog title="Delete this set?" description="This set will be removed from the session. Records will be recalculated." busy={action.busy} error={action.error}
      onCancel={() => setDeleting(false)} onConfirm={() => { void action.run(async () => { await db.sets.delete(set.id); onClose(); }); }} />}
  </Dialog>;
}
