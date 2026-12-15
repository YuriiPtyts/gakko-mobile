import type { Resource, ResourceData } from './models.ts';
import { parsePortalDocument } from './parsePortalDocument.ts';
import { parseWeeklyTimetable } from './parseWeeklyTimetable.ts';
import { parseService } from './parseService.ts';
import { servicePaths, type Reader, type ServiceData } from './serviceReads.ts';
import { addDays } from './weekDates.ts';

export const savedPaths = {
  appointmentArchive: '/appointment-registration/archive-list', myApplications: '/international-exchange/applications',
  exchangeCalls: '/international-exchange', cardRequirements: '/deanery/student-cards/student-card',
} as const;
export type SavedPage = keyof typeof savedPaths;
export type Source = Resource | Reader | SavedPage;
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

export function localFile(source: Source, input: string, pl: boolean, owner: Document): ResourceData | ServiceData | SavedData {
  if (input.length > 2000000 || isJson(source) !== /^\s*(?:\[|\{)/.test(input)) throw new Error('FORMAT');
  const html = (raw: string) => {
    // Never attach user markup to the live page or load its scripts, images or frames.
    const doc = owner.implementation.createHTMLDocument('');
    const template = doc.createElement('template');
    template.innerHTML = raw;
    doc.body.append(template.content);
    if (doc.querySelector('#loginForm,input[type=password]')) throw new Error('FORMAT');
    return doc;
  };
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
  return parseService(source as Reader, input, pl, html);
}
