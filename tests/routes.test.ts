import assert from 'node:assert/strict';
import { test } from 'vitest';
import worker from '../app/worker';

const request = (path: string, method = 'GET') => worker.fetch(new Request('https://recipes.example' + path, { method }));

test('the API dispatches methods on its public URLs without a page router', async () => {
  const routes = {
    '/api/mealtimes': 'GET, HEAD, POST, PATCH',
    '/api/mealtimes/sample': 'PATCH, DELETE',
    '/api/meal-plan': 'GET, HEAD, POST',
    '/api/meal-plan/sample': 'PATCH, DELETE',
    '/api/shopping-list': 'POST',
    '/api/shopping-list-extras': 'GET, HEAD, POST, PATCH, DELETE',
  };
  for (const [path, methods] of Object.entries(routes)) {
    const response = await request(path, 'PUT');
    assert.equal(response.status, 405, path);
    assert.equal(response.headers.get('Allow'), methods, path);
    assert.equal(response.headers.get('Cache-Control'), 'private, no-store');
  }
});

test('unknown API URLs return a JSON 404, never an HTML document', async () => {
  for (const path of ['/api', '/api/unknown', '/api/mealtimes/sample/extra']) {
    const response = await request(path);
    assert.equal(response.status, 404);
    assert.equal(response.headers.get('Content-Type'), 'application/json');
  }
  const head = await request('/api/not-found', 'HEAD');
  assert.equal(head.status, 404);
  assert.equal(head.body, null);
});
