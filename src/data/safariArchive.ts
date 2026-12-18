import { parse } from '@plist/binary.parse';
import { HOME_URL, isPortalUrl } from '../portal/policy.ts';
import { attendancePage, isClassesPage, isJson, savedPaths, type Source, type CoursePage } from './localFile.ts';
import { servicePaths } from './serviceReads.ts';

const pages = {
  dashboard: '/dashboard', grades: '/deanery/grades-history', announcements: '/edux/general-announcements',
  ...servicePaths,
  ...savedPaths,
};

/** Use an official page as the sign-in entry point. Never send the user to raw API URLs. */
export function universityPage(source: Source, course?: CoursePage): string {
  if (source === 'studentSchedule') return new URL('/attendance/my-student-schedule', HOME_URL).href;
  if (source === 'courseList' && course && Number.isSafeInteger(course.id) && course.id > 0 && ['materials','tests'].includes(course.section)) {
    return new URL(`/edux/${course.id}/${course.section}`, HOME_URL).href;
  }
  if (isClassesPage(source)) return new URL(attendancePage, HOME_URL).href;
  if (source === 'week' || isJson(source) || !Object.hasOwn(pages, source)) return HOME_URL;
  return new URL(pages[source], HOME_URL).href;
}

/** Use only the top-level page. Ignore all subframes, resources and response metadata. */
export function archiveHtml(buffer: ArrayBuffer, source: Source, course?: CoursePage): string {
  if (source === 'week' || (isJson(source) && !isClassesPage(source)) || buffer.byteLength > 20000000) throw new Error('FORMAT');
  const archive = parse(buffer);
  if (!archive || typeof archive !== 'object' || !('WebMainResource' in archive)) throw new Error('FORMAT');
  const page = archive.WebMainResource;
  if (!page || typeof page !== 'object' || !('WebResourceURL' in page)) throw new Error('FORMAT');
  const { WebResourceURL: url, WebResourceData: bytes, WebResourceMIMEType: mime } = page;
  if (typeof url !== 'string' || !isPortalUrl(url) || new URL(url).pathname.replace(/\/$/, '') !== new URL(universityPage(source, course)).pathname
      || mime !== 'text/html' || !(bytes instanceof ArrayBuffer) || bytes.byteLength > 2000000) throw new Error('FORMAT');
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}
