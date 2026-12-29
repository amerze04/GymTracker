import { useLiveQuery } from 'dexie-react-hooks';
import { Link, useParams } from 'react-router-dom';
import { db } from '../../db/database';
import { getDay, getSessions } from '../../db/workouts';
import { dateLabel, isLocalDate, localDate } from '../../logic/dates';
import { recordSetIds } from '../../logic/records';
import { setWeightLabel } from '../../logic/units';
import { Message, PageHeader } from '../../components/PageHeader';

export default function DayScreen() {
  const date = useParams().date ?? localDate();
  if (!isLocalDate(date) || date > localDate()) return <main className="app-shell"><PageHeader title="Choose a valid day" backTo="/" /></main>;
  return <DayContent key={date} date={date} />;
}

function DayContent({ date }: { date: string }) {
  const data = useLiveQuery(async () => {
    const cards = await getDay(date);
    const settings = await db.settings.get('preferences');
    const records = await Promise.all(cards.map(async (card) => recordSetIds(card.exercise.type, await getSessions(card.exercise.id))));
    return { cards, unit: settings?.unit ?? 'kg', records };
  }, [date]);
  return <main className="app-shell">
    <PageHeader title="Gym Tracker"><Link className="text-button" to="/exercises">Exercises</Link></PageHeader>
    <div className="day-heading"><p className="eyebrow">{date === localDate() ? 'TODAY' : 'WORKOUT'}</p><h2>{dateLabel(date)}</h2></div>
    {!data ? <Message>Loading workout…</Message> : <>
      {data.cards.length === 0 && <section className="empty-state"><span aria-hidden="true" className="empty-symbol">＋</span><h2>A fresh page.</h2><p>Add an exercise to start your workout.</p></section>}
      <div className="workout-cards">{data.cards.map((card, index) => <Link className="workout-card" key={card.dayExercise.id} to={`/day/${date}/exercise/${card.exercise.id}`}>
        <header><div><span className="eyebrow">{card.exercise.category}</span><h3>{card.exercise.name}</h3></div><span aria-hidden="true">›</span></header>
        {card.sets.length ? <div className="card-sets">{card.sets.map((set, setIndex) => <div className="set-row" key={set.id}>
          <span className="set-number">{setIndex + 1}</span><strong>{setWeightLabel(set.weightKg, data.unit, card.exercise.type === 'bodyweight')}</strong><span>{set.reps} reps</span>
          <span className="record-mark">{data.records[index]?.has(set.id) && <span aria-label="Record">★</span>}</span>
        </div>)}</div> : <p className="card-empty">No sets yet · Tap to track</p>}
      </Link>)}</div>
    </>}
    <div className="bottom-actions"><Link className="primary button-link full-width" to={`/pick/${date}`}>＋ Add exercise</Link></div>
  </main>;
}
