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

  // Deep links serve their own documents without redirecting to a shared shell.
  const pages = {
    '/': 'My recipes',
    '/recipes/12345678-1234-4234-8234-123456789abc': 'Recipe',
    '/planning': 'Planning',
    '/planning/2026-11-06/12345678-1234-4234-8234-123456789abc': 'Meal slot',
    '/shopping-list': 'Shopping list',
    '/auth/login': 'Sign in',
    '/auth/connect?authorization_id=example': 'ChatGPT access',
    '/auth/logout': 'Sign out',
  };
  const entries = new Set();
  for (const [path, title] of Object.entries(pages)) {
    const response = await request(path);
    assert.equal(response.status, 200, path);
    assert.match(response.headers.get('Content-Type'), /^text\/html/, path);
    assert.match(response.headers.get('Content-Security-Policy'), /script-src 'self';/, path);
    const html = await response.text();
    assert.ok(html.includes(`<title>${title} · `), path);
    const [entry, ...others] = [...html.matchAll(/<script\b[^>]*\bsrc="(\/assets\/[^"\s]+\.js)"/g)];
    assert.ok(entry && others.length === 0, `Expected one entry script for ${path}`);
    assert.ok(!entries.has(entry[1]), `Entry script is shared by two documents: ${path}`);
    entries.add(entry[1]);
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
