import type { Reader, ServiceData, ServiceRow } from './serviceReads.ts';

/** Runs inside the university session. Only the displayed fields leave the page. */
export function parseService(kind: Reader, body: string, pl: boolean, parseHtml: (source: string) => Document): ServiceData {
  const rows: ServiceRow[] = [];
  const fail = (): never => { throw new Error('UNSUPPORTED_MARKUP'); };
  const text = (node?: Element | null) => node?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  const string = (value: unknown) => typeof value === 'string' ? value.trim() : fail();
  const number = (value: unknown) => typeof value === 'number' && Number.isFinite(value) ? value : fail();
  const money = (value: unknown) => new Intl.NumberFormat(pl ? 'pl-PL' : 'en-GB', { style: 'currency', currency: 'PLN' }).format(number(value));
  const add = (title: string, ...details: string[]) => {
    const description = details.filter(Boolean).join('\n');
    if (!title || title.length > 2000 || description.length > 50000 || rows.length >= 2000) fail();
    rows.push({ title, details: description });
  };
  function clean(source: string) {
    const doc = parseHtml(source);
    if (doc.querySelector('#loginForm,input[type=password]')) throw new Error('SESSION_EXPIRED');
    doc.querySelectorAll('.blurred').forEach(e => e.replaceChildren());
    doc.querySelectorAll('script,style,iframe,svg,button,input,select,textarea,.modal,[hidden],.kt-hidden,.d-none,.btn,.kt-user-card-v2__pic').forEach(e => e.remove());
    return doc;
  }
  if (/^\s*</.test(body)) {
    const doc = clean(body);
    const content = doc.querySelector('.kt-content') ?? fail();
    if (content.querySelector('.alert-danger')) fail();
    if (kind === 'personalData') {
      add(text(content.querySelector('.kt-widget__username')));
    } else if (kind === 'invoice') {
      for (const card of content.querySelectorAll('.kt-portlet')) {
        if (card.querySelector('.radio-rounded')?.closest('.kt-portlet') === card) add(text(card.querySelector('h3')), text(card.querySelector('.text-muted')));
      }
      if (!rows.length) fail();
    } else {
      const selector = kind === 'courseList' ? 'table[id^="tab_semester_table_"]' : kind === 'curriculum' ? '#curriculum_table' : 'table';
      const tables = Array.from(content.querySelectorAll<HTMLTableElement>(selector));
      const alert = text(content.querySelector('.alert-text'));
      const empty = (kind === 'issueList' || kind === 'archivedIssues') && /^(brak zgłoszeń do wyświetlenia|no issues to display)[.!]?$/i.test(alert)
        || kind === 'obligations' && /^(brak dokumentów do dostarczenia|no documents to deliver)[.!]?$/i.test(alert);
      if (!tables.length && !empty) fail();
      for (const table of tables) {
        const headers = Array.from(table.tHead?.rows ?? []).map(row => Array.from(row.cells, text)).find(row => row.length) ?? [];
        const semester = table.closest('.tab-pane')?.id;
        const term = semester && /^[\w-]+$/.test(semester) ? text(content.querySelector(`a[href="#${semester}"]`)) : '';
        if (!headers.length || !table.tBodies.length) fail();
        for (const tr of table.tBodies[0].rows) {
          const cells = Array.from(tr.cells);
          if (cells.length !== headers.length) fail();
          const values = cells.map(cell => {
            const name = text(cell.querySelector('.kt-user-card-v2__name'));
            return name ? [name, text(cell.querySelector('.kt-user-card-v2__email'))].filter(Boolean).join(' · ') : text(cell);
          });
          const main = kind === 'curriculum' ? 1 : 0;
          if (!values[main] && kind === 'contactDetails') continue;
          add(values[main], term, ...values.map((v, i) => v && i !== main ? `${headers[i]}: ${v}` : ''));
        }
      }
    }
    return { kind, rows };
  }
  const data = JSON.parse(body);
  if (!data || typeof data !== 'object') fail();
  if (kind === 'fees') {
    add(pl ? 'Saldo' : 'Balance', money(data.balance));
    add(pl ? 'Do zapłaty' : 'Unpaid charges', money(data.unpaidChargesAmount));
    add(pl ? 'W ciągu miesiąca' : 'Due within a month', money(data.upcomingPaymentsInOneMonth));
  } else if (kind === 'regulations') {
    const doc = clean(string(data.regulationsContent));
    doc.body.querySelectorAll('br,li,p,div').forEach(node => node.append('\n'));
    if (typeof data.isAccepted !== 'boolean') fail();
    const rules = doc.body.textContent?.trim() || fail();
    add(data.isAccepted ? (pl ? 'Zaakceptowano' : 'Accepted') : (pl ? 'Nie zaakceptowano' : 'Not accepted'), rules);
  } else if (kind === 'resultsReport') {
    if (!Array.isArray(data)) fail();
    for (const { semester, report } of data) {
      const averages = report.currentSemesterAverages;
      add(string(semester), `${pl ? 'Średnia semestralna' : 'Semester average'}: ${number(averages.semMean)}`,
        `${pl ? 'Średnia ze studiów' : 'Study average'}: ${number(averages.studiesMean)}`);
      if (!Array.isArray(report.grades)) fail();
      for (const grade of report.grades) {
        add(string((pl ? grade.polishSubjectName : grade.englishSubjectName) || grade.subject), string(grade.code),
          `${pl ? 'Zaliczenie' : 'Pass'}: ${string(grade.passGrade) || '—'} · ${pl ? 'Egzamin' : 'Exam'}: ${string(grade.examGrade) || '—'}`, `ECTS: ${string(grade.ects)}`);
      }
    }
  } else {
    const petitions = kind === 'submittedPetitions' || kind === 'archivedPetitions';
    const list = petitions ? data.items : kind === 'internships' ? data.progressions : data;
    if (!Array.isArray(list)) fail();
    for (const item of list) {
      if (!item || typeof item !== 'object') fail();
      if (petitions) add(string(item.petitionType), string(item.petitionStatus), string(item.submittedAt).slice(0, 10));
      else if (kind === 'internships') add(string(item.studyName), `${number(item.completedHours)} / ${number(item.requiredHours)} h`, `${pl ? 'Pozostało' : 'Remaining'}: ${number(item.remainingHours)} h`);
      else if (kind === 'charges') add(string(item.description) || string(item.type), money(item.amount), `${pl ? 'Pozostało' : 'Remaining'}: ${money(item.amountLeft)}`, `${pl ? 'Termin' : 'Due'}: ${string(item.deadline).slice(0, 10)}`);
      else if (kind === 'payments') add(money(item.amount), string(item.type), string(item.status), string(item.operationDate).slice(0, 10));
      else {
        // Only empty lists have been observed for these resources. Never dump unknown JSON fields.
        const title = item.title ?? item.name ?? item.subjectName ?? item.thesisTitle ?? item.categoryName;
        add(string(title), ...[item.status, item.date, item.startTime, item.endTime, item.room].filter(v => typeof v === 'string'));
      }
    }
    if (petitions && number(data.totalCount) > list.length) add(pl ? `Wyświetlono ${list.length} z ${data.totalCount}` : `Showing ${list.length} of ${data.totalCount}`);
  }
  return { kind, rows };
}
