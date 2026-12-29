import { lazy, Suspense, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/database';
import type { BodyWeightEntry, Unit } from '../../db/types';
import { saveBodyWeight } from '../../db/bodyWeight';
import { dateLabel } from '../../logic/dates';
import { RANGES, rangeStart, type ProgressRange } from '../../logic/progress';
import { fromKg, inputWeight, parseDecimal, toKg } from '../../logic/units';
import { ConfirmDialog, Dialog } from '../../components/Dialog';
import { ActionError, Message, PageHeader } from '../../components/PageHeader';
import { useAction } from '../../components/useAction';
import { useToday } from '../../components/useToday';

const TrendChart = lazy(() => import('../../components/TrendChart'));

export default function BodyWeightScreen() {
  const today = useToday();
  const [range, setRange] = useState<ProgressRange>('All');
  const [editing, setEditing] = useState<BodyWeightEntry | null | undefined>(undefined);
  const data = useLiveQuery(async () => ({ entries: await db.bodyWeights.orderBy('date').reverse().toArray(), unit: (await db.settings.get('preferences'))?.unit ?? 'kg' }));
  const start = rangeStart(today, range);
  const points = data?.entries.filter((row) => row.date <= today && (!start || row.date >= start)).reverse()
    .map((row) => ({ date: row.date, value: fromKg(row.weightKg, data.unit) })) ?? [];
  return <main className="app-shell">
    <PageHeader title="Body weight" backTo="/" />
    <p className="screen-subtitle">Your own record, whenever you choose.</p>
    <button type="button" className="primary full-width" disabled={!data} onClick={() => setEditing(null)}>＋ Add entry</button>
    {!data ? <Message>Loading body weight…</Message> : <>
      <div className="range-control body-weight-ranges" aria-label="Body weight range">{RANGES.map((value) => <button type="button" key={value} aria-pressed={range === value} onClick={() => setRange(value)}>{value}</button>)}</div>
      {points.length > 0 ? <section className="panel"><h2 className="section-title">Body weight <span className="muted">({data.unit})</span></h2>
        <Suspense fallback={<Message>Loading chart…</Message>}><TrendChart points={points} label="Body weight" unit={data.unit} onSelect={(date) => setEditing(data.entries.find((row) => row.date === date))} /></Suspense>
        <p className="small muted">Tap a point or entry to edit it.</p>
      </section> : <Message>{data.entries.length ? 'No entries in this range.' : 'No body weight entries yet.'}</Message>}
      <ul className="exercise-list">{data.entries.map((entry) => <li key={entry.date}><button type="button" aria-label={`Edit body weight ${entry.date}`} onClick={() => setEditing(entry)}>
        <span>{dateLabel(entry.date, { day: 'numeric', month: 'short', year: 'numeric' })}</span><strong>{inputWeight(entry.weightKg, data.unit)} {data.unit}</strong>
      </button></li>)}</ul>
      {editing !== undefined && <WeightEditor key={`${editing?.date ?? 'new'}-${data.unit}`} entry={editing} unit={data.unit} today={today} onClose={() => setEditing(undefined)} />}
    </>}
  </main>;
}

function WeightEditor({ entry, unit, today, onClose }: { entry: BodyWeightEntry | null; unit: Unit; today: string; onClose: () => void }) {
  const [date, setDate] = useState(entry?.date ?? today);
  const [weight, setWeight] = useState(entry ? inputWeight(entry.weightKg, unit) : '');
  const [deleting, setDeleting] = useState(false);
  const action = useAction();
  return <Dialog title={entry ? 'Edit body weight' : 'Add body weight'} onClose={() => { if (!action.busy) onClose(); }}>
    <form className="stacked-form" onSubmit={(e) => { e.preventDefault(); void action.run(async () => {
      const value = parseDecimal(weight);
      if (value === null) throw new Error('Enter a weight using a comma or dot.');
      const weightKg = entry && weight === inputWeight(entry.weightKg, unit) ? entry.weightKg : toKg(value, unit);
      await saveBodyWeight(date, weightKg, entry?.date); onClose();
    }); }}>
      <label>Date<input type="date" value={date} max={today} min="1000-01-01" required disabled={action.busy} onChange={(e) => setDate(e.target.value)} /></label>
      <label>Body weight ({unit})<input type="text" inputMode="decimal" autoComplete="off" value={weight} disabled={action.busy} onChange={(e) => setWeight(e.target.value)} /></label>
      <ActionError error={action.error} /><button type="submit" className="primary" disabled={action.busy}>{action.busy ? 'Saving…' : 'Save entry'}</button>
    </form>
    {entry && <button type="button" className="danger-text full-width" disabled={action.busy} onClick={() => setDeleting(true)}>Delete entry</button>}
    {deleting && entry && <ConfirmDialog title="Delete this entry?" description="This body weight entry will be removed." busy={action.busy} error={action.error}
      onCancel={() => setDeleting(false)} onConfirm={() => { void action.run(async () => { await db.bodyWeights.delete(entry.date); onClose(); }); }} />}
  </Dialog>;
}
