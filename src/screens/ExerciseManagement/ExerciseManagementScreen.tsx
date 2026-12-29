import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router-dom';
import { db } from '../../db/database';
import { Message, PageHeader } from '../../components/PageHeader';

export default function ExerciseManagementScreen() {
  const exercises = useLiveQuery(async () => (await db.exercises.orderBy('name').toArray()).filter((e) => e.isCustom));
  return <main className="app-shell">
    <PageHeader title="Custom exercises" backTo="/" />
    <p className="screen-subtitle">Make the notebook your own.</p>
    <Link className="primary button-link full-width" to="/exercises/new">＋ Create exercise</Link>
    {!exercises ? <Message>Loading exercises…</Message> : exercises.length === 0 ? <Message>No custom exercises yet. The built-in catalog is available in Add exercise.</Message>
      : <ul className="exercise-list">{exercises.map((e) => <li key={e.id}><Link to={`/exercises/${e.id}/edit`}><span><strong>{e.name}</strong><small>{e.category}{e.isArchived ? ' · Archived' : ''}</small></span><span aria-hidden="true">›</span></Link></li>)}</ul>}
  </main>;
}
