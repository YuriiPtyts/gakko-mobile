import { PORTAL_PARSER_SOURCE, WEEKLY_PARSER_SOURCE } from './parserSource.generated.ts';
import { isPortalUrl } from '../portal/policy.ts';
import type { DataByResource, Resource, ResourceData } from './models.ts';
import { safeBrowserUrl } from './browserLinks.ts';
import { isWeekStart } from './weekDates.ts';
import { parseWeeklyTimetable } from './parseWeeklyTimetable.ts';

const ROUTES = {
  dashboard: '/dashboard',
  grades: '/deanery/grades-history',
  announcements: '/edux/general-announcements',
  week: '/apiv2/api/attendance/student/week',
} as const;

export type ReadErrorCode = 'AUTH_REQUIRED' | 'SESSION_EXPIRED' | 'NETWORK' | 'PARSER_ERROR' | 'UNSUPPORTED_MARKUP' | 'HTTP_ERROR' | 'RESPONSE_TOO_LARGE' | 'TIMEOUT';
export class ReadError extends Error {
  code: ReadErrorCode;
  constructor(code: ReadErrorCode) { super(code); this.code = code; }
}

function validatedData(resource: Resource, data: unknown, weekStart?: string): ResourceData | null {
  if (!data || typeof data !== 'object' || !('kind' in data) || data.kind !== resource) return null;
  if (resource === 'week') {
    const record = data as Record<string, unknown>;
    if (!isWeekStart(weekStart) || record.weekStart !== weekStart || !Array.isArray(record.lessons) || record.lessons.length > 1000) return null;
    return parseWeeklyTimetable(record.lessons.map(row => {
      if (!row || typeof row !== 'object') throw new ReadError('UNSUPPORTED_MARKUP');
      return { date: `${row.date}T00:00:00`, subjectName: row.course, subjectCode: row.code, startTime: row.start, endTime: row.end,
        room: row.room, groupName: row.group, classType: row.classType, isRemote: row.remote };
    }), weekStart);
  }
  const field = resource === 'dashboard' ? 'schedule' : resource === 'grades' ? 'grades' : 'announcements';
  if (!(field in data)) return null;
  const rows = (data as Record<string, unknown>)[field];
  if (!Array.isArray(rows) || rows.length > 10000) return null;
  const keys = resource === 'dashboard' ? ['course', 'details', 'time'] : resource === 'grades'
    ? ['course', 'code', 'grade', 'assessment', 'hours', 'date', 'lecturer', 'semester'] : ['title', 'author', 'body'];
  const clean = [];
  for (const row of rows) {
    if (!row || typeof row !== 'object' || !keys.every(key => typeof row[key] === 'string' && row[key].length <= 100000)) return null;
    const record = Object.fromEntries(keys.map(key => [key, row[key]]));
    if (resource === 'announcements') {
      if (!Array.isArray(row.links) || row.links.length > 20) return null;
      const links = [];
      for (const link of row.links) {
        if (!link || typeof link.label !== 'string' || !link.label || link.label.length > 200 || typeof link.url !== 'string' || safeBrowserUrl(link.url) !== link.url) return null;
        links.push({ label: link.label, url: link.url });
      }
      record.links = links;
    }
    clean.push(record);
  }
  return { kind: resource, [field]: clean } as ResourceData;
}

