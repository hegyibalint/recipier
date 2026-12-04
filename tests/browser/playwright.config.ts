import { fileURLToPath } from 'node:url';
import { defineConfig } from '@playwright/test';
import { demoUserId, supabaseOrigin } from './settings';

const port = 4173;
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: '.',
  outputDir: '../../.cache/playwright',
  use: { baseURL, browserName: 'chromium', trace: 'retain-on-failure' },
  webServer: {
    command: `pnpm -C src/web run serve --port ${port} --strictPort`,
    cwd: fileURLToPath(new URL('../..', import.meta.url)),
    url: baseURL,
    env: {
      SUPABASE_URL: supabaseOrigin,
      SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_browser_test',
      DEMO_USER_ID: demoUserId,
    },
  },
});
