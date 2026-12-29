import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

const storageMap = new Map();
globalThis.window = {
  localStorage: {
    getItem: (k) => (storageMap.has(k) ? storageMap.get(k) : null),
    setItem: (k, v) => storageMap.set(k, String(v)),
    removeItem: (k) => storageMap.delete(k),
  },
};

const {
  fetchGroups,
  getStoredToken,
  loginUser,
  saveStoredToken,
  setUnauthorizedHandler,
} = await import('../src/utils/api.js');

beforeEach(() => {
  storageMap.clear();
  setUnauthorizedHandler(null);
});

test('Protected API calls attach Bearer JWT and auto-logout on 401', async () => {
  saveStoredToken('valid.jwt.token');

  let capturedAuthHeader = '';
  let logoutReason = '';
  setUnauthorizedHandler((msg) => {
    logoutReason = msg;
  });

  // 1. Successful protected request sends Bearer token
  globalThis.fetch = async (_url, opts) => {
    capturedAuthHeader = opts.headers.Authorization;
    return {
      ok: true,
      status: 200,
      headers: { get: () => 'application/json' },
      json: async () => [],
    };
  };

  await fetchGroups();
  assert.equal(capturedAuthHeader, 'Bearer valid.jwt.token');
  assert.equal(logoutReason, '');

  // 2. 401 on protected request clears token and invokes unauthorized handler
  globalThis.fetch = async () => ({
    ok: false,
    status: 401,
    headers: { get: () => 'application/json' },
    json: async () => ({ error: 'Session expired. Please log in again.' }),
  });

  await assert.rejects(() => fetchGroups(), /Session expired/);
  assert.equal(getStoredToken(), '');
  assert.equal(logoutReason, 'Session expired. Please log in again.');
});

test('401 on login does not trigger session-expired auto-logout handler', async () => {
  let triggered = false;
  setUnauthorizedHandler(() => {
    triggered = true;
  });

  globalThis.fetch = async () => ({
    ok: false,
    status: 401,
    headers: { get: () => 'application/json' },
    json: async () => ({ error: 'Invalid email or password.' }),
  });

  await assert.rejects(
    () => loginUser({ email: 'a@b.com', password: 'wrong' }),
    /Invalid email or password/
  );
  assert.equal(triggered, false);
});
