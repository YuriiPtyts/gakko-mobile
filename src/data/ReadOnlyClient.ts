import { PORTAL_PARSER_SOURCE, SERVICE_PARSER_SOURCE, WEEKLY_PARSER_SOURCE } from './parserSource.generated.ts';
import { servicePaths, type CourseModule, type Reader, type ScheduleQuery, type ServiceData, type ServiceRow } from './serviceReads.ts';
import { isPortalUrl } from '../portal/policy.ts';
import type { DashboardData, DataByResource, Resource, ResourceData } from './models.ts';
import { safeBrowserUrl } from './browserLinks.ts';
import { addDays, isWeekStart } from './weekDates.ts';
import { parseWeeklyTimetable } from './parseWeeklyTimetable.ts';

type Operation = Resource | Reader;
type Payload = ResourceData | ServiceData;
type Responses = DataByResource & Record<Reader, ServiceData>;
const ROUTES = {
  ...servicePaths,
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

function validatedData(resource: Operation, data: unknown, weekStart?: string, classId?: number, section?: CourseModule, schedule?: ScheduleQuery): Payload | null {
  if (!data || typeof data !== 'object' || !('kind' in data) || data.kind !== resource) return null;
  if (Object.hasOwn(servicePaths, resource)) {
    if (!('rows' in data) || !Array.isArray(data.rows) || data.rows.length > 2000) return null;
    const rows = [];
    for (const row of data.rows) {
      if (!row || typeof row.title !== 'string' || !row.title || row.title.length > 2000 || typeof row.details !== 'string' || row.details.length > 50000) return null;
      if (resource === 'studentSchedule' && schedule) {
        const { title, details, targetId, slot } = row;
        if ('search' in schedule) {
          if (!Number.isSafeInteger(targetId) || targetId <= 0) return null;
          rows.push({ title, details, targetId });
        } else {
          if (!slot) return null;
          const { date, start, end, room, building, group } = slot;
          if (![date,start,end,room,building,group].every(s => typeof s === 'string' && s.length <= 500)
            || !/^\d{4}-\d\d-\d\d$/.test(date) || date < schedule.week || date > addDays(schedule.week, 6)
            || ![start,end].every(v => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(v)) || start >= end) return null;
          rows.push({ title, details, slot: { date, start, end, room, building, group } });
        }
        continue;
      }
      if (resource === 'courseList') {
        const clean: ServiceRow = { title: row.title, details: row.details };
        if (classId === undefined) {
          if (!Number.isSafeInteger(row.courseId) || row.courseId <= 0) return null;
          clean.courseId = row.courseId;
          if (typeof row.badge === 'string' && row.badge.length <= 60) clean.badge = row.badge;
        } else if (!section) {
          if (!['materials', 'tests'].includes(row.title)) return null;
        } else {
          if (typeof row.folder === 'string' && row.folder.length <= 500) clean.folder = row.folder;
          if (typeof row.score === 'string' && row.score.length <= 30) clean.score = row.score;
          if (section === 'materials' && typeof row.path === 'string' && row.path.startsWith(`/edux/${classId}/`) && /^\/edux\/\d+\/materials\/download\/\d+$/.test(row.path)) clean.path = row.path;
          if (section === 'tests' && Array.isArray(row.results)) {
            clean.results = [];
            for (const result of row.results) {
              if (typeof result?.path !== 'string' || !result.path.startsWith(`/edux/${classId}/`) || !/^\/edux\/\d+\/tests\/\d+\/result\/\d+$/.test(result.path)
                || typeof result.label !== 'string' || result.label.length > 500) return null;
              clean.results.push({ path: result.path, label: result.label });
            }
          }
        }
        rows.push(clean);
        continue;
      }
      const { portrait } = row;
      if (portrait !== undefined && (resource !== 'personalData' || rows.length || typeof portrait !== 'string' || portrait.length > 300000 || !/^data:image\/(?:png|jpeg);base64,[A-Za-z0-9+/]+=*$/.test(portrait))) return null;
      if (resource === 'attendance' && row.attendance) {
        const { classId, present, absent, excused, cancelled, marked, total } = row.attendance;
        if (![classId, present, absent, excused, cancelled, marked, total].every(n => Number.isSafeInteger(n) && n >= 0)
          || !classId || present + absent + excused !== marked || marked > total) return null;
        if (!row.meeting) return null;
        const { type, group, date, time, room, upcoming } = row.meeting;
        if (![type, group, date, time, room].every(s => typeof s === 'string' && s.length <= 500)
          || (date && (!/^\d{4}-\d\d-\d\d$/.test(date) || !Number.isFinite(Date.parse(date))))
          || (upcoming !== undefined && (!Number.isSafeInteger(upcoming) || upcoming < 0 || upcoming > total))) return null;
        rows.push({ title: row.title, details: row.details, meeting: { type, group, date, time, room, upcoming }, attendance: { classId, present, absent, excused, cancelled, marked, total } });
      } else if (resource === 'assessmentRules' && row.ruleId !== undefined) {
        if (!Number.isSafeInteger(row.ruleId) || row.ruleId <= 0) return null;
        rows.push({ title: row.title, details: row.details, ruleId: row.ruleId });
      } else rows.push({ title: row.title, details: row.details, ...(portrait ? { portrait } : {}) });
    }
    return { kind: resource as Reader, rows };
  }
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
  if (resource === 'dashboard' && 'feeds' in data) {
    if (!data.feeds || typeof data.feeds !== 'object' || Array.isArray(data.feeds)) return null;
    const feeds: NonNullable<DashboardData['feeds']> = {};
    for (const key of ['marks', 'tests', 'tasks', 'offers', 'news', 'notices'] as const) {
      if (!Object.hasOwn(data.feeds, key)) continue;
      const items = (data.feeds as Record<string, unknown>)[key];
      if (!Array.isArray(items) || items.length > 2000) return null;
      feeds[key] = [];
      for (const item of items) {
        if (!item || typeof item.title !== 'string' || !item.title || item.title.length > 5000 || typeof item.details !== 'string' || item.details.length > 10000 || typeof item.due !== 'string' || !/^(?:\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d)?$/.test(item.due)) return null;
        feeds[key].push({ title: item.title, details: item.details, due: item.due });
      }
    }
    return { kind: 'dashboard', schedule: clean as DashboardData['schedule'], feeds };
  }
  return { kind: resource, [field]: clean } as ResourceData;
}

function schedulePath(query?: ScheduleQuery) {
  const invalid = () => { throw new ReadError('UNSUPPORTED_MARKUP'); };
  if (!query) return invalid();
  if ('search' in query) {
    if (![2,3].includes(query.type) || typeof query.search !== 'string' || query.search.trim().length < 2 || query.search.length > 100) return invalid();
    return `/apiv2/api/student-schedule/targets?search=${encodeURIComponent(query.search.trim())}&targetType=${query.type}`;
  }
  if (!isWeekStart(query.week)) return invalid();
  const target = query.target;
  if (!target) return `${servicePaths.studentSchedule}?weekStartDate=${query.week}`;
  if (![2,3].includes(target.type) || !Number.isSafeInteger(target.id) || target.id < 1) return invalid();
  return `/apiv2/api/student-schedule/browse/week?weekStartDate=${query.week}&targetType=${target.type}&targetId=${target.id}`;
}

export function readScript(resource: Operation, id: number, channel: string, weekStart?: string, polish = false, classId?: number, section?: CourseModule, schedule?: ScheduleQuery): string {
  if (!Object.hasOwn(ROUTES, resource)) throw new ReadError('UNSUPPORTED_MARKUP');
  if (resource === 'week' ? !isWeekStart(weekStart) : weekStart !== undefined) throw new ReadError('UNSUPPORTED_MARKUP');
  if (section !== undefined && (resource !== 'courseList' || classId === undefined || !['materials','tests'].includes(section))) throw new ReadError('UNSUPPORTED_MARKUP');
  if (classId !== undefined && (!['attendance', 'assessmentRules', 'courseList'].includes(resource) || !Number.isSafeInteger(classId) || classId <= 0)) throw new ReadError('UNSUPPORTED_MARKUP');
  if (schedule && resource !== 'studentSchedule') throw new ReadError('UNSUPPORTED_MARKUP');
  const path = resource === 'studentSchedule' ? schedulePath(schedule) : resource === 'courseList' && classId !== undefined ? `/edux/${classId}${section ? '/' + section : ''}`
    : classId !== undefined ? (resource === 'assessmentRules' ? `/apiv2/api/assessment-rules/student/classes/${classId}/published` : `/apiv2/api/attendance/student/${classId}/attendance`)
    : resource === 'week' ? `${ROUTES.week}?weekStartDate=${weekStart}` : ROUTES[resource];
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
      const get = async path => {
      const response = await fetch(path, {
        method:'GET', credentials:'same-origin', redirect:'manual', cache:'no-store', signal:controller.signal
      });
      if (response.type === 'opaqueredirect' || response.status === 401 || response.status === 403) {
        throw new Error('SESSION_EXPIRED');
      }
      if (!response.ok) throw new Error('HTTP_ERROR');
      if (Number(response.headers.get('content-length')) > 2000000) throw new Error('RESPONSE_TOO_LARGE');
      const html = await response.text();
      if (html.length > 2000000) throw new Error('RESPONSE_TOO_LARGE');
      return html;
      };
      let html = await get(${JSON.stringify(path)});
      phase = 'parse';
      ${Object.hasOwn(servicePaths, resource) ? `
      if (${path.startsWith('/apiv2/')} && /^\\s*</.test(html)) throw new Error('SESSION_EXPIRED');
      if (resource === 'submittedPetitions' || resource === 'archivedPetitions') {
        const first = JSON.parse(html);
        if (!Array.isArray(first.items) || !Number.isSafeInteger(first.totalCount) || first.totalCount < first.items.length) throw new Error('UNSUPPORTED_MARKUP');
        for (let page = 2; page <= 10 && first.items.length < first.totalCount; page++) {
          phase = 'request';
          const next = await get(${JSON.stringify(path)}.replace('pageNumber=1', 'pageNumber=' + page));
          phase = 'parse';
          const batch = JSON.parse(next);
          if (!Array.isArray(batch.items) || batch.totalCount !== first.totalCount || batch.items.length > 10) throw new Error('UNSUPPORTED_MARKUP');
          if (!batch.items.length) break;
          first.items.push(...batch.items);
        }
        html = JSON.stringify(first);
      }
      if (resource === 'resultsReport') {
        const registrations = JSON.parse(html);
        if (!Array.isArray(registrations) || registrations.length > 10) throw new Error('UNSUPPORTED_MARKUP');
        const reports = [];
        for (const registration of registrations) {
          const key = registration.semesterRegistrationId;
          if (!Number.isSafeInteger(key) || key < 1) throw new Error('UNSUPPORTED_MARKUP');
          phase = 'request';
          const report = await get('/apiv2/api/deanery/oy/report?semesterRegistrationId=' + key);
          phase = 'parse';
          reports.push({semester: registration.semesterName, report:JSON.parse(report)});
        }
        html = JSON.stringify(reports);
      }
      const parseService = ${SERVICE_PARSER_SOURCE};
      send({ok:true, data:parseService(resource, html, ${polish === true}, source => new DOMParser().parseFromString(source, 'text/html'), ${classId}, ${JSON.stringify(section)}, ${!!schedule && 'search' in schedule})}); return;` : ''}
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
      send({ok:false, error:controller.signal.aborted ? 'TIMEOUT' : ['UNSUPPORTED_MARKUP','RESPONSE_TOO_LARGE','HTTP_ERROR','SESSION_EXPIRED'].includes(code) ? code : phase === 'parse' ? 'PARSER_ERROR' : 'NETWORK'});
    } finally { clearTimeout(timer); }
  })(); true;`;
}

type Pending = {
  schedule?: ScheduleQuery;
  resource: Operation;
  classId?: number;
  section?: CourseModule;
  weekStart?: string;
  resolve: (value: Payload) => void;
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
  private attendanceClasses = new Set<number>();
  private publishedClasses = new Set<number>();
  private courses = new Map<number, Set<string>>();
  private scheduleTargets = new Set<string>();

  constructor(send: (script: string) => void, channel: string) { this.send = send; this.channel = channel; }
  connect() { this.connected = true; }
  disconnect(code: ReadErrorCode = 'AUTH_REQUIRED') {
    this.connected = false;
    this.attendanceClasses.clear();
    this.publishedClasses.clear();
    this.courses.clear();
    this.scheduleTargets.clear();
    for (const entry of this.pending.values()) { clearTimeout(entry.timer); entry.reject(new ReadError(code)); }
    this.pending.clear();
  }

  read<R extends Operation>(resource: R, weekStart?: string, polish = false, classId?: number, section?: CourseModule, schedule?: ScheduleQuery): Promise<Responses[R]> {
    if (!this.connected) return Promise.reject(new ReadError('AUTH_REQUIRED'));
    if (schedule && 'week' in schedule && schedule.target && !this.scheduleTargets.has(`${schedule.target.type}:${schedule.target.id}`)) return Promise.reject(new ReadError('UNSUPPORTED_MARKUP'));
    if (classId !== undefined && !(resource === 'attendance' && this.attendanceClasses.has(classId))
      && !(resource === 'courseList' && this.courses.has(classId) && (section === undefined || this.courses.get(classId)?.has(section)))
      && !(resource === 'assessmentRules' && this.publishedClasses.has(classId))) return Promise.reject(new ReadError('UNSUPPORTED_MARKUP'));
    if (!Object.hasOwn(ROUTES, resource)) return Promise.reject(new ReadError('UNSUPPORTED_MARKUP'));
    if (resource === 'week' ? !isWeekStart(weekStart) : weekStart !== undefined) return Promise.reject(new ReadError('UNSUPPORTED_MARKUP'));
    return new Promise<Payload>((resolve, reject) => {
      const id = ++this.sequence;
      const timer = setTimeout(() => { this.pending.delete(id); reject(new ReadError('TIMEOUT')); }, 20000);
      this.pending.set(id, { resource, weekStart, classId, section, schedule, resolve, reject, timer });
      try { this.send(readScript(resource, id, this.channel, weekStart, polish, classId, section, schedule)); }
      catch (error) { clearTimeout(timer); this.pending.delete(id); reject(error instanceof ReadError ? error : new ReadError('NETWORK')); }
    }) as Promise<Responses[R]>;
  }

  receive(raw: string, url: string): boolean {
    if (!this.connected || !isPortalUrl(url) || new URL(url).pathname !== '/dashboard' || raw.length > 2000000) return false;
    try {
      const message = JSON.parse(raw);
      if (message?.channel !== this.channel || message.type !== 'response') return false;
      const entry = this.pending.get(message.id);
      if (!entry || entry.resource !== message.resource) return false;
      const data = message.ok === true ? validatedData(entry.resource, message.data, entry.weekStart, entry.classId, entry.section, entry.schedule) : null;
      const errors: ReadErrorCode[] = ['SESSION_EXPIRED', 'NETWORK', 'TIMEOUT', 'PARSER_ERROR', 'UNSUPPORTED_MARKUP', 'HTTP_ERROR', 'RESPONSE_TOO_LARGE'];
      if (message.ok === true && !data) return false;
      if (data?.kind === 'studentSchedule' && entry.schedule && 'search' in entry.schedule) {
        for (const row of data.rows) this.scheduleTargets.add(`${entry.schedule.type}:${row.targetId}`);
      }
      if (data?.kind === 'courseList') {
        if (entry.classId === undefined) this.courses = new Map(data.rows.map(row => [row.courseId!, new Set<string>()]));
        else if (!entry.section && this.courses.has(entry.classId)) this.courses.set(entry.classId, new Set(data.rows.map(row => row.title)));
      }
      if (data?.kind === 'attendance') {
        if (data.rows.some(row => !!row.attendance !== (entry.classId === undefined))) return false;
        if (entry.classId === undefined) this.attendanceClasses = new Set(data.rows.map(row => row.attendance!.classId));
      }
      if (data?.kind === 'assessmentRules' && entry.classId === undefined) {
        this.publishedClasses = new Set(data.rows.flatMap(row => row.ruleId ? [row.ruleId] : []));
      }
      if (message.ok !== true && (message.ok !== false || !errors.includes(message.error))) return false;
      clearTimeout(entry.timer);
      this.pending.delete(message.id);
      if (data) entry.resolve(data);
      else entry.reject(new ReadError(message.error));
      return true;
    } catch { return false; }
  }
}
