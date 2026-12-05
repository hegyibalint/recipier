import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { localStatus } from '../supabase/local-cli.ts';

// Read the live stack after Supabase's dev task succeeds. Never pass its service-role key to Vite.
const { API_URL, PUBLISHABLE_KEY } = await localStatus();
Object.assign(process.env, {
  SUPABASE_URL: API_URL,
  SUPABASE_PUBLISHABLE_KEY: PUBLISHABLE_KEY,
  MCP_CLIENT_ID: '',
  MCP_RESOURCE_URL: '',
});

// Only this loopback dev server, with Supabase verified by localStatus(), can select auto-login.
const autoLogin = process.env.RECIPIER_LOCAL_AUTO_LOGIN === '1';
const server = await createServer({
  server: { host: '127.0.0.1', port: 5174, strictPort: true },
  resolve: {
    alias: autoLogin ? {
      '#login/auto-login': fileURLToPath(new URL('./routes/login/auto-login.local.ts', import.meta.url)),
    } : {},
  },
});
await server.listen();
server.printUrls();
