import type { Lesson } from './models.ts';
import { scheduleDate } from './scheduleDate.ts';

function clock(value: string): number | null {
  const match = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(value);
  if (!match) return null;
  const [hours, minutes, seconds] = [Number(match[1]), Number(match[2]), Number(match[3] ?? 0)];
  return hours < 24 && minutes < 60 && seconds < 60 ? hours * 3600 + minutes * 60 + seconds : null;
}

export function lessonTime(value: string): { start: number; end: number | null } | null {
  const parts = value.trim().split(/\s*[-–—]\s*/);
  if (parts.length > 2) return null;
  const start = clock(parts[0]);
  const end = parts.length === 2 ? clock(parts[1]) : null;
  if (start === null || (parts.length === 2 && (end === null || end <= start))) return null;
  return { start, end };
}

export type ClassFocus =
  | { kind: 'stale' | 'unknown' | 'empty' | 'no-later-starts' }
  | { kind: 'next'; lesson: Lesson; startsInMinutes: number }
  | { kind: 'current'; lessons: Lesson[] };

export function nextClass(lessons: readonly Lesson[], updatedAt: number | null, now: number): ClassFocus {
  if (updatedAt === null || scheduleDate(updatedAt, now).stale) return { kind: 'stale' };
  if (!lessons.length) return { kind: 'empty' };
  const timed = lessons.map(lesson => ({ lesson, time: lessonTime(lesson.time) }));
  if (timed.some(row => row.time === null)) return { kind: 'unknown' };
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Warsaw', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).formatToParts(now);
  const part = (type: string) => Number(parts.find(p => p.type === type)?.value);
  const current = part('hour') * 3600 + part('minute') * 60 + part('second');
  const active = timed.filter(row => row.time && row.time.end !== null && row.time.start <= current && current < row.time.end);
  if (active.length) return { kind: 'current', lessons: active.map(row => row.lesson) };
  const upcoming = timed.filter(row => row.time && row.time.start > current).sort((a, b) => a.time!.start - b.time!.start)[0];
  if (!upcoming) return { kind: 'no-later-starts' };
  return { kind: 'next', lesson: upcoming.lesson, startsInMinutes: Math.ceil((upcoming.time!.start - current) / 60) };
}
