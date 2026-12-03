import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { loadEnv, preview } from 'vite';

const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const { SUPABASE_URL, MCP_RESOURCE_URL, DEMO_USER_ID, MCP_CLIENT_ID } = loadEnv('production', repoRoot, '');
const deployedOrigin = process.argv[2];
const server = deployedOrigin ? null : await preview({
  configFile: fileURLToPath(new URL('../src/web/vite.config.ts', import.meta.url)),
  preview: { host: '127.0.0.1', port: 0 },
});
try {
  const origin = deployedOrigin || server.resolvedUrls.local[0];
  // Cloudflare can briefly serve the previous Worker version after publishing.
  const attempts = deployedOrigin ? 7 : 1;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      await smoke(origin);
      break;
    } catch (error) {
      if (attempt === attempts) throw error;
      console.warn(`Live smoke check ${attempt}/${attempts} failed: ${error.message}. Retrying in 5s.`);
      await delay(5_000);
    }
  }
} finally {
  await server?.close();
}

async function smoke(origin) {
  const request = (path, redirect = 'error') => fetch(new URL(path, origin), {
    redirect, signal: AbortSignal.timeout(20_000),
  });

  const workspacePaths = [
    '/', '/?q=soup',
    '/recipes/12345678-1234-4234-8234-123456789abc',
    '/planning?week=2026-11-02&day=2026-11-06',
    '/planning/2026-11-06/12345678-1234-4234-8234-123456789abc/',
    '/shopping-list/', '/shopping-list?mode=all',
  ];
  const authPages = {

    '/auth/login': 'Sign in · Recipier Invite-Only Beta',
    '/auth/connect?authorization_id=example': 'ChatGPT access · Recipier',
    '/auth/logout': 'Sign out · Recipier',
  };
  const entries = new Map();
  for (const [path, title] of [...workspacePaths.map(path => [path, 'Recipier']), ...Object.entries(authPages)]) {
    const response = await request(path);
    assert.equal(response.status, 200, path);
    assert.match(response.headers.get('Content-Type'), /^text\/html/, path);
    assert.match(response.headers.get('Content-Security-Policy'), /script-src 'self';/, path);
    const html = await response.text();
    assert.ok(html.includes(`<title>${title}</title>`), path);
    const [entry, ...others] = [...html.matchAll(/<script\b[^>]*\bsrc="(\/assets\/[^"\s]+\.js)"/g)];
    assert.ok(entry && others.length === 0, `Expected one entry script for ${path}`);
    if (entries.has(title)) {
      assert.equal(entry[1], entries.get(title), `Expected the same workspace entry for ${path}`);
    } else {
      assert.ok(![...entries.values()].includes(entry[1]), `Expected a separate entry for ${path}`);
      entries.set(title, entry[1]);
    }
  }
  const legacy = await request('/meals', 'manual');
  assert.equal(legacy.status, 302);
  assert.equal(new URL(legacy.headers.get('Location'), origin).pathname, '/planning');
  assert.equal((await request('/missing-page')).status, 404);

  // HTTP requests stay with the API even on the same origin as the pages.
  const missing = await request('/api/not-a-route');
  assert.equal(missing.status, 404);
  assert.match(missing.headers.get('Content-Type'), /^application\/json/);
  assert.equal((await request('/api/mealtimes')).status, 401);
  const metadataPath = '/.well-known/oauth-protected-resource/mcp';
  const discovery = await request(metadataPath);
  if (MCP_RESOURCE_URL) {
    assert.equal(discovery.status, 200);
    const metadata = await discovery.json();
    assert.equal(metadata.resource, MCP_RESOURCE_URL);
    assert.deepEqual(metadata.authorization_servers, [`${SUPABASE_URL}/auth/v1`]);
  } else {
    assert.equal(discovery.status, 503);
  }

  const mcp = await request('/mcp');
  if (MCP_RESOURCE_URL && DEMO_USER_ID && MCP_CLIENT_ID) {
    assert.equal(mcp.status, 401);
    assert.equal(mcp.headers.get('WWW-Authenticate'),
      `Bearer resource_metadata="${new URL(metadataPath, MCP_RESOURCE_URL).href}"`);
  } else {
    assert.equal(mcp.status, 503);
  }
  console.log('Static documents, API routing, and MCP checks passed.');
}
