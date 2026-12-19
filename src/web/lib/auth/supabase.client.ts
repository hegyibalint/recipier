import { createClient } from '@supabase/supabase-js';

export const clientId = import.meta.env.MCP_CLIENT_ID;

// Use Supabase's default localStorage so the browser session survives closing a tab.
export const supabase = createClient(
  import.meta.env.SUPABASE_URL,
  import.meta.env.SUPABASE_PUBLISHABLE_KEY,
  { auth: { detectSessionInUrl: false } },
);
