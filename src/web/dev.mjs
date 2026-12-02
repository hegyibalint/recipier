import { createServer } from 'vite';
import { localStatus } from '../supabase/local-cli.ts';
import { localUser } from '../supabase/local-data.ts';

// Read the live stack after Supabase's dev task succeeds. Never pass its service-role key to Vite.
const { API_URL, PUBLISHABLE_KEY } = await localStatus();
Object.assign(process.env, {
  SUPABASE_URL: API_URL,
  SUPABASE_PUBLISHABLE_KEY: PUBLISHABLE_KEY,
  DEMO_USER_ID: localUser.id,
  MCP_CLIENT_ID: '',
  MCP_RESOURCE_URL: '',
});

// Only this loopback dev server can expose the disposable credentials.
const autoLogin = process.env.RECIPIER_LOCAL_AUTO_LOGIN === '1';
const server = await createServer({
  server: { host: '127.0.0.1', port: 5174, strictPort: true },
  define: autoLogin ? {
    'import.meta.env.LOCAL_LOGIN_EMAIL': JSON.stringify(localUser.email),
    'import.meta.env.LOCAL_LOGIN_PASSWORD': JSON.stringify(localUser.password),
  } : {},
});
await server.listen();
server.printUrls();
