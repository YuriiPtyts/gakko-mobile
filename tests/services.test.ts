import assert from 'node:assert/strict';
import { test } from 'node:test';
import { services } from '../src/data/services.ts';
import { safeBrowserUrl } from '../src/data/browserLinks.ts';
import { dictionaries } from '../src/i18n/messages.ts';

test('the hub includes every top-level service in the supplied sidebar, with translated destinations', () => {
  const ids = ['dashboard', 'bonsai', 'edux', 'regulations', 'deanery', 'classes', 'petitions', 'appointments', 'survey', 'internships', 'mobility', 'diploma', 'schedule', 'helpdesk', 'software', 'email', 'suggester', 'recruitment'];
  assert.deepEqual(services.map(service => service.id), ids);
  assert.equal(new Set(services.map(service => service.id)).size, services.length);
  for (const service of services) {
    assert.ok(dictionaries.en[service.title]);
    assert.ok(dictionaries.pl[service.title]);
    assert.ok(service.destinations.length);
    for (const destination of service.destinations) {
      assert.ok(dictionaries.en[destination.label]);
      assert.ok(dictionaries.pl[destination.label]);
      if ('url' in destination) {
        assert.equal(safeBrowserUrl(destination.url), destination.url);
        assert.doesNotMatch(destination.url, /\/(submit|create|new-issue)(\/|$)/);
      } else assert.ok(['/', '/grades', '/announcements', '/timetable'].includes(destination.route));
    }
  }
});
