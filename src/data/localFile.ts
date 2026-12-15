import type { Resource, ResourceData } from './models.ts';
import { parsePortalDocument } from './parsePortalDocument.ts';
import { parseWeeklyTimetable } from './parseWeeklyTimetable.ts';
import { parseService } from './parseService.ts';
import { servicePaths, type Reader, type ServiceData } from './serviceReads.ts';
import { addDays } from './weekDates.ts';

export type Source = Resource | Reader;
export function isJson(source: Source) {
  return source === 'week' || (Object.hasOwn(servicePaths, source) && servicePaths[source as Reader].startsWith('/apiv2/'));
}

export function localFile(source: Source, input: string, pl: boolean, owner: Document): ResourceData | ServiceData {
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
  return parseService(source, input, pl, html);
}
