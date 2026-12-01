import { spawnSync } from 'node:child_process';
import { createConnection } from 'node:net';

const args = process.argv.slice(2);
const env = { ...process.env };

// Each local task resolves the same container endpoint for startup and status.
if (!env.DOCKER_HOST && spawnSync('docker', ['info'], { stdio: 'ignore' }).status !== 0) {
  env.DOCKER_HOST = await podmanHost();
}

const result = spawnSync('supabase', ['--workdir', '..', ...args], {
  env,
  // Startup prints local credentials to stdout. Only status needs to return them to the seeder.
  stdio: ['inherit', args[0] === 'start' ? 'ignore' : 'inherit', 'inherit'],
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;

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
