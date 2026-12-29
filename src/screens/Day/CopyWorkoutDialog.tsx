import { useLiveQuery } from 'dexie-react-hooks';
import { copyWorkout, earlierWorkouts } from '../../db/workouts';
import { dateLabel } from '../../logic/dates';
import { Dialog } from '../../components/Dialog';
import { ActionError, Message } from '../../components/PageHeader';
import { useAction } from '../../components/useAction';

export function CopyWorkoutDialog({ date, onClose, onCopied }: { date: string; onClose: () => void; onCopied: (count: number) => void }) {
  const days = useLiveQuery(() => earlierWorkouts(date), [date]);
  const action = useAction();
  return <Dialog title="Copy previous workout" onClose={() => { if (!action.busy) onClose(); }}>
    <p className="small">Choose an earlier day. Only exercises are copied, without sets. Existing exercises stay as they are; archived exercises are skipped.</p>
    <ActionError error={action.error} />
    {!days ? <Message>Loading earlier workouts…</Message> : days.length === 0 ? <Message>No earlier workouts to copy yet.</Message>
      : <ul className="exercise-list">{days.map((day) => <li key={day.date}><button type="button" disabled={action.busy} onClick={() => {
        void action.run(async () => { onCopied(await copyWorkout(day.date, date)); });
      }}><span><strong>{dateLabel(day.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</strong><small>{day.exercises} {day.exercises === 1 ? 'exercise' : 'exercises'}</small></span><span aria-hidden="true">＋</span></button></li>)}</ul>}
  </Dialog>;
}
