import { createServer } from 'vite';
import { localUser } from '../supabase/local-data.ts';
import { localStatus } from '../supabase/local-status.mjs';

// Read the live stack after Supabase's dev task succeeds. Never pass its service-role key to Vite.
const { API_URL, PUBLISHABLE_KEY } = localStatus();
Object.assign(process.env, {
  SUPABASE_URL: API_URL,
  SUPABASE_PUBLISHABLE_KEY: PUBLISHABLE_KEY,
  DEMO_USER_ID: localUser.id,
  MCP_CLIENT_ID: '',
  MCP_RESOURCE_URL: '',
});

const server = await createServer({ server: { host: '127.0.0.1', port: 5174, strictPort: true } });
await server.listen();
server.printUrls();
