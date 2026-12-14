import type { Announcement, Grade } from './models.ts';

/** Local matching only; never modify or translate the displayed university records. */
export function normalizeSearch(value: string): string {
  return value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/ł/g, 'l').trim();
}

export function matchesSearch(query: string, ...fields: string[]): boolean {
  const text = normalizeSearch(fields.join(' '));
  return normalizeSearch(query).split(/\s+/).every(word => text.includes(word));
}

/** Stable across refresh/reorder, while retaining indistinguishable duplicate rows. */
export function keyedRecords<T extends Grade | Announcement>(records: readonly T[]): { item: T; key: string }[] {
  const occurrences = new Map<string, number>();
  return records.map(item => {
    const identity = JSON.stringify(Object.entries(item).sort(([a], [b]) => a.localeCompare(b)));
    const occurrence = occurrences.get(identity) ?? 0;
    occurrences.set(identity, occurrence + 1);
    return { item, key: JSON.stringify([identity, occurrence]) };
  });
}
