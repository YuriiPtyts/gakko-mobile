import type { Resource, ResourceData } from './models.ts';
import { parsePortalDocument } from './parsePortalDocument.ts';
import { parseWeeklyTimetable } from './parseWeeklyTimetable.ts';
import { parseService } from './parseService.ts';
import { servicePaths, type CourseModule, type Reader, type ServiceData } from './serviceReads.ts';
import { addDays } from './weekDates.ts';

export const savedPaths = {
  appointmentArchive: '/appointment-registration/archive-list', myApplications: '/international-exchange/applications',
  exchangeCalls: '/international-exchange', cardRequirements: '/deanery/student-cards/student-card',
} as const;
export type SavedPage = keyof typeof savedPaths;
export type Source = Resource | Reader | SavedPage;
export const attendancePage = '/attendance/my-attendance';
export function isClassesPage(source: Source) { return source === 'attendance' || source === 'assessmentRules'; }
export function isJson(source: Source) {
  return source === 'week' || (Object.hasOwn(servicePaths, source) && servicePaths[source as Reader].startsWith('/apiv2/'));
}

type SavedData = { kind: SavedPage; rows: ServiceData['rows'] };

function savedPage(kind: SavedPage, doc: Document, pl: boolean): SavedData {
  const content = doc.querySelector('.kt-content');
  if (!content) throw new Error('FORMAT');
  content.querySelectorAll('.blurred,[hidden],.d-none,.kt-hidden').forEach(node => node.replaceChildren());
  content.querySelectorAll('script,style,input,select,textarea,button,iframe,.modal').forEach(node => node.remove());
  const rows: SavedData['rows'] = [];
  const text = (e: Element) => e.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  if (kind === 'cardRequirements' || kind === 'exchangeCalls') {
    const selector = kind === 'cardRequirements' ? 'ui-portlet-body li,ui-portlet .accordion-title' : 'span.whitespace-pre-line';
    const title = kind === 'cardRequirements' ? 'mLegitymacja' : (pl ? 'Wymiana międzynarodowa' : 'International exchange');
    const details = Array.from(content.querySelectorAll(selector), text).filter(Boolean).join('\n\n');
    if (!details || details.length > 50000) throw new Error('FORMAT');
    rows.push({ title, details });
  } else {
    const table = content.querySelector('table');
    const headings = Array.from(table?.tHead?.rows[0]?.cells ?? [], text);
    if (headings.length !== (kind === 'myApplications' ? 7 : 4) || !table?.tBodies[0]?.rows.length) throw new Error('FORMAT');
    for (const tr of table.tBodies[0].rows) {
      if (tr.cells.length === 1 && /^(brak danych|no data|no records)[.!]?$/i.test(text(tr))) continue;
      const values = Array.from(tr.cells, text);
      const main = kind === 'myApplications' ? 1 : 0;
      if (values.length !== headings.length || !values[main] || rows.length >= 2000) throw new Error('FORMAT');
      const details = values.flatMap((v, i) => v && i > main ? [`${headings[i]}: ${v}`] : []).join('\n');
      rows.push({ title: values[main], details });
    }
  }
  return { kind, rows };
}

