import type { DashboardData, Feed, Resource, ResourceData } from './models.ts';
import { safeBrowserUrl } from './browserLinks.ts';

/** Canonical parser. Run npm run generate:parser after changes; never serialize with Function.toString(). */
export function parsePortalDocument(document: Document, resource: Resource, origin = 'https://gakko.pjwstk.edu.pl'): ResourceData {
  const text = (element: Element | null | undefined) => (element?.textContent ?? '').replace(/\s+/g, ' ').trim();
  const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ł/g, 'l');
  const panels = Array.from(document.querySelectorAll('.kt-content .kt-portlet'));

  if (resource === 'dashboard') {
    const find = (pattern: RegExp) => panels.find(p => pattern.test(normalize(text(p.querySelector('h3')))));
    const panel = find(/plan zajec na dzis|today.*schedule|today.*timetable|schedule for today/);
    if (!panel) throw new Error('UNSUPPORTED_MARKUP');
    const items = Array.from(panel.querySelectorAll('.kt-widget4__item'));
    const emptyMessage = normalize(text(panel.querySelector('.alert:not(.alert-danger) .alert-text')));
    if (!items.length && !/brak zajec|nie masz.*zajec|no classes|^(plan zajec na dzis jest pusty|schedule for today is empty)[.!]?$/.test(emptyMessage)) throw new Error('UNSUPPORTED_MARKUP');
    const deadlines = new Map<string, string>();
    for (const script of Array.from(document.scripts)) {
      for (const match of (script.textContent ?? '').matchAll(/countdownTimer\(\s*new Date\(['"](\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d)['"]\),\s*['"]((?:test|task)_timer_\d+)['"]/g)) {
        deadlines.set(match[2], match[1]);
      }
    }
    const feeds: NonNullable<DashboardData['feeds']> = {};
    function feed(key: Feed, root: Element | null | undefined, empty: RegExp) {
      if (!root) return;
      const rows = Array.from(root.querySelectorAll('.kt-notification__item, .kt-widget4__item')).filter(e => !e.closest('.modal, form'));
      if (!rows.length && !empty.test(normalize(text(root.querySelector('.alert:not(.alert-danger) .alert-text'))))) return;
      const result = [];
      for (const row of rows) {
        const title = text(row.querySelector('.kt-notification__item-title, .kt-widget4__title'));
        if (!title) return;
        const info = row.querySelector('.kt-notification__item-time, .kt-widget4__text')?.cloneNode(true) as Element | undefined;
        info?.querySelectorAll('script,style,form,js-partial,br').forEach(e => e.replaceWith(' '));
        const details = [text(info), text(row.querySelector('.kt-widget4__number'))].filter(Boolean).join(' · ');
        const due = deadlines.get(row.querySelector('[id^="test_timer_"],[id^="task_timer_"]')?.id ?? '') ?? '';
        result.push({ title, details, due });
      }
      feeds[key] = result;
    }
    feed('marks', find(/najnowsze oceny|latest marks|latest grades/), /^(nie wystawiono zadnych ocen|no marks yet|no grades yet)[.!]?$/);
    feed('tasks', find(/zadania do zrobienia|tasks to do/), /^(brak zadan do zrobienia|no tasks to do)[.!]?$/);
    feed('tests', find(/testy do zrobienia|tests to do/), /^(brak testow do zrobienia|no tests to do)[.!]?$/);
    feed('offers', document.querySelector('#career-office-tab-1'), /brak ofert|no job offers/);
    feed('news', document.querySelector('#career-office-tab-2'), /brak aktualnosci|no news/);
    feed('notices', find(/ogloszenia ogolne edux|edux.*announcements|announcements.*edux/), /brak ogloszen|no announcements/);
    return {
      kind: 'dashboard',
      ...(Object.keys(feeds).length ? { feeds } : {}),
      schedule: items.map(item => {
        const course = text(item.querySelector('.kt-widget4__title'));
        const time = text(item.querySelector('.kt-widget4__number'));
        if (!course || !time) throw new Error('UNSUPPORTED_MARKUP');
        return { course, details: text(item.querySelector('.kt-widget4__text')), time };
      }),
    };
  }
  if (resource === 'grades') {
    const table = document.querySelector('#grades_history_table');
    const headings = Array.from(table?.querySelectorAll('thead tr:first-child > *') ?? []).map(e => normalize(text(e)).replace(/\s+/g, ''));
    const expected = [
      /^(przedmiot|subject|course)$/, /^(ocena|grade)$/, /^(formazaliczenia|assessment|assessmenttype)$/, /^(iloscgodzin|liczbagodzin|hours|numberofhours)$/,
      /^(datazaliczenia|assessmentdate|completiondate|date)$/, /^(prowadzacy|lecturer|teacher|instructor)$/, /^(semestr|semester|term)$/, /^(idsemestr|semesterid|termid)$/,
    ];
    if (!table?.querySelector('tbody') || headings.length !== 8 || !expected.every((pattern, i) => pattern.test(headings[i]))) {
      throw new Error('UNSUPPORTED_MARKUP');
    }
    return {
      kind: 'grades',
      grades: Array.from(table.querySelectorAll('tbody tr')).map(row => {
        const cells = Array.from(row.querySelectorAll(':scope > td'));
        if (cells.length !== 8) throw new Error('UNSUPPORTED_MARKUP');
        return {
          course: text(cells[0].querySelector('.kt-user-card-v2__name')) || text(cells[0]),
          code: text(cells[0].querySelector('.kt-user-card-v2__email')),
          grade: text(cells[1]), assessment: text(cells[2]), hours: text(cells[3]),
          date: text(cells[4]), lecturer: text(cells[5]), semester: text(cells[6]),
        };
      }),
    };
  }
  if (resource === 'announcements') {
    const cards = Array.from(document.querySelectorAll('.kt-content .kt-widget--project-1'));
    if (!cards.length) {
      const heading = normalize(text(document.querySelector('.kt-subheader__title')));
      const emptyMessage = normalize(text(document.querySelector('.kt-content .alert:not(.alert-danger) .alert-text')));
      if (!/ogloszenia|announcements/.test(heading) || !/brak ogloszen|nie ma.*ogloszen|no announcements/.test(emptyMessage)) throw new Error('UNSUPPORTED_MARKUP');
    }
    return {
      kind: 'announcements',
      announcements: cards.map(card => {
        const title = text(card.querySelector('.kt-widget__title'));
        const source = card.querySelector('.kt-widget__text');
        if (!title || !source) throw new Error('UNSUPPORTED_MARKUP');
        const copy = source.cloneNode(true) as Element;
        copy.querySelectorAll('script,style,iframe,img,form,input').forEach(e => e.remove());
        copy.querySelectorAll('p,li,br,div,h1,h2,h3,h4').forEach(e => {
          if (e.tagName === 'LI') e.prepend('• ');
          e.append('\n');
        });
        const body = (copy.textContent ?? '').split('\n').map(line => line.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n');
        if (body.length > 100000) throw new Error('RESPONSE_TOO_LARGE');
        const links = [];
        const seen = new Set<string>();
        for (const anchor of Array.from(card.querySelectorAll('a[href]'))) {
          if (anchor.closest('script,style,iframe,form')) continue;
          const url = safeBrowserUrl(anchor.getAttribute('href') ?? '', origin);
          if (!url || seen.has(url)) continue;
          seen.add(url);
          links.push({ label: text(anchor).slice(0, 200) || new URL(url).hostname, url });
          if (links.length === 20) break;
        }
        return { title, author: text(card.querySelector('.kt-widget__desc')), body, links };
      }),
    };
  }
  throw new Error('UNSUPPORTED_RESOURCE');
}
