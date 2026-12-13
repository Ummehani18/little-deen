/**
 * Dates are handled as local calendar days written `YYYY-MM-DD`. A day starts and ends at
 * local midnight on the device, so a streak follows the child's own day, not UTC.
 */
export type DateKey = string;

const PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

export function toDateKey(date: Date): DateKey {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function isDateKey(value: unknown): value is DateKey {
  if (typeof value !== 'string' || !PATTERN.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number) as [number, number, number];
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

/** Local midnight at the start of the given day. */
export function fromDateKey(key: DateKey): Date {
  const [year, month, day] = key.split('-').map(Number) as [number, number, number];
  return new Date(year, month - 1, day);
}

/** Adds whole calendar days. Uses date arithmetic, so daylight-saving changes are safe. */
export function addDays(key: DateKey, days: number): DateKey {
  const date = fromDateKey(key);
  date.setDate(date.getDate() + days);
  return toDateKey(date);
}

export type CalendarCell = { key: DateKey; inMonth: boolean };

/**
 * The weeks of a month for a calendar grid. Weeks start on Monday. Days from the neighbouring
 * months fill the first and last week and are marked `inMonth: false`.
 */
export function monthGrid(year: number, monthIndex: number): CalendarCell[][] {
  const first = new Date(year, monthIndex, 1);
  const offset = (first.getDay() + 6) % 7;
  const start = new Date(year, monthIndex, 1 - offset);
  const weeks: CalendarCell[][] = [];
  const cursor = new Date(start);
  for (let week = 0; week < 6; week++) {
    const row: CalendarCell[] = [];
    for (let day = 0; day < 7; day++) {
      row.push({ key: toDateKey(cursor), inMonth: cursor.getMonth() === monthIndex });
      cursor.setDate(cursor.getDate() + 1);
    }
    if (week >= 4 && row.every((cell) => !cell.inMonth)) break;
    weeks.push(row);
  }
  return weeks;
}
