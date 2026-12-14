import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HOME_URL, displayHost, isPortalUrl, navigationDecision } from '../src/portal/policy.ts';

test('only explicit HTTPS GAKKO and ADFS origins stay inside the app', () => {
  for (const url of [HOME_URL, 'https://gakko.pja.edu.pl/dashboard', 'https://adfs.pjwstk.edu.pl/adfs/oauth2/authorize/?state=secret']) {
    assert.equal(navigationDecision(url), 'internal');
  }
  for (const url of ['https://gakko.pjwstk.edu.pl.evil.test', 'https://evil.test/gakko.pjwstk.edu.pl', 'https://gakko.pjwstk.edu.pl:8443']) {
    assert.equal(navigationDecision(url), 'external');
    assert.equal(isPortalUrl(url), false);
  }
  assert.equal(isPortalUrl('https://adfs.pjwstk.edu.pl'), false);
});

test('unsafe schemes, cleartext and URL credentials are blocked', () => {
  for (const url of ['http://gakko.pjwstk.edu.pl', 'javascript:alert(1)', 'file:///etc/passwd', 'data:text/html,test', 'intent://test', 'gakko-companion://settings', 'https://user:pass@gakko.pjwstk.edu.pl', 'not a URL']) {
    assert.equal(navigationDecision(url), 'blocked', url);
  }
});

test('ordinary external links require a handoff, including other university services', () => {
  for (const url of ['https://planzajec.pjwstk.edu.pl', 'mailto:help@pja.edu.pl', 'tel:+48225844500']) {
    assert.equal(navigationDecision(url), 'external');
  }
});

test('native location display never includes a query, path, or token', () => {
  assert.equal(displayHost('https://adfs.pjwstk.edu.pl/adfs?state=secret#id_token=secret'), 'adfs.pjwstk.edu.pl');
});
