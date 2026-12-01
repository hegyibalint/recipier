import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cloudflare } from '@cloudflare/vite-plugin';
import { defineConfig, loadEnv, type Plugin } from 'vite';

// Dev runs from src/web, but .env and build output belong at the repo root.
const repoRoot = fileURLToPath(new URL('../..', import.meta.url));

export default defineConfig(({ mode, command, isPreview }) => {
  const {
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY,
    DEMO_USER_ID = '',
    MCP_CLIENT_ID = '',
    MCP_RESOURCE_URL = '',
  } = loadEnv(mode, repoRoot, '');

  // Only the dev server can use the local Supabase CLI's HTTP endpoint.
  const project = URL.parse(SUPABASE_URL ?? '');
  const local = command === 'serve' && !isPreview && SUPABASE_URL === 'http://127.0.0.1:54321';
  if (!project || (!local && (project.protocol !== 'https:' || project.origin !== SUPABASE_URL))) {
    throw new Error('SUPABASE_URL must be an HTTPS project origin (or http://127.0.0.1:54321 for local dev).');
  }
  if (!SUPABASE_PUBLISHABLE_KEY?.startsWith('sb_publishable_')) {
    throw new Error('Set SUPABASE_PUBLISHABLE_KEY to an sb_publishable_ key, never a secret or service-role key.');
  }

  const webRoot = resolve(repoRoot, 'src/web');
  const publicSettings = { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, DEMO_USER_ID, MCP_CLIENT_ID };
  return {
    root: webRoot,
    cacheDir: resolve(repoRoot, '.cache/vite'),
    build: { outDir: resolve(repoRoot, '.cache/build'), emptyOutDir: true },
    oxc: { jsx: { runtime: 'automatic' } },

    // Let API handlers own preflight; Vite otherwise answers OPTIONS first.
    server: { cors: false },
    preview: { cors: false },

    // Run the Worker on the same origin as the pages, including in dev.
    plugins: [
      cloudflare({
        configPath: resolve(repoRoot, 'src/api/wrangler.jsonc'),
        viteEnvironment: { name: 'server' },
        persistState: false,
        // Use the deployed _redirects in dev too, so recipe and meal-slot URLs work.
        experimental: { headersAndRedirectsDevModeSupport: true },
      }),
      staticHeaders(project.origin),
    ],

    // Only the explicit public settings are bundled into the browser.
    envPrefix: [],
    define: Object.fromEntries(
      Object.entries(publicSettings).map(([name, value]) => [
        `import.meta.env.${name}`,
        JSON.stringify(value),
      ]),
    ),
    environments: {
      client: {
        build: {
          rolldownOptions: {
            // _redirects maps public URLs to these documents. The Worker has its own entry.
            input: [
              'routes/recipes/page.html',
              'routes/planning/page.html',
              'routes/shopping-list/page.html',
              'routes/recipe-detail/page.html',
              'routes/meal-slot/page.html',
              'routes/login/page.html',
              'routes/connect/page.html',
              'routes/logout/page.html',
            ].map(file => resolve(webRoot, file)),
          },
        },
      },
      // The Worker needs the canonical MCP audience for discovery and token checks.
      server: {
        define: { 'import.meta.env.MCP_RESOURCE_URL': JSON.stringify(MCP_RESOURCE_URL) },
      },
    },
  };
});

// Cloudflare applies _headers to static files even when the Worker doesn't run.
// Generate it at build time so the CSP allows only the configured Supabase origin.
function staticHeaders(supabaseOrigin: string): Plugin {
  return {
    name: 'recipier-static-headers',
    apply: 'build',
    applyToEnvironment: environment => environment.name === 'client',
    generateBundle() {
      const csp = [
        "default-src 'none'",
        "script-src 'self'",
        "style-src 'self'",
        `connect-src 'self' ${supabaseOrigin}`,
        "base-uri 'none'",
        "frame-ancestors 'none'",
        "form-action 'self'",
      ].join('; ');

      this.emitFile({
        type: 'asset',
        fileName: '_headers',
        source: [
          '/*',
          '  Referrer-Policy: no-referrer',
          '  X-Content-Type-Options: nosniff',
          `  Content-Security-Policy: ${csp}`,
          '',
        ].join('\n'),
      });
    },
  };
}
