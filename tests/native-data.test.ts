import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { parsePortalDocument } from '../src/data/parsePortalDocument.ts';

test('today’s timetable is read from the verified GAKKO dashboard structure', t => {
  const dom = new JSDOM(`<div class="kt-content"><div class="kt-portlet">
    <h3 class="kt-portlet__head-title">Plan zajęć na dziś</h3>
    <div class="kt-widget4__item"><div class="kt-widget4__info">
      <span class="kt-widget4__title">Example course</span>
      <p class="kt-widget4__text">Sala A101 · ćwiczenia</p>
    </div><span class="kt-widget4__number">09:00 – 10:30</span></div>
    </div></div>`);
  t.after(() => dom.window.close());
  assert.deepEqual(parsePortalDocument(dom.window.document, 'dashboard'), {
    kind: 'dashboard',
    schedule: [{ course: 'Example course', details: 'Sala A101 · ćwiczenia', time: '09:00 – 10:30' }],
  });
});

test('grade history exposes academic fields, not markup or hidden credentials', t => {
  const dom = new JSDOM(`<table id="grades_history_table"><thead><tr>
    <td>Przedmiot</td><td>Ocena</td><td>Forma zaliczenia</td><td>Ilość godzin</td>
    <td>Data zaliczenia</td><td>Prowadzący</td><td>Semestr</td><td>IdSemestr</td>
    </tr></thead><tbody><tr><td><span class="kt-user-card-v2__name">Example course</span>
    <span class="kt-user-card-v2__email">EX</span></td><td>4,5</td><td>Egzamin</td>
    <td>30</td><td>15.06.2026</td><td>Example Lecturer</td><td>2025/26 letni</td><td>123</td>
    </tr></tbody></table><input name="__RequestVerificationToken" value="secret">`);
  t.after(() => dom.window.close());
  assert.deepEqual(parsePortalDocument(dom.window.document, 'grades'), {
    kind: 'grades', grades: [{ course: 'Example course', code: 'EX', grade: '4,5', assessment: 'Egzamin',
      hours: '30', date: '15.06.2026', lecturer: 'Example Lecturer', semester: '2025/26 letni' }],
  });
});

test('announcements become readable native text, without executing embedded markup', t => {
  const dom = new JSDOM(`<div class="kt-content"><div class="kt-portlet"><div class="kt-widget--project-1">
    <a class="kt-widget__title">Example announcement</a><span class="kt-widget__desc">Example author</span>
    <span class="kt-widget__text"><p>First paragraph.</p><ul><li>One item.</li></ul>
    <script>window.secret='not content'</script><img src="https://tracker.invalid"></span>
    </div></div></div>`);
  t.after(() => dom.window.close());
  assert.deepEqual(parsePortalDocument(dom.window.document, 'announcements'), {
    kind: 'announcements', announcements: [{ title: 'Example announcement', author: 'Example author', body: 'First paragraph.\n• One item.', links: [] }],
  });
});

test('changed timetable markup is an error, not a misleading empty day', t => {
  const dom = new JSDOM('<div class="kt-content"><div class="kt-portlet"><h3>Plan zajęć na dziś</h3><div class="new-widget">Data moved</div></div></div>');
  t.after(() => dom.window.close());
  assert.throws(() => parsePortalDocument(dom.window.document, 'dashboard'), /UNSUPPORTED_MARKUP/);
});

test('authentication pages cannot be mistaken for empty academic data', t => {
  const dom = new JSDOM('<form><input type="password"></form>');
  t.after(() => dom.window.close());
  for (const resource of ['dashboard', 'grades', 'announcements'] as const) {
    assert.throws(() => parsePortalDocument(dom.window.document, resource), /UNSUPPORTED_MARKUP/);
  }
});

test('changed announcement markup and timetable error alerts cannot masquerade as empty data', t => {
  const announcements = new JSDOM('<div class="kt-content"><h3 class="kt-subheader__title">Ogłoszenia ogólne</h3><div class="new-cards">Moved content</div></div>');
  const timetable = new JSDOM('<div class="kt-content"><div class="kt-portlet"><h3>Plan zajęć na dziś</h3><div class="alert alert-danger"><span class="alert-text">Nie udało się pobrać zajęć.</span></div></div></div>');
  t.after(() => { announcements.window.close(); timetable.window.close(); });
  assert.throws(() => parsePortalDocument(announcements.window.document, 'announcements'), /UNSUPPORTED_MARKUP/);
  assert.throws(() => parsePortalDocument(timetable.window.document, 'dashboard'), /UNSUPPORTED_MARKUP/);
});

