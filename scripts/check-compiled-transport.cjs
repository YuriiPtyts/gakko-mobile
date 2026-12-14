// Runs the actual Metro iOS build through the same request/response interface as the app.
// Uses only synthetic academic HTML; never reads university credentials or records.
// The compiled JavaScript executes under Node/JSDOM, not on a physical iPhone/Hermes VM.
// Runtime-specific source loss is covered separately by the Hermes regression test.
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');

async function main() {
  const base = process.env.METRO_URL || 'http://127.0.0.1:8082';
  const manifestResponse = await fetch(base, { headers: { 'expo-platform': 'ios', accept: 'application/expo+json' } });
  const manifest = await manifestResponse.json();
  assert.ok(manifest.launchAsset?.url, 'Expo supplies the actual iOS launch URL');
  const url = new URL(manifest.launchAsset.url);
  for (const [key, value] of Object.entries({ lazy: 'false', minify: 'false', modulesOnly: 'true', runModule: 'false' })) url.searchParams.set(key, value);
  url.searchParams.delete('transform.bytecode');
  const response = await fetch(url);
  assert.equal(response.status, 200, 'Metro must return a compiled iOS bundle');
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
  const fixture = `<table id="grades_history_table"><thead><tr>${[
    'Przedmiot', 'Ocena', 'Forma zaliczenia', 'Ilość godzin', 'Data zaliczenia', 'Prowadzący', 'Semestr', 'IdSemestr',
  ].map(text => `<td>${text}</td>`).join('')}</tr></thead><tbody><tr>
    <td><span class="kt-user-card-v2__name">Example course</span><span class="kt-user-card-v2__email">EX</span></td>
    <td>5</td><td>Egzamin</td><td>30</td><td>01.06.2026</td><td>Example Lecturer</td><td>Summer</td><td>1</td>
    </tr></tbody></table>`;
  Object.defineProperty(dom.window, 'AbortController', { value: AbortController });
  Object.defineProperty(dom.window, 'fetch', { value: async (path, options) => {
    assert.equal(path, '/deanery/grades-history');
    assert.equal(options.method, 'GET');
    return new Response(fixture);
  } });
  const client = new ReadOnlyClient(script => dom.window.eval(script), 'compiled-ios-check');
  Object.defineProperty(dom.window, 'ReactNativeWebView', { value: {
    postMessage: raw => client.receive(raw, dom.window.location.href),
  } });
  try {
    client.connect();
    const result = await client.read('grades');
    assert.equal(result.kind, 'grades');
    assert.equal(result.grades.length, 1);
    assert.equal(result.grades[0].course, 'Example course');
    console.log('PASS: Metro-compiled iOS request returns parsed grade data.');
  } finally { client.disconnect(); dom.window.close(); }
}

main().catch(error => { console.error('FAIL:', error.message); process.exitCode = 1; });
