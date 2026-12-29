export function localDate(date = new Date()): string {
  return `${String(date.getFullYear()).padStart(4, '0')}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function parseLocalDate(value: string): Date {
  if (!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) throw new Error('Choose a valid date.');
  const [year = 0, month = 0, day = 0] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day, 12);
  if (localDate(date) !== value) throw new Error('Choose a valid date.');
  return date;
}

export function isLocalDate(value: string): boolean {
  try { parseLocalDate(value); return true; } catch { return false; }
}

export function addDays(value: string, days: number): string {
  const date = parseLocalDate(value);
  date.setDate(date.getDate() + days);
  return localDate(date);
}

export function assertLogDate(value: string): void {
  parseLocalDate(value);
  if (value > localDate()) throw new Error('Choose today or an earlier day.');
}

export function dateLabel(value: string, options?: Intl.DateTimeFormatOptions): string {
  return parseLocalDate(value).toLocaleDateString(undefined, options ?? { weekday: 'long', month: 'short', day: 'numeric' });
}

export function millisecondsUntilMidnight(now = new Date()): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return Math.max(1, next.getTime() - now.getTime());
}
