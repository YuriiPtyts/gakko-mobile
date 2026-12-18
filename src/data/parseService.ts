import type { CourseModule, Reader, ServiceData, ServiceRow } from './serviceReads.ts';

/** Runs inside the university session. Only the displayed fields leave the page. */
export function parseService(kind: Reader, body: string, pl: boolean, parseHtml: (source: string) => Document, courseId?: number, section?: CourseModule, lookup = false): ServiceData {
  const rows: ServiceRow[] = [];
  const attempts = new Map<Element, NonNullable<ServiceRow['results']>>();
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
    if (kind === 'courseList' && section === 'tests') {
      for (const card of doc.querySelectorAll('.kt-widget__top')) {
        const action = card.querySelector('.kt-widget__desc a');
        const test = action?.getAttribute('data-target')?.match(/^#active_test_list_(\d+)$/)?.[1];
        const modal = test ? doc.getElementById(`active_test_list_${test}`) : null;
        const results = [];
        for (const a of modal ? modal.querySelectorAll('tbody a[href]') : action ? [action] : []) {
          const path = (a.getAttribute('href') ?? '').replace(/^https:\/\/gakko\.(?:pjwstk|pja)\.edu\.pl\//, '/');
          const match = path.match(/^\/edux\/(\d+)\/tests\/(\d+)\/result\/\d+$/);
          if (!match || Number(match[1]) !== courseId || (test && test !== match[2])) continue;
          const cells = a.closest('tr')?.cells;
          results.push({ path, label: cells ? [text(cells[0]), text(cells[3])].filter(Boolean).join(' · ') : '' });
        }
        if (results.length) attempts.set(card, results);
        card.setAttribute('data-status', text(card.querySelector('.kt-widget__desc button[disabled]')));
      }
    }
    doc.querySelectorAll('.modal,[hidden],.kt-hidden,.d-none').forEach(e => e.remove());
    if (kind === 'helpTopics') {
      for (const option of doc.querySelectorAll('.kt-content select#select-category option:not([disabled])')) {
        if (/^\d+$/.test(option.getAttribute('value') ?? '')) add(text(option));
      }
    }
    if (kind === 'contactDetails') {
      for (const [selector, label] of [['input[type=email][disabled]', pl ? 'Email kontaktowy' : 'Contact email'], ['input#phone-number[type=number]', pl ? 'Numer telefonu' : 'Phone number']]) {
        const field = doc.querySelector(`.kt-content .form-group ${selector}`);
        const value = field?.getAttribute('value')?.trim();
        if (value && !field?.closest('.blurred') && value.length <= 254) add(label, value);
      }
    }
    doc.querySelectorAll('script,style,iframe,svg,button,input,select,textarea,.modal,[hidden],.kt-hidden,.d-none,.btn,.kt-user-card-v2__pic').forEach(e => e.remove());
    return doc;
  }
  if (/^\s*</.test(body)) {
    if (kind === 'studentSchedule') fail();
    const doc = clean(body);
    const content = doc.querySelector('.kt-content') ?? fail();
    if (kind === 'courseList' && courseId !== undefined) {
      if (!Number.isSafeInteger(courseId) || courseId <= 0) fail();
      const base = `/edux/${courseId}`;
      const link = (node: Element) => (node.getAttribute('href') ?? '').replace(/^https:\/\/gakko\.(?:pjwstk|pja)\.edu\.pl\//, '/');
      const menu = Array.from(doc.querySelectorAll('.kt-aside-menu a[href]'));
      if (!menu.some(a => link(a) === base)) fail();
      if (!section) {
        for (const key of ['materials', 'tests']) {
          const entry = menu.find(a => link(a) === `${base}/${key}`);
          if (entry) add(key, text(entry.querySelector('.kt-badge')));
        }
      } else if (section === 'materials') {
        for (const pane of content.querySelectorAll('.tab-pane[id^="v-pills-"]')) {
          const folder = text(Array.from(content.querySelectorAll('.nav-link')).find(a => link(a) === '#' + pane.id)) || text(pane.querySelector('h3'));
          for (const file of pane.querySelectorAll('.kt-widget4__item')) {
            const name = file.querySelector('.kt-widget4__username');
            if (!name) continue;
            add(text(name), text(file.querySelector('.kt-widget4__text')));
            const row = rows[rows.length - 1];
            row.folder = folder;
            const path = link(name);
            if (path.startsWith(base + '/') && /^\/edux\/\d+\/materials\/download\/\d+$/.test(path)) row.path = path;
          }
        }
        if (!rows.length && !content.querySelector('.tab-pane,.alert-text')) fail();
      } else {
        for (const card of content.querySelectorAll('.kt-widget--user-profile-3')) {
          const top = card.querySelector('.kt-widget__top') ?? fail();
          const fields = Array.from(card.querySelectorAll('.kt-widget__bottom .kt-widget__details'), field =>
            [text(field.querySelector('.kt-widget__title')), text(field.querySelector('.kt-widget__value'))].filter(Boolean).join(': '));
          add(text(top.querySelector('.kt-widget__username')), text(top.querySelector('.kt-widget__subhead')), top.getAttribute('data-status') ?? '', ...fields);
          const row = rows[rows.length - 1];
          row.score = text(top.querySelector('.kt-widget__pic'));
          if (attempts.has(top)) row.results = attempts.get(top);
        }
        if (!rows.length && !content.querySelector('.alert-text')) fail();
      }
      return { kind, rows };
    }
    if (content.querySelector('.alert-danger')) fail();
    if (kind === 'helpTopics') {
      if (!rows.length) fail();
    } else if (kind === 'personalData') {
      add(text(content.querySelector('.kt-widget__username')));
      const src = content.querySelector('.kt-widget__media img')?.getAttribute('src') ?? '';
      if (src.length <= 300000 && /^data:image\/(png|jpeg);base64,(?:\/9j\/|iVBORw0KGgo)[A-Za-z0-9+/]*={0,2}$/.test(src)) {
        rows[0].portrait = src.replace(/^data:image\/png;base64,(?=\/9j\/)/, 'data:image/jpeg;base64,');
      }
      for (const tr of content.querySelectorAll('table tbody tr')) {
        const cells = tr.querySelectorAll('td');
        if (cells.length === 2 && text(cells[0]) && text(cells[1])) add(text(cells[0]), text(cells[1]));
      }
      const fields = ['First name', 'Middle name', 'Last name', 'Birth surname', 'Payment account', '', 'PESEL', 'Date of birth', 'Document type', 'Document number', 'Place of birth', 'Citizenship', 'Father’s name', 'Mother’s name'];
      const polish = ['Pierwsze imię', 'Drugie imię', 'Nazwisko', 'Nazwisko rodowe', 'Indywidualny numer konta bankowego do wpłat', '', 'Numer PESEL', 'Data urodzenia', 'Rodzaj dokumentu', 'Numer dokumentu', 'Miasto urodzenia', 'Obywatelstwo', 'Imię ojca', 'Imię matki'];
      for (const group of content.querySelectorAll('.kt-widget12__info')) {
        const label = text(group.querySelector('.kt-widget12__desc'));
        const value = group.querySelector('.kt-widget12__value');
        if (!label || !value) continue;
        const index = polish.indexOf(label);
        const hidden = value.closest('.blurred') || /bank|account|konto|konta/i.test(label);
        add(!pl && index >= 0 ? fields[index] : label, hidden ? (pl ? 'Ukryte' : 'Hidden') : text(value) || '—');
      }
    } else if (kind === 'invoice') {
      for (const card of content.querySelectorAll('.kt-portlet')) {
        if (card.querySelector('.radio-rounded')?.closest('.kt-portlet') === card) add(text(card.querySelector('h3')), text(card.querySelector('.text-muted')));
      }
      if (!rows.length) fail();
    } else {
      if (kind === 'studiesHistory') {
        for (const group of content.querySelectorAll('.kt-widget13__item')) {
          const label = text(group.querySelector('.kt-widget13__desc'));
          if (label) add(label, text(group.querySelector('.kt-widget13__text')) || '—');
        }
      }
      const selector = kind === 'courseList' ? 'table[id^="tab_semester_table_"]' : kind === 'curriculum' ? '#curriculum_table' : 'table';
      const tables = Array.from(content.querySelectorAll<HTMLTableElement>(selector));
      const alert = text(content.querySelector('.alert-text'));
      const empty = (kind === 'issueList' || kind === 'archivedIssues') && /^(brak zgłoszeń do wyświetlenia|no issues to display)[.!]?$/i.test(alert)
        || kind === 'obligations' && /^(brak dokumentów do dostarczenia|no documents to deliver)[.!]?$/i.test(alert);
      if (!tables.length && !empty && !rows.length) fail();
      for (const table of tables) {
        const headers = Array.from(table.tHead?.rows ?? []).map(row => Array.from(row.cells, text)).find(row => row.length) ?? [];
        const semester = table.closest('.tab-pane')?.id;
        const term = semester && /^[\w-]+$/.test(semester) ? text(content.querySelector(`a[href="#${semester}"]`)) : '';
        if (!headers.length || !table.tBodies.length) fail();
        for (const tr of table.tBodies[0].rows) {
          const cells = Array.from(tr.cells);
          if (cells.length !== headers.length) fail();
          if (kind === 'courseList') {
            const name = tr.querySelector('a.kt-user-card-v2__name');
            const match = name?.getAttribute('href')?.match(/^(?:https:\/\/gakko\.(?:pjwstk|pja)\.edu\.pl)?\/edux\/([1-9]\d*)\/?$/);
            const id = Number(match?.[1]);
            if (!name || !Number.isSafeInteger(id)) return fail();
            const badge = text(name.querySelector('.kt-badge'));
            name.querySelectorAll('.kt-badge').forEach(e => e.remove());
            add(text(name), term, text(tr.querySelector('.kt-user-card-v2__email')), ...cells.slice(1).map(text));
            rows[rows.length - 1].courseId = id;
            if (badge) rows[rows.length - 1].badge = badge;
            continue;
          }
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
  if (kind === 'studentSchedule') {
    if (!Array.isArray(data)) fail();
    for (const item of data) {
      if (lookup) {
        if (!Number.isSafeInteger(item.id) || item.id < 1) fail();
        add(string(item.displayName), string(item.description ?? ''));
        rows[rows.length - 1].targetId = item.id;
        continue;
      }
      const date = string(item.date).slice(0, 10);
      const start = string(item.startTime), end = string(item.endTime);
      if (item.date !== `${date}T00:00:00` || !/^\d{4}-\d\d-\d\d$/.test(date) || !Number.isFinite(Date.parse(date))
        || new Date(date).toISOString().slice(0,10) !== date || typeof item.isReservation !== 'boolean'
        || ![start,end].every(t => /^(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d$/.test(t)) || end <= start) fail();
      const reservation = item.isReservation ? (pl ? 'Rezerwacja' : 'Reservation') : '';
      add([string(item.subjectCode ?? ''), string(item.subjectName ?? '')].filter(Boolean).join(' – ') || reservation,
        [string(item.classType ?? ''), reservation].filter(Boolean).join(' · '));
      rows[rows.length - 1].slot = { date, start: start.slice(0,5), end: end.slice(0,5), building: string(item.building ?? ''), room: string(item.room ?? ''), group: string(item.groupName ?? '') };
    }
  } else if (kind === 'attendance') {
    if (Array.isArray(data)) {
      for (const item of data) {
        const { classId, markedMeetings: marked, totalMeetings: total, absentCount: absent, excusedCount: excused, cancelledCount: cancelled } = item;
        if (![classId, marked, total, absent, excused, cancelled].every(n => Number.isSafeInteger(n) && n >= 0)
            || !classId || marked > total || absent + excused > marked) fail();
        const rawType = string(item.classType), group = string(item.groupName);
        const type = pl ? rawType : rawType === 'Ćwiczenia' ? 'Tutorial' : rawType === 'Wykład' ? 'Lecture' : rawType === 'Lektorat' ? 'Language class' : rawType;
        add([string(item.subjectCode), string(item.subjectName)].filter(Boolean).join(' – '), [type, group].filter(Boolean).join(' · '));
        const date = string(item.nextClassDate ?? '').slice(0, 10);
        const times = [item.startTime, item.endTime].map(t => string(t ?? '').slice(0, 5));
        const past = item.pastMeetings;
        rows[rows.length - 1].meeting = {
          type, group, room: item.isRemote === true ? (pl ? 'Zdalnie' : 'Remote') : string(item.room ?? ''),
          date: /^\d{4}-\d\d-\d\d$/.test(date) && Number.isFinite(Date.parse(date)) && !date.startsWith('0001') ? date : '',
          time: times.every(t => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t)) ? times.join(' – ') : '',
          ...(Number.isSafeInteger(past) && past >= 0 && past <= total ? { upcoming: total - past } : {}),
        };
        // GAKKO includes late arrivals among attended meetings. Unmarked classes are not absences.
        rows[rows.length - 1].attendance = { classId, present: marked - absent - excused, absent, excused, cancelled, marked, total };
      }
    } else {
      if (!Array.isArray(data.records)) fail();
      for (const record of data.records) {
        const date = string(record.date);
        const start = string(record.startTime);
        const end = string(record.endTime);
        if (!/^\d{4}-\d\d-\d\dT00:00:00$/.test(date) || ![start,end].every(t => /^(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d$/.test(t))) fail();
        const status = record.statusId;
        const label = status == null ? (pl ? 'Nie zaznaczono' : 'Not marked')
          : status === 1 ? (pl ? 'Obecność' : 'Present') : status === 2 ? (pl ? 'Nieobecność' : 'Absent')
          : status === 4 ? (pl ? 'Obecność (spóźnienie)' : 'Present (late)') : (pl ? 'Inny status w GAKKO' : 'Other GAKKO status');
        add(`${date.slice(0, 10)} · ${start.slice(0, 5)}–${end.slice(0, 5)}`, label);
      }
    }
  } else if (kind === 'assessmentRules') {
    if (Array.isArray(data.items)) {
      for (const item of data.items) {
        const published = item.publicationStatus === 'published';
        add(string(item.subjectName), [string(item.classType), string(item.classMode), string(item.groups)].filter(Boolean).join(' · '),
          string(item.teacherName ?? ''), published ? string(item.publishedAt).slice(0,10) : (pl ? 'Nieopublikowane' : 'Not published'));
        if (published) {
          if (!Number.isSafeInteger(item.classId) || item.classId <= 0) fail();
          rows[rows.length - 1].ruleId = item.classId;
        }
      }
      if (number(data.totalItems) > rows.length) add(pl ? `Wyświetlono ${rows.length} z ${data.totalItems}` : `Showing ${rows.length} of ${data.totalItems}`);
    } else {
      const doc = clean(string(data.text));
      doc.body.querySelectorAll('br,li,p,div').forEach(node => node.append('\n'));
      add(string(data.subjectName), doc.body.textContent?.trim() || fail());
    }
  } else if (kind === 'petitionManuals') {
    if (!Array.isArray(data.manuals)) fail();
    for (const item of data.manuals) {
      if (typeof item.visible !== 'boolean') fail();
      if (!item.visible) continue;
      const field = (name: string) => string((!pl && item['english' + name]) || item['polish' + name] || '');
      const doc = clean(field('StudentManual'));
      doc.body.querySelectorAll('br,li,p,div').forEach(node => node.append('\n'));
      add(field('Name'), field('PetitionCategory'), field('DescriptionStrippedHtml'), doc.body.textContent?.trim().replace(/\n{3,}/g, '\n\n') ?? '');
    }
  } else if (kind === 'appointmentOffices' || kind === 'internshipStudies') {
    if (!Array.isArray(data)) fail();
    for (const item of data) {
      if (kind === 'appointmentOffices') add(string(item.name));
      else {
        if (typeof item.departmentHasLock !== 'boolean') fail();
        const notice = (!pl && item.departmentLockAnnouncementEng) || item.departmentLockAnnouncement;
        add(string(item.name), item.departmentHasLock ? (pl ? 'Ograniczenia' : 'Restrictions') : '',
          item.departmentHasLock && notice ? text(clean(string(notice)).body) : '');
      }
    }
  } else if (kind === 'fees') {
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
