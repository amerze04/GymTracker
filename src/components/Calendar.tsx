import { useState } from 'react';
import { addMonths, dateLabel, monthGrid, startOfMonth } from '../logic/dates';
import { Dialog } from './Dialog';

export function Calendar({ selected, today, logged, onSelect, onClose }: {
  selected: string; today: string; logged: Set<string>; onSelect: (date: string) => void; onClose: () => void;
}) {
  const [month, setMonth] = useState(startOfMonth(selected));
  return <Dialog title="Calendar" onClose={onClose} className="calendar-dialog">
    <div className="month-navigation"><button type="button" className="icon-button" aria-label="Previous month" onClick={() => setMonth(addMonths(month, -1))}>‹</button>
      <h3 aria-live="polite">{dateLabel(month, { month: 'long', year: 'numeric' })}</h3>
      <button type="button" className="icon-button" aria-label="Next month" disabled={month >= startOfMonth(today)} onClick={() => setMonth(addMonths(month, 1))}>›</button>
    </div>
    <table className="calendar-table"><thead><tr>{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => <th scope="col" key={day}>{day}</th>)}</tr></thead>
      <tbody>{monthGrid(month).map((week) => <tr key={week[0]}>{week.map((day) => <td key={day}><button type="button" disabled={day > today}
        aria-label={`${day}${logged.has(day) ? ', logged workout' : ''}`} aria-pressed={day === selected} aria-current={day === today ? 'date' : undefined}
        className={day.slice(0, 7) !== month.slice(0, 7) ? 'outside-month' : ''} onClick={() => onSelect(day)}>
        <span>{Number(day.slice(8))}</span><span className={`calendar-dot${logged.has(day) ? ' logged' : ''}`} aria-hidden="true" />
      </button></td>)}</tr>)}</tbody>
    </table>
    <p className="small calendar-legend"><span className="legend-dot" aria-hidden="true" /> Days with logged sets</p>
    <button type="button" className="secondary full-width" onClick={() => onSelect(today)}>Go to today</button>
  </Dialog>;
}