function savedClasses(kind: 'attendance' | 'assessmentRules', doc: Document): ServiceData {
  const content = doc.querySelector('.kt-content');
  if (!content) throw new Error('FORMAT');
  content.querySelectorAll('script,style,input,select,textarea,iframe,.modal,.blurred,[hidden],.d-none,.kt-hidden,svg').forEach(node => node.remove());
  const text = (e?: Element) => e?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  const rows: ServiceData['rows'] = [];
  if (kind === 'assessmentRules') {
    const table = content.querySelector('table');
    if (table?.tHead?.rows[0]?.cells.length !== 7 || !/^(subject|przedmiot)/i.test(text(table.tHead))) throw new Error('FORMAT');
    for (const tr of table.tBodies[0].rows) {
      if (tr.cells.length !== 7) throw new Error('FORMAT');
      const [title, ...fields] = Array.from(tr.cells, text);
      rows.push({ title, details: fields.slice(0, 5).filter(Boolean).join('\n') });
    }
  } else {
    for (const card of content.querySelectorAll('button.flex-col')) {
      const body = card.children[0], footer = card.children[1];
      if (!body || !footer || !footer.classList.contains('mt-auto')) continue;
      const title = text(body.children[0]), info = body.children[1], location = body.children[body.children.length - 1];
      if (!title || !info || body.children.length < 3) continue;
      const type = text(info.children[1]), group = text(info.children[0]);
      const labels = Array.from(footer.children, text);
      const count = (pattern: RegExp) => Number(labels.find(label => pattern.test(label))?.match(/:\s*(\d+)$/)?.[1] ?? 0);
      if (!labels.some(label => /^(present|obecność|absence|absent|nieobecność|excused absence|nieobecność usprawiedliwiona|upcoming|przyszłe zajęcia|cancelled|odwołane):\s*\d{1,5}$/i.test(label))) continue;
      const present = count(/^(present|obecność):/i), absent = count(/^(absence|absent|nieobecność):/i);
      const excused = count(/^(excused absence|nieobecność usprawiedliwiona):/i), upcoming = count(/^(upcoming|przyszłe zajęcia):/i);
      rows.push({ title, details: `${type} · ${group}`, meeting: { type, group, date: '', savedDate: text(body.querySelector('.italic') ?? undefined),
        time: text(location.children[0]), room: text(location.children[1]), upcoming },
        attendance: { classId: 0, present, absent, excused, cancelled: count(/^(cancelled|odwołane):/i), marked: present + absent + excused, total: null } });
    }
  }
  if (!rows.length || rows.length > 2000) throw new Error('FORMAT');
  return { kind, rows };
}

export type CoursePage = { id: number; section: CourseModule };
export function localFile(source: Source, input: string, pl: boolean, owner: Document, course?: CoursePage): ResourceData | ServiceData | SavedData {
  const classesHtml = (source === 'attendance' || source === 'assessmentRules') && /^\s*</.test(input);
  if (input.length > 2000000 || (!classesHtml && isJson(source) !== /^\s*(?:\[|\{)/.test(input))) throw new Error('FORMAT');
  const html = (raw: string) => {
    // Never attach user markup to the live page or load its scripts, images or frames.
    const doc = owner.implementation.createHTMLDocument('');
    const template = doc.createElement('template');
    template.innerHTML = raw;
    doc.body.append(template.content);
    if (doc.querySelector('#loginForm,input[type=password]')) throw new Error('FORMAT');
    return doc;
  };
  if (classesHtml) return savedClasses(source, html(input));
  if (source === 'week') {
    const list = JSON.parse(input);
    const date = list[0]?.date?.slice(0, 10);
    if (!Array.isArray(list) || !date) throw new Error('FORMAT');
    return parseWeeklyTimetable(list, addDays(date, -((new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7)));
  }
  if (source === 'grades' || source === 'dashboard' || source === 'announcements') {
    return parsePortalDocument(html(input), source);
  }
  if (source === 'resultsReport') {
    const report = JSON.parse(input);
    const semester = report.currentSemesterAverages?.curriculumProgramYearName;
    if (!semester) throw new Error('FORMAT');
    input = JSON.stringify([{ semester, report }]);
  }
  if (Object.hasOwn(savedPaths, source)) return savedPage(source as SavedPage, html(input), pl);
  if (source === 'studentSchedule') {
    const data = parseService(source, input, pl, html);
    const date = data.rows[0]?.slot?.date;
    if (date) {
      const monday = addDays(date, -((new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7));
      const sunday = addDays(monday, 6);
      if (data.rows.some(row => !row.slot || row.slot.date < monday || row.slot.date > sunday)) throw new Error('FORMAT');
    }
    return data;
  }
  return parseService(source as Reader, input, pl, html, course?.id, course?.section);
}
