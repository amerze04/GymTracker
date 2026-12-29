import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { ChartPoint } from '../logic/progress';
import { dateLabel } from '../logic/dates';

function Point({ cx, cy, payload, onSelect, unit }: { cx?: number; cy?: number; payload?: ChartPoint; onSelect: (date: string) => void; unit: string }) {
  if (cx === undefined || cy === undefined || !payload) return null;
  return <g role="button" tabIndex={0} aria-label={`${payload.date}: ${Number(payload.value.toFixed(2))} ${unit}`}
    onClick={(e) => { e.stopPropagation(); onSelect(payload.date); }} onKeyDown={(e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(payload.date); }
    }} className="chart-point">
    <circle cx={cx} cy={cy} r={14} fill="transparent" />
    <circle cx={cx} cy={cy} r={4} fill="var(--accent)" stroke="var(--surface)" strokeWidth={2} />
  </g>;
}

export default function TrendChart({ points, unit, label, onSelect }: { points: ChartPoint[]; unit: string; label: string; onSelect: (date: string) => void }) {
  return <div className="trend-chart" role="group" aria-label={`${label} over time. Session values are also listed below.`}>
    <ResponsiveContainer width="100%" height={250} minWidth={0} initialDimension={{ width: 320, height: 250 }}>
      <LineChart data={points} margin={{ top: 18, right: 18, bottom: 4, left: 0 }} accessibilityLayer>
        <CartesianGrid stroke="var(--border)" vertical={false} />
        <XAxis dataKey="date" tickFormatter={(date: string) => dateLabel(date, { month: 'short', day: 'numeric' })} tick={{ fill: 'var(--muted)', fontSize: 11 }} minTickGap={24} />
        <YAxis width={52} tickFormatter={(value: number) => String(Number(value.toFixed(1)))} tick={{ fill: 'var(--muted)', fontSize: 11 }} domain={['auto', 'auto']} />
        <Tooltip labelFormatter={(date) => dateLabel(String(date), { day: 'numeric', month: 'short', year: 'numeric' })}
          formatter={(value) => [`${Number(Number(value).toFixed(2))} ${unit}`, label]} contentStyle={{ background: 'var(--surface)', borderColor: 'var(--border)', borderRadius: 12, color: 'var(--muted)' }} />
        <Line type="linear" dataKey="value" name={label} stroke="var(--accent)" strokeWidth={2} isAnimationActive={false}
          dot={<Point onSelect={onSelect} unit={unit} />} activeDot={<Point onSelect={onSelect} unit={unit} />} />
      </LineChart>
    </ResponsiveContainer>
  </div>;
}