test('grade history requires the full verified column mapping and a body', t => {
  const headers = ['Przedmiot', 'Ocena', 'Forma zaliczenia', 'Ilość godzin', 'Data zaliczenia', 'Prowadzący', 'Semestr', 'IdSemestr'];
  const make = (values: string[], body: string) => new JSDOM(`<table id="grades_history_table"><thead><tr>${values.map(v => `<td>${v}</td>`).join('')}</tr></thead>${body}</table>`);
  const missingBody = make(headers, '');
  const movedColumns = make([...headers.slice(0, 5), 'Semestr', 'Prowadzący', 'IdSemestr'], '<tbody></tbody>');
  t.after(() => { missingBody.window.close(); movedColumns.window.close(); });
  assert.throws(() => parsePortalDocument(missingBody.window.document, 'grades'), /UNSUPPORTED_MARKUP/);
  assert.throws(() => parsePortalDocument(movedColumns.window.document, 'grades'), /UNSUPPORTED_MARKUP/);
});

test('explicit empty-state messages remain legitimate empty academic data', t => {
  const timetable = new JSDOM('<div class="kt-content"><div class="kt-portlet"><h3>Plan zajęć na dziś</h3><div class="alert alert-secondary"><span class="alert-text">Brak zajęć na dziś.</span></div></div></div>');
  const announcements = new JSDOM('<div class="kt-content"><h3 class="kt-subheader__title">Ogłoszenia ogólne</h3><div class="alert alert-secondary"><span class="alert-text">Brak ogłoszeń.</span></div></div>');
  t.after(() => { timetable.window.close(); announcements.window.close(); });
  assert.deepEqual(parsePortalDocument(timetable.window.document, 'dashboard'), { kind: 'dashboard', schedule: [] });
  assert.deepEqual(parsePortalDocument(announcements.window.document, 'announcements'), { kind: 'announcements', announcements: [] });
});

test('the live empty-day message is valid data, not unsupported markup', t => {
  const dom = new JSDOM(`<div class="kt-content"><div class="kt-portlet">
    <h3 class="kt-portlet__head-title">Plan zajęć na dziś</h3>
    <div class="kt-portlet__body"><div class="alert alert-secondary"><div class="alert-icon"></div>
      <div class="alert-text">Plan zajęć na dziś jest pusty</div>
    </div></div></div></div>`);
  t.after(() => dom.window.close());
  assert.deepEqual(parsePortalDocument(dom.window.document, 'dashboard'), { kind: 'dashboard', schedule: [] });
});
test('English Home distinguishes empty latest marks from missing panels and reads only visible test metadata', t => {
  const dom = new JSDOM(`<main class="kt-content">
    <div class="kt-portlet"><h3>Schedule for today</h3><div class="alert"><div class="alert-text">Schedule for today is empty</div></div></div>
    <div class="kt-portlet"><h3>Latest marks</h3><div class="alert"><div class="alert-text">No marks yet</div></div></div>
    <div class="kt-portlet"><h3>Tasks to do</h3><div class="alert"><div class="alert-text">Unexpected error</div></div></div>
    <div class="kt-portlet"><h3>Tests to do</h3><a class="kt-notification__item"><div class="kt-notification__item-title">Quiz</div>
    <div class="kt-notification__item-time">Course<br><span id="test_timer_1"></span></div></a><div class="modal">Private</div></div>
    <script>countdownTimer(new Date('2027-01-03T16:30:00'), 'test_timer_1', 'en')</script></main>`);
  t.after(() => dom.window.close());
  assert.deepEqual(parsePortalDocument(dom.window.document, 'dashboard'), { kind: 'dashboard', schedule: [], feeds: {
    marks: [], tests: [{ title: 'Quiz', details: 'Course', due: '2027-01-03T16:30:00' }],
  } });
});
