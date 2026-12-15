import type { WeeklyData } from './models.ts';

/** Observed attendance/student/week JSON contract. Bundled explicitly, never stringified by Hermes. */
export function parseWeeklyTimetable(value: unknown, weekStart: string): WeeklyData {
  const fail = (): never => { throw new Error('UNSUPPORTED_MARKUP'); };
  const day = (date: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return fail();
    const time = Date.parse(`${date}T00:00:00Z`);
    if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== date) return fail();
    return time;
  };
  const start = day(weekStart);
  if (new Date(start).getUTCDay() !== 1 || !Array.isArray(value) || value.length > 1000) return fail();
  const text = (value: unknown, maximum: number, required = false): string => {
    if (typeof value !== 'string' || value.length > maximum || (required && !value.trim())) return fail();
    return value.trim();
  };
  const clock = (value: unknown) => {
    const time = text(value, 8, true);
    if (!/^([01]\d|2[0-3]):[0-5]\d:[0-5]\d$/.test(time)) return fail();
    return time;
  };
  return { kind: 'week', weekStart, lessons: value.map(row => {
    if (!row || typeof row !== 'object' || typeof row.isRemote !== 'boolean') return fail();
    const rawDate = text(row.date, 19, true);
    if (!/^\d{4}-\d{2}-\d{2}T00:00:00$/.test(rawDate)) return fail();
    const date = rawDate.slice(0, 10);
    const time = day(date);
    const from = clock(row.startTime);
    const to = clock(row.endTime);
    if (time < start || time >= start + 7 * 86400000 || to <= from) return fail();
    return { date, course: text(row.subjectName, 1000, true), code: text(row.subjectCode, 100),
      start: from, end: to, room: text(row.room, 500), group: text(row.groupName, 500), classType: text(row.classType, 200), remote: row.isRemote };
  }) };
}