export function readScript(resource: Resource, id: number, channel: string, weekStart?: string): string {
  if (!Object.hasOwn(ROUTES, resource)) throw new ReadError('UNSUPPORTED_MARKUP');
  if (resource === 'week' ? !isWeekStart(weekStart) : weekStart !== undefined) throw new ReadError('UNSUPPORTED_MARKUP');
  const path = resource === 'week' ? `${ROUTES.week}?weekStartDate=${weekStart}` : ROUTES[resource];
  return `void (async () => {
    if (!['https://gakko.pjwstk.edu.pl','https://gakko.pja.edu.pl'].includes(location.origin) || location.pathname !== '/dashboard') return;
    const channel = ${JSON.stringify(channel)};
    const id = ${id};
    const resource = ${JSON.stringify(resource)};
    const send = result => window.ReactNativeWebView?.postMessage(JSON.stringify({channel, id, resource, type:'response', ...result}));
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    let phase = 'request';
    try {
      const response = await fetch(${JSON.stringify(path)}, {
        method:'GET', credentials:'same-origin', redirect:'manual', cache:'no-store', signal:controller.signal
      });
      if (response.type === 'opaqueredirect' || response.status === 401 || response.status === 403) {
        send({ok:false, error:'SESSION_EXPIRED'}); return;
      }
      if (!response.ok) { send({ok:false, error:'HTTP_ERROR'}); return; }
      if (Number(response.headers.get('content-length')) > 2000000) { send({ok:false, error:'RESPONSE_TOO_LARGE'}); return; }
      const html = await response.text();
      if (html.length > 2000000) { send({ok:false, error:'RESPONSE_TOO_LARGE'}); return; }
      phase = 'parse';
      if (resource === 'week') {
        if (/^\\s*</.test(html)) { send({ok:false, error:'SESSION_EXPIRED'}); return; }
        const parseWeek = ${WEEKLY_PARSER_SOURCE};
        send({ok:true, data:parseWeek(JSON.parse(html), ${JSON.stringify(weekStart)})}); return;
      }
      const document = new DOMParser().parseFromString(html, 'text/html');
      if (document.querySelector('input[type="password"], #loginForm')) { send({ok:false, error:'SESSION_EXPIRED'}); return; }
      const parse = ${PORTAL_PARSER_SOURCE};
      send({ok:true, data:parse(document, resource, location.origin)});
    } catch (error) {
      const code = error?.message;
      send({ok:false, error:controller.signal.aborted ? 'TIMEOUT' : ['UNSUPPORTED_MARKUP','RESPONSE_TOO_LARGE'].includes(code) ? code : phase === 'parse' ? 'PARSER_ERROR' : 'NETWORK'});
    } finally { clearTimeout(timer); }
  })(); true;`;
}

type Pending = {
  resource: Resource;
  weekStart?: string;
  resolve: (value: ResourceData) => void;
  reject: (error: ReadError) => void;
  timer: ReturnType<typeof setTimeout>;
};

/** Fixed read-only operations; credentials and whole documents never cross this interface. */
export class ReadOnlyClient {
  private send: (script: string) => void;
  private channel: string;
  private pending = new Map<number, Pending>();
  private sequence = 0;
  private connected = false;

  constructor(send: (script: string) => void, channel: string) { this.send = send; this.channel = channel; }
  connect() { this.connected = true; }
  disconnect(code: ReadErrorCode = 'AUTH_REQUIRED') {
    this.connected = false;
    for (const entry of this.pending.values()) { clearTimeout(entry.timer); entry.reject(new ReadError(code)); }
    this.pending.clear();
  }

  read<R extends Resource>(resource: R, weekStart?: string): Promise<DataByResource[R]> {
    if (!this.connected) return Promise.reject(new ReadError('AUTH_REQUIRED'));
    if (!Object.hasOwn(ROUTES, resource)) return Promise.reject(new ReadError('UNSUPPORTED_MARKUP'));
    if (resource === 'week' ? !isWeekStart(weekStart) : weekStart !== undefined) return Promise.reject(new ReadError('UNSUPPORTED_MARKUP'));
    return new Promise<ResourceData>((resolve, reject) => {
      const id = ++this.sequence;
      const timer = setTimeout(() => { this.pending.delete(id); reject(new ReadError('TIMEOUT')); }, 20000);
      this.pending.set(id, { resource, weekStart, resolve, reject, timer });
      try { this.send(readScript(resource, id, this.channel, weekStart)); }
      catch { clearTimeout(timer); this.pending.delete(id); reject(new ReadError('NETWORK')); }
    }) as Promise<DataByResource[R]>;
  }

  receive(raw: string, url: string): boolean {
    if (!this.connected || !isPortalUrl(url) || new URL(url).pathname !== '/dashboard' || raw.length > 2000000) return false;
    try {
      const message = JSON.parse(raw);
      if (message?.channel !== this.channel || message.type !== 'response') return false;
      const entry = this.pending.get(message.id);
      if (!entry || entry.resource !== message.resource) return false;
      const data = message.ok === true ? validatedData(entry.resource, message.data, entry.weekStart) : null;
      const errors: ReadErrorCode[] = ['SESSION_EXPIRED', 'NETWORK', 'TIMEOUT', 'PARSER_ERROR', 'UNSUPPORTED_MARKUP', 'HTTP_ERROR', 'RESPONSE_TOO_LARGE'];
      if (message.ok === true && !data) return false;
      if (message.ok !== true && (message.ok !== false || !errors.includes(message.error))) return false;
      clearTimeout(entry.timer);
      this.pending.delete(message.id);
      if (data) entry.resolve(data);
      else entry.reject(new ReadError(message.error));
      return true;
    } catch { return false; }
  }
}
