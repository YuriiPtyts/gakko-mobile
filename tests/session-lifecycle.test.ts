import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SessionLifecycle } from '../src/session/SessionLifecycle.ts';

test('canceling sign-in rejects its late completion and any subsequent old-attempt events', () => {
  const session = new SessionLifecycle();
  const first = session.begin('login');
  assert.equal(session.accepts(first, true), true);
  session.cancel();
  assert.equal(session.accepts(first, true), false);
  const second = session.begin('login');
  assert.notEqual(first, second);
  assert.equal(session.accepts(first), false);
  assert.equal(session.accepts(second, true), true);
  const logout = session.begin('logout');
  assert.equal(session.accepts(logout), true);
  assert.equal(session.accepts(logout, true), false);
});
