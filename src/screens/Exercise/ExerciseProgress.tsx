import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Exercise, Session, Unit } from '../../db/types';
import { dateLabel } from '../../logic/dates';
import { METRICS, metricUnit, progressSeries, RANGES, type Metric, type ProgressRange } from '../../logic/progress';
import { Dialog } from '../../components/Dialog';
import { Message } from '../../components/PageHeader';
import { SessionSets } from '../../components/SessionSets';

const TrendChart = lazy(() => import('../../components/TrendChart'));

export function ExerciseProgress({ exercise, sessions, unit, date, onOpen }: { exercise: Exercise; sessions: Session[]; unit: Unit; date: string; onOpen: () => void }) {
  const [metric, setMetric] = useState<Metric>(exercise.type === 'weighted' ? 'oneRepMax' : 'mostReps');
  const [range, setRange] = useState<ProgressRange>('3M');
  const [selected, setSelected] = useState<string | null>(null);
  const choices = METRICS[exercise.type];
  const label = choices.find((m) => m.key === metric)?.label ?? '';
  const points = progressSeries(sessions, exercise.type, metric, range, date, unit);
  const valueUnit = metricUnit(metric, unit);
  const session = sessions.find((s) => s.date === selected);
  return <>
    <div className="segmented-control" aria-label="Progress metric">{choices.map((choice) => <button type="button" key={choice.key} aria-pressed={metric === choice.key} onClick={() => setMetric(choice.key)}>{choice.label}</button>)}</div>
    <div className="range-control" aria-label="Progress range">{RANGES.map((choice) => <button type="button" key={choice} aria-pressed={range === choice} onClick={() => setRange(choice)}>{choice}</button>)}</div>
    <section className="panel"><h2 className="section-title">{label} <span className="muted">({valueUnit})</span></h2>
      {points.length ? <><Suspense fallback={<Message>Loading chart…</Message>}><TrendChart points={points} unit={valueUnit} label={label} onSelect={setSelected} /></Suspense><p className="muted small">Tap a point to see the session.</p></> : <Message>No sessions in this range.</Message>}
      {metric === 'oneRepMax' && <p className="muted small">Epley estimate; a single rep equals the weight lifted.</p>}
    </section>
    {points.length > 0 && <details className="panel"><summary>Session values</summary><ul className="exercise-list">{[...points].reverse().map((point) => <li key={point.date}><button type="button" onClick={() => setSelected(point.date)}>
      <span>{dateLabel(point.date, { day: 'numeric', month: 'short', year: 'numeric' })}</span><strong>{Number(point.value.toFixed(2))} {valueUnit}</strong>
    </button></li>)}</ul></details>}
    {session && <Dialog title={dateLabel(session.date, { day: 'numeric', month: 'short', year: 'numeric' })} onClose={() => setSelected(null)}>
      <SessionSets sets={session.sets} type={exercise.type} unit={unit} />
      <Link className="primary button-link full-width" onClick={onOpen} to={`/day/${session.date}/exercise/${exercise.id}`}>Open session</Link>
    </Dialog>}
  </>;
}
