import { Link } from 'react-router-dom';
import type { Exercise, Session, Unit } from '../../db/types';
import { dateLabel, localDate } from '../../logic/dates';
import { recordSetIds } from '../../logic/records';
import { SessionSets } from '../../components/SessionSets';
import { Message } from '../../components/PageHeader';

export function ExerciseHistory({ exercise, sessions, unit, onOpen }: { exercise: Exercise; sessions: Session[]; unit: Unit; onOpen: () => void }) {
  const rows = sessions.filter((s) => s.sets.length && s.date <= localDate()).sort((a, b) => b.date.localeCompare(a.date));
  const records = recordSetIds(exercise.type, sessions);
  return rows.length === 0 ? <Message>No sessions logged yet.</Message> : <div className="history-list">{rows.map((session) => <section className="panel" key={session.date}>
    <Link className="session-date" onClick={onOpen} to={`/day/${session.date}/exercise/${exercise.id}`}>{dateLabel(session.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</Link>
    <SessionSets sets={session.sets} type={exercise.type} unit={unit} records={records} />
  </section>)}</div>;
}
