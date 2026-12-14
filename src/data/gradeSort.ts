import type { Grade } from './models.ts';

export type GradeSort = 'portal' | 'newest' | 'oldest' | 'course';

/** Only explicit supported dates are sortable. Unknown dates remain visible at the end. */
export function gradeDate(value: string): number | null {
  const polish = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(value.trim());
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!polish && !iso) return null;
  const [year, month, day] = polish ? [Number(polish[3]), Number(polish[2]), Number(polish[1])] : [Number(iso![1]), Number(iso![2]), Number(iso![3])];
  const time = Date.UTC(year, month - 1, day);
  const date = new Date(time);
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day ? time : null;
}

export function sortGrades<T extends { item: Grade }>(rows: readonly T[], order: GradeSort, locale: string): T[] {
  if (order === 'portal') return [...rows];
  return [...rows].sort((a, b) => {
    if (order === 'course') return a.item.course.localeCompare(b.item.course, locale, { sensitivity: 'base', numeric: true });
    const first = gradeDate(a.item.date);
    const second = gradeDate(b.item.date);
    if (first === null) return second === null ? 0 : 1;
    if (second === null) return -1;
    return order === 'newest' ? second - first : first - second;
  });
}
