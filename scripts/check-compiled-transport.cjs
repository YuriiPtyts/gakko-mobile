// Runs actual Metro native builds through the same request/response interface as the app.
// Uses only synthetic academic HTML; never reads university credentials or records.
// The compiled JavaScript executes under Node/JSDOM, not on a physical iPhone/Hermes VM.
// Runtime-specific source loss is covered separately by the Hermes regression test.
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');

async function checkPlatform(platform) {
  const base = process.env.METRO_URL || 'http://127.0.0.1:8082';
  const manifestResponse = await fetch(base, { headers: { 'expo-platform': platform, accept: 'application/expo+json' } });
  assert.equal(manifestResponse.status, 200, 'Metro supplies the native manifest');
  const manifest = await manifestResponse.json();
  assert.ok(manifest.launchAsset?.url, `Expo supplies the actual ${platform} launch URL`);
  const url = new URL(manifest.launchAsset.url);
  for (const [key, value] of Object.entries({ lazy: 'false', minify: 'false', modulesOnly: 'true', runModule: 'false' })) url.searchParams.set(key, value);
  url.searchParams.delete('transform.bytecode');
  const response = await fetch(url);
  assert.equal(response.status, 200, `Metro must return a compiled ${platform} bundle`);
  const modules = new Map();
  const context = vm.createContext({
    __DEV__: true, console, setTimeout, clearTimeout, URL, AbortController,
    __d: (factory, id, dependencies, name) => modules.set(id, { factory, dependencies, name, exports: null }),
    $RefreshReg$: () => {}, $RefreshSig$: () => value => value,
  });
  vm.runInContext(await response.text(), context, { timeout: 10000 });
  function load(id) {
    const record = modules.get(id);
    assert.ok(record, `Module ${id} is available`);
    if (record.exports !== null) return record.exports;
    const module = { exports: {} };
    record.exports = module.exports;
    const importDefault = dependency => { const result = load(dependency); return result?.__esModule ? result.default : result; };
    const importAll = dependency => { const result = load(dependency); return result?.__esModule ? result : { ...result, default: result }; };
    record.factory(context, load, importDefault, importAll, module, module.exports, record.dependencies);
    record.exports = module.exports;
    return module.exports;
  }
  const entry = [...modules.entries()].find(([, record]) => record.name === 'src/data/ReadOnlyClient.ts');
  assert.ok(entry, 'Compiled request module is present');
  const { ReadOnlyClient } = load(entry[0]);
  const dom = new JSDOM('', { url: 'https://gakko.pjwstk.edu.pl/dashboard', runScripts: 'outside-only' });
  const grades = `<table id="grades_history_table"><thead><tr>${[
    'Przedmiot', 'Ocena', 'Forma zaliczenia', 'Ilość godzin', 'Data zaliczenia', 'Prowadzący', 'Semestr', 'IdSemestr',
  ].map(text => `<td>${text}</td>`).join('')}</tr></thead><tbody><tr>
    <td><span class="kt-user-card-v2__name">Example course</span><span class="kt-user-card-v2__email">EX</span></td>
    <td>5</td><td>Egzamin</td><td>30</td><td>01.06.2026</td><td>Example Lecturer</td><td>Summer</td><td>1</td>
    </tr></tbody></table>`;
  const fixtures = {
    studentSchedule: { path: '/apiv2/api/student-schedule/week?weekStartDate=2026-12-14', field: 'rows', html: JSON.stringify([
      { date: '2026-12-14T00:00:00', startTime: '10:15:00', endTime: '11:45:00', subjectName: 'Example course', room: 'A101', isReservation: false },
    ]) },
    internships: { path: '/apiv2/api/internships/progress', field: 'rows', html: JSON.stringify({ progressions: [
      { studyName: 'Example course', completedHours: 20, remainingHours: 60, requiredHours: 80, studyId: 1 },
    ] }) },
    dashboard: {
      path: '/dashboard', field: 'schedule',
      html: '<div class="kt-content"><div class="kt-portlet"><h3>Plan zajęć na dziś</h3><div class="kt-widget4__item"><div class="kt-widget4__info"><span class="kt-widget4__title">Example course</span><p class="kt-widget4__text">Room A101</p></div><span class="kt-widget4__number">09:00 – 10:30</span></div></div></div>',
    },
    grades: { path: '/deanery/grades-history', field: 'grades', html: grades },
    announcements: {
      path: '/edux/general-announcements', field: 'announcements',
      html: '<div class="kt-content"><div class="kt-portlet"><div class="kt-widget--project-1"><a class="kt-widget__title">Example notice</a><span class="kt-widget__desc">Example author</span><div class="kt-widget__text"><p>Example body</p><a href="https://example.org/info">Example link</a></div></div></div></div>',
    },
    week: { path: '/apiv2/api/attendance/student/week?weekStartDate=2026-12-14', field: 'lessons', html: JSON.stringify([
      { date: '2026-12-14T00:00:00', startTime: '10:15:00', endTime: '11:45:00', subjectName: 'Example course', subjectCode: 'EX', groupName: 'Example group', room: 'A101', classType: 'Lecture', isRemote: false },
    ]) },
  };
  let resource;
  let expired = false;
  let requests = 0;
  Object.defineProperty(dom.window, 'AbortController', { value: AbortController });
  Object.defineProperty(dom.window, 'fetch', { value: async (path, options) => {
    requests++;
    assert.equal(path, fixtures[resource].path);
    assert.equal(options.method, 'GET');
    assert.equal(options.credentials, 'same-origin');
    assert.equal(options.redirect, 'manual');
    return expired ? { type: 'opaqueredirect', status: 0 } : new Response(fixtures[resource].html);
  } });
  const client = new ReadOnlyClient(script => dom.window.eval(script), `compiled-${platform}-check`);
  Object.defineProperty(dom.window, 'ReactNativeWebView', { value: {
    postMessage: raw => client.receive(raw, dom.window.location.href),
  } });
  try {
    client.connect();
    for (resource of Object.keys(fixtures)) {
      const read = () => resource === 'studentSchedule' ? client.read(resource, undefined, false, undefined, undefined, { week: '2026-12-14' })
        : client.read(resource, resource === 'week' ? '2026-12-14' : undefined);
      const result = await read();
      assert.equal(result.kind, resource);
      assert.equal(result[fixtures[resource].field].length, 1);
      const row = result[fixtures[resource].field][0];
      assert.equal(row.course || row.title, resource === 'announcements' ? 'Example notice' : 'Example course');
      if (resource === 'announcements') assert.equal(row.links[0].url, 'https://example.org/info');
      expired = true;
      await assert.rejects(read(), /SESSION_EXPIRED/);
      expired = false;
    }
    resource = 'dashboard';
    fixtures.dashboard.html = '<div class="kt-content"><div class="kt-portlet"><h3>Plan zajęć na dziś</h3><div class="alert alert-secondary"><div class="alert-text">Plan zajęć na dziś jest pusty</div></div></div></div>';
    assert.equal((await client.read('dashboard')).schedule.length, 0);
    assert.equal(requests, 2 * Object.keys(fixtures).length + 1);
    console.log(`PASS: Metro-compiled ${platform}: academic and service requests, expired sessions and the live empty-day regression.`);
  } finally { client.disconnect(); dom.window.close(); }
}

async function main() {
  for (const platform of process.argv.includes('--all-platforms') ? ['ios', 'android'] : ['ios']) await checkPlatform(platform);
}

main().catch(error => { console.error('FAIL:', error.message); process.exitCode = 1; });
