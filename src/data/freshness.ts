import type { Resource } from './models.ts';
import { scheduleDate } from './scheduleDate.ts';

type Freshness = { data: unknown | null; loading: boolean; updatedAt: number | null };

/** Refresh visited views on return, but avoid unseen resources and rapid foreground loops. */
export function resourcesToRevalidate(resources: Record<Exclude<Resource, 'week'>, Freshness> & { week?: Freshness }, now: number): Resource[] {
  return (['dashboard', 'grades', 'announcements', 'week'] as const).filter(resource => {
    const state = resources[resource];
    if (!state) return false;
    if (state.loading || (resource !== 'dashboard' && state.data === null)) return false;
    return state.updatedAt === null || now - state.updatedAt >= 60000 || scheduleDate(state.updatedAt, now).stale;
  });
}

export function formatUpdatedTime(time: number, locale: string, now = Date.now()): string {
  return new Intl.DateTimeFormat(locale, {
    ...(scheduleDate(time, now).stale ? { day: 'numeric', month: 'short', year: 'numeric' } as const : {}),
    hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Warsaw',
  }).format(time);
}
