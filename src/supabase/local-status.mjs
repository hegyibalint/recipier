import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export function localStatus() {
  const databaseDir = fileURLToPath(new URL('.', import.meta.url));
  const status = JSON.parse(execFileSync('pnpm', ['-C', databaseDir, '--silent', 'run', 'local', 'status', '-o', 'json'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  }));
  if (status.API_URL !== 'http://127.0.0.1:54321' || !status.PUBLISHABLE_KEY?.startsWith('sb_publishable_')) {
    throw new Error('Expected the local Supabase CLI to report http://127.0.0.1:54321 and a publishable key.');
  }
  return status;
}
