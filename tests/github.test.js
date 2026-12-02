import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { fetchProfile, isValidUsername, GitHubError } from '../src/github.js';

function memoryStorage() {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
}

function fakeFetch(routes, calls = []) {
  return async (url) => {
    calls.push(url);
    const path = url.replace('https://api.github.com', '');
    const hit = Object.entries(routes).find(([prefix]) => path.startsWith(prefix));
    const [status, body, headers = {}] = hit ? hit[1] : [404, {}];
    return {
      status,
      ok: status >= 200 && status < 300,
      json: async () => body,
      headers: { get: (k) => headers[k.toLowerCase()] ?? null },
    };
  };
}

describe('isValidUsername', () => {
  test('aceita nomes válidos e recusa inválidos', () => {
    for (const ok of ['octocat', 'a', 'gabriel-lara', 'A1-b2']) assert.ok(isValidUsername(ok), ok);
    for (const bad of ['', '-abc', 'abc-', 'a--b', 'com espaço', 'x'.repeat(40), '../etc']) assert.ok(!isValidUsername(bad), bad);
  });
});

describe('fetchProfile', () => {
  const routes = {
    '/users/octo/repos': [200, [{ name: 'r' }]],
    '/users/octo/events': [200, [{ type: 'PushEvent' }]],
    '/users/octo': [200, { login: 'octo', public_repos: 1 }],
  };

  test('junta perfil, repositórios e eventos (3 páginas)', async () => {
    const calls = [];
    const data = await fetchProfile('@octo', { fetchImpl: fakeFetch(routes, calls), storage: memoryStorage() });
    assert.equal(data.user.login, 'octo');
    assert.equal(data.repos.length, 1);
    assert.equal(data.events.length, 3);
    assert.equal(calls.length, 5);
  });

  test('usa o cache na segunda chamada', async () => {
    const calls = [];
    const storage = memoryStorage();
    await fetchProfile('octo', { fetchImpl: fakeFetch(routes, calls), storage });
    await fetchProfile('OCTO', { fetchImpl: fakeFetch(routes, calls), storage });
    assert.equal(calls.length, 5);
  });

  test('falha nos eventos não derruba a retrospectiva', async () => {
    const data = await fetchProfile('octo', {
      fetchImpl: fakeFetch({ ...routes, '/users/octo/events': [500, {}] }),
      storage: memoryStorage(),
    });
    assert.deepEqual(data.events, []);
  });

  test('erros com mensagens amigáveis', async () => {
    await assert.rejects(fetchProfile('ninguem', { fetchImpl: fakeFetch({}), storage: memoryStorage() }), { kind: 'not-found' });
    await assert.rejects(fetchProfile('-x-', { fetchImpl: fakeFetch({}) }), { kind: 'invalid' });
    const reset = String(Math.floor(Date.now() / 1000) + 600);
    await assert.rejects(
      fetchProfile('octo', { fetchImpl: fakeFetch({ '/users/octo': [403, {}, { 'x-ratelimit-reset': reset }] }), storage: memoryStorage() }),
      (err) => err instanceof GitHubError && err.kind === 'rate-limit' && /10 min/.test(err.message),
    );
    await assert.rejects(
      fetchProfile('octo', { fetchImpl: async () => { throw new TypeError('offline'); }, storage: memoryStorage() }),
      { kind: 'network' },
    );
  });
});
