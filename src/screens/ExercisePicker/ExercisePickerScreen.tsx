import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { db } from '../../db/database';
import { CATEGORIES } from '../../db/types';
import { addExerciseToDay } from '../../db/workouts';
import { dateLabel, isLocalDate, localDate } from '../../logic/dates';
import { ActionError, Message, PageHeader } from '../../components/PageHeader';
import { useAction } from '../../components/useAction';

export default function ExercisePickerScreen() {
  const { date = '' } = useParams();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const action = useAction();
  const exercises = useLiveQuery(() => db.exercises.orderBy('name').toArray());
  if (!isLocalDate(date) || date > localDate()) return <main className="app-shell"><PageHeader title="Choose a valid day" backTo="/" /></main>;
  const filtered = exercises?.filter((e) => !e.isArchived && (category === 'All' || e.category === category) && e.name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()));
  return <main className="app-shell">
    <PageHeader title="Add exercise" backTo={`/day/${date}`} />
    <p className="screen-subtitle">{dateLabel(date)}</p>
    <label className="sr-only" htmlFor="exercise-search">Search exercises</label>
    <input id="exercise-search" type="search" placeholder="Search exercises" value={search} onChange={(e) => setSearch(e.target.value)} />
    <div className="category-chips" aria-label="Exercise categories">{['All', ...CATEGORIES].map((name) => <button type="button" key={name} aria-pressed={category === name} onClick={() => setCategory(name)}>{name}</button>)}</div>
    <ActionError error={action.error} />
    {!filtered ? <Message>Loading exercises…</Message> : <>
      {filtered.length === 0 && <Message>No matching exercises. Try another search or create your own.</Message>}
      <ul className="exercise-list">{filtered.map((exercise) => <li key={exercise.id}><button type="button" disabled={action.busy} onClick={() => {
        void action.run(async () => { await addExerciseToDay(date, exercise.id); navigate(`/day/${date}/exercise/${exercise.id}`); });
      }}><span><strong>{exercise.name}</strong><small>{exercise.category} · {exercise.type === 'bodyweight' ? 'Bodyweight' : 'Weighted'}</small></span><span aria-hidden="true">＋</span></button></li>)}</ul>
    </>}
    <Link className="secondary button-link full-width" to={`/exercises/new?return=${encodeURIComponent(`/pick/${date}`)}`}>Create custom exercise</Link>
  </main>;
}
