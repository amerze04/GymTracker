import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useRef, useState, type TouchEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { db } from '../../db/database';
import { getDay, getSessions, loggedDates } from '../../db/workouts';
import { addDays, dateLabel, isLocalDate } from '../../logic/dates';
import { swipeDirection } from '../../logic/navigation';
import { recordSetIds } from '../../logic/records';
import { setWeightLabel } from '../../logic/units';
import { Message, PageHeader } from '../../components/PageHeader';
import { Calendar } from '../../components/Calendar';
import { useToday } from '../../components/useToday';
import { AppMenu } from '../../components/AppMenu';
import { CopyWorkoutDialog } from './CopyWorkoutDialog';

export default function DayScreen() {
  const routeDate = useParams().date;
  const today = useToday();
  const navigate = useNavigate();
  useEffect(() => {
    if (routeDate === today) void navigate('/', { replace: true });
  }, [routeDate, today, navigate]);
  const date = routeDate ?? today;
  if (!isLocalDate(date) || date > today) return <main className="app-shell"><PageHeader title="Choose a valid day" backTo="/" /></main>;
  return <DayContent key={date} date={date} today={today} />;
}

function DayContent({ date, today }: { date: string; today: string }) {
  const navigate = useNavigate();
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [copyOpen, setCopyOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const touch = useRef<{ x: number; y: number; id: number } | null>(null);
  const dots = useLiveQuery(() => loggedDates());
  function goTo(next: string) {
    if (next > today) return;
    setCalendarOpen(false);
    void navigate(next === today ? '/' : `/day/${next}`);
  }
  function touchStart(event: TouchEvent<HTMLElement>) {
    const point = event.touches[0];
    if (!point || event.touches.length !== 1 || (event.target instanceof Element && event.target.closest('button,input,select,textarea,dialog'))) {
      touch.current = null; return;
    }
    touch.current = { x: point.clientX, y: point.clientY, id: point.identifier };
  }
  function touchEnd(event: TouchEvent<HTMLElement>) {
    const start = touch.current;
    touch.current = null;
    const point = event.changedTouches[0];
    if (!start || !point || point.identifier !== start.id) return;
    const direction = swipeDirection(start, { x: point.clientX, y: point.clientY });
    if (direction !== null) { event.preventDefault(); goTo(addDays(date, direction)); }
  }
  const data = useLiveQuery(async () => {
    const cards = await getDay(date);
    const settings = await db.settings.get('preferences');
    const records = await Promise.all(cards.map(async (card) => recordSetIds(card.exercise.type, await getSessions(card.exercise.id))));
    return { cards, unit: settings?.unit ?? 'kg', records };
  }, [date]);
  return <main className="app-shell day-screen" onTouchStart={touchStart} onTouchEnd={touchEnd} onTouchCancel={() => { touch.current = null; }}>
    <PageHeader title="Gym Tracker"><button type="button" className="icon-button" aria-label="Open calendar" onClick={() => setCalendarOpen(true)}>▦</button><AppMenu /></PageHeader>
    <div className="day-heading">
      <div className="date-navigation">
        <button type="button" className="icon-button" aria-label="Previous day" onClick={() => goTo(addDays(date, -1))}>‹</button>
        <div><p className="eyebrow">{date === today ? 'TODAY' : date.slice(0, 4)}</p><h2 aria-live="polite" data-testid="selected-date" data-date={date}>{dateLabel(date)}</h2></div>
        <button type="button" className="icon-button" aria-label="Next day" disabled={date >= today} onClick={() => goTo(addDays(date, 1))}>›</button>
      </div>
      <button type="button" className="text-button today-button" disabled={date === today} onClick={() => goTo(today)}>Today</button>
    </div>
    {notice && <Message>{notice}</Message>}
    {!data ? <Message>Loading workout…</Message> : <>
      {data.cards.length === 0 && <section className="empty-state"><button type="button" className="empty-symbol" aria-label="Add exercise to this day" onClick={() => { void navigate(`/pick/${date}`); }}><span aria-hidden="true">＋</span></button><h2>A fresh page.</h2><p>Add an exercise to start your workout.</p></section>}
      <div className="workout-cards">{data.cards.map((card, index) => <Link className="workout-card" key={card.dayExercise.id} to={`/day/${date}/exercise/${card.exercise.id}`}>
        <header><div><span className="eyebrow">{card.exercise.category}</span><h3>{card.exercise.name}</h3></div><span aria-hidden="true">›</span></header>
        {card.sets.length ? <div className="card-sets">{card.sets.map((set, setIndex) => <div className="set-row" key={set.id}>
          <span className="set-number">{setIndex + 1}</span><strong>{setWeightLabel(set.weightKg, data.unit, card.exercise.type === 'bodyweight')}</strong><span>{set.reps} reps</span>
          <span className="record-mark">{data.records[index]?.has(set.id) && <span aria-label="Record">★</span>}</span>
        </div>)}</div> : <p className="card-empty">No sets yet · Tap to track</p>}
      </Link>)}</div>
    </>}
    <div className="bottom-actions"><Link className="primary button-link full-width" to={`/pick/${date}`}>＋ Add exercise</Link>
      <button type="button" className="text-button full-width" onClick={() => setCopyOpen(true)}>Copy previous workout</button>
    </div>
    {calendarOpen && <Calendar selected={date} today={today} logged={dots ?? new Set()} onClose={() => setCalendarOpen(false)} onSelect={goTo} />}
    {copyOpen && <CopyWorkoutDialog date={date} onClose={() => setCopyOpen(false)} onCopied={(count) => {
      setCopyOpen(false); setNotice(count ? `Copied ${count} ${count === 1 ? 'exercise' : 'exercises'}. No sets were copied.` : 'No exercises added. They are already on this day or archived.');
    }} />}
  </main>;
}
