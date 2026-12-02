import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { createConnection } from 'node:net';
import { dirname, resolve } from 'node:path';

// Use this workspace's pinned CLI even when the caller is in src/web.
const require = createRequire(import.meta.url);
const cliManifest = require.resolve('supabase/package.json');
const cli = resolve(dirname(cliManifest), require(cliManifest).bin.supabase);

type LocalCli = (args: string[], output?: 'inherit' | 'pipe' | 'ignore') => string;

export async function localCli(): Promise<LocalCli> {
  const env = { ...process.env };
  if (!env.DOCKER_HOST && spawnSync('docker', ['info'], { stdio: 'ignore' }).status !== 0) {
    env.DOCKER_HOST = await podmanHost();
  }

  return (args, output = 'inherit') => {
    const result = spawnSync(process.execPath, [cli, '--workdir', '..', ...args], {
      cwd: import.meta.dirname,
      env,
      encoding: 'utf8',
      stdio: ['inherit', output, 'inherit'],
    });
    if (result.error) throw result.error;
    if (result.status !== 0) throw new Error(`supabase ${args[0]} failed (${result.signal ?? `exit ${result.status}`}).`);
    return result.stdout ?? '';
  };
}

export async function localStatus(run?: LocalCli) {
  const supabase = run ?? await localCli();
  const { API_URL, PUBLISHABLE_KEY, SERVICE_ROLE_KEY } = JSON.parse(supabase(['status', '-o', 'json'], 'pipe')) as {
    API_URL?: string;
    PUBLISHABLE_KEY?: string;
    SERVICE_ROLE_KEY?: string;
  };
  if (API_URL !== 'http://127.0.0.1:54321' || !PUBLISHABLE_KEY?.startsWith('sb_publishable_')) {
    throw new Error('Expected the local Supabase CLI to report http://127.0.0.1:54321 and a publishable key.');
  }
  return { API_URL, PUBLISHABLE_KEY, SERVICE_ROLE_KEY };
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const supabase = await localCli();
  // Startup prints local credentials to stdout; only the seeder needs the privileged key.
  supabase(args, args[0] === 'start' ? 'ignore' : 'inherit');
}

async function podmanHost() {
  const linux = process.platform === 'linux';
  // Native Linux Podman doesn't need a VM. macOS uses the machine's forwarded socket.
  const args = linux
    ? ['info', '--format', '{{.Host.RemoteSocket.Path}}']
    : ['machine', 'inspect', '--format', '{{.ConnectionInfo.PodmanSocket.Path}}'];
  const result = spawnSync('podman', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  const path = result.status === 0 ? result.stdout.trim() : '';
  if (!path) {
    throw new Error('No Docker or Podman endpoint found. Start your container runtime or set DOCKER_HOST.');
  }

  // A stale socket file can still exist after the API service stops.
  const listening = await new Promise(resolve => {
    const socket = createConnection(path);
    socket.once('connect', () => { socket.destroy(); resolve(true); });
    socket.once('error', () => resolve(false));
  });
  if (!listening) {
    const start = linux ? 'systemctl --user start podman.socket' : 'podman machine start';
    throw new Error(`Podman is installed, but its API socket at ${path} is not reachable. Run \`${start}\` or set DOCKER_HOST.`);
  }
  return `unix://${path}`;
}
