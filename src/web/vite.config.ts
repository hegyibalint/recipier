import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cloudflare } from '@cloudflare/vite-plugin';
import { defineConfig, loadEnv, type Plugin } from 'vite';

const repoRoot = fileURLToPath(new URL('../..', import.meta.url));

export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, repoRoot, '');
  const project = new URL(env.SUPABASE_URL || '');
  const localDevelopment = command === 'serve' && mode === 'sandbox';
  if (localDevelopment) {
    if (env.SUPABASE_URL !== 'http://127.0.0.1:54321') {
      throw new Error('Local development must use http://127.0.0.1:54321. From the repo root, run pnpm -C src/tools dev.');
    }
  } else if (project.protocol !== 'https:' || project.origin !== env.SUPABASE_URL) {
    throw new Error('SUPABASE_URL must be an HTTPS project origin.');
  }
  if (!env.SUPABASE_PUBLISHABLE_KEY?.startsWith('sb_publishable_')) {
    throw new Error('Set a modern SUPABASE_PUBLISHABLE_KEY in .env. Never use a secret/service-role key.');
  }

  if (env.MCP_RESOURCE_URL) {
    const resource = new URL(env.MCP_RESOURCE_URL);
    if (resource.protocol !== 'https:' || env.MCP_RESOURCE_URL !== resource.origin + '/mcp') {
      throw new Error('MCP_RESOURCE_URL must be an HTTPS application URL ending in /mcp.');
    }
  }

  // Expose exactly these public values, not every variable sharing their prefixes.
  const publicSettings = ['SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY', 'DEMO_USER_ID', 'MCP_CLIENT_ID'];
  return {
    root: resolve(repoRoot, 'src/web'),
    cacheDir: resolve(repoRoot, '.cache/vite'),
    build: { outDir: resolve(repoRoot, '.cache/build'), emptyOutDir: true },
    input: [
      'index.html', 'planning.html', 'shopping-list.html',
      'templates/recipe.html', 'templates/meal-slot.html',
      'auth/login.html', 'auth/connect.html', 'auth/logout.html',
    ],
    oxc: { jsx: { runtime: 'automatic' } },
    // Let API handlers own preflight; Vite otherwise answers OPTIONS first.
    server: { cors: false },
    preview: { cors: false },
    plugins: [cloudflare({
      configPath: resolve(repoRoot, 'src/api/wrangler.jsonc'),
      viteEnvironment: { name: 'server' },
      persistState: false,
      experimental: { headersAndRedirectsDevModeSupport: true },
    }), staticHeaders(project.origin)],
    envPrefix: [],
    define: {
      ...Object.fromEntries(publicSettings.map(name => [
        `import.meta.env.${name}`, JSON.stringify(env[name] ?? ''),
      ])),
      // Only the exact local sandbox dev server can expose disposable login credentials.
      'import.meta.env.LOCAL_DEV_LOGIN': JSON.stringify(localDevelopment ? env.LOCAL_DEV_LOGIN ?? '' : ''),
    },
    environments: {
      server: { define: { 'import.meta.env.MCP_RESOURCE_URL': JSON.stringify(env.MCP_RESOURCE_URL ?? '') } },
    },
  };
});

function staticHeaders(supabaseOrigin: string): Plugin {
  return {
    name: 'recipier-static-headers',
    apply: 'build',
    applyToEnvironment: environment => environment.name === 'client',
    generateBundle() {
      const csp = [
        "default-src 'none'", "script-src 'self'", "style-src 'self'",
        `connect-src 'self' ${supabaseOrigin}`, "base-uri 'none'", "frame-ancestors 'none'", "form-action 'self'",
      ].join('; ');
      this.emitFile({ type: 'asset', fileName: '_headers', source: [
        '/*',
        '  Referrer-Policy: no-referrer',
        '  X-Content-Type-Options: nosniff',
        `  Content-Security-Policy: ${csp}`,
        '',
      ].join('\n') });
    },
  };
}
