# Local development with sample data

Run the real app, Supabase Auth, and Postgres locally, without hosted credentials
or an authentication bypass. Requires pnpm (see the [README](../README.md)) and
Docker or Podman. pnpm installs the Node.js runtime with the project dependencies.

Start your container runtime first:

- **Docker:** Start Docker Desktop or the Docker daemon.
- **Podman on Linux:** Run `systemctl --user start podman.socket`. Without systemd,
  run `podman system service --time=0` in another terminal.
- **Podman on macOS:** Run `podman machine start` for your existing machine.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

pnpm runs `src/supabase#dev` first. It starts the local containers, applies pending
migrations, and seeds sample data. Once that succeeds, `src/web#dev` reads the
local settings and starts Vite. The first run downloads container images.
The local CLI uses Docker when available and otherwise detects the Podman API
socket. Set `DOCKER_HOST` to override detection.

- Sign in at <http://127.0.0.1:5174/auth/login>
- Supabase API: <http://127.0.0.1:54321>
- Postgres: `127.0.0.1:55432`
- Email: `dev@recipier.test`
- Password: `recipier-local-only`

Press **F5** in VS Code to start debugging. The default launch,
**Local dev — auto-login**, automatically signs in with the sample account.
From a shell, enable the same mode with `RECIPIER_LOCAL_AUTO_LOGIN=1 pnpm dev`.
Choose **Local dev — login page** or run `pnpm dev` directly to enter the disposable
credentials yourself. Both modes use a real Supabase session and the normal access
policies.

The fixtures include Lemon pasta, Chickpea bowls, Pancakes, Garlic butter,
Chilled tofu, Crispy tofu, Mapo tofu, and Home-style tofu, plus Breakfast and
Dinner mealtimes. Chickpea bowls exercises multiple components and dependencies.
Startup plans the tofu recipes, Pancakes, and Lemon pasta for the current weekend
and prints a shopping-list link. Expand Soft tofu (650 g) to see the Chilled tofu
and Mapo tofu contributions. Firm and hard tofu stay separate, as do generic and
Chinese light soy sauce. Fermented chili bean paste (豆瓣酱) shows the original
packaging name. Butter still shows 3 tbsp + 50 g. The **Extra ingredients** section
starts with sparkling water, mandarins, and roasted seaweed. Remove a recipe's
assignments before deleting it in the UI.

## Isolation and persistence

`src/supabase/local-dev.ts` reads keys from the running **local** CLI stack and refuses
to seed any API other than `http://127.0.0.1:54321`. Its privileged key is used
only in the Node seeding process; the app gets the publishable key and real user
sessions, with the normal RLS policies. It does not modify `.env` or use the
linked hosted project's credentials.

Fixtures live in `src/supabase/local-data.ts`. Edit them and restart `pnpm dev`
to see the updated scenario. Startup refreshes fixture recipe documents by stable
ID, so edits to those sample documents are overwritten. It leaves recipes you
create separately untouched. It restores missing sample mealtimes and shopping
extras without overwriting edits to them. It moves its own sample assignments
to the current weekend without duplicating assignments
already in the same slots. Fixture IDs are separate from the pgTAP test fixtures,
so the database tests can run against the seeded database.
The Vitest fixture tests validate recipe schemas, references, and dependencies.

Vite serves both the pages and the local Worker on one URL. HTTP Supabase is
accepted only for the exact local API URL in dev; production builds require HTTPS.
The local command disables ChatGPT consent and MCP OAuth. To use your own `.env`
settings instead, start Vite directly with `pnpm -C src/web serve`.

## Stop, migrate, or reset

Ctrl+C stops the app; Supabase containers and local data remain available.
Use `local` to run Supabase CLI commands with the same container socket detection:

```sh
# Apply newly added migrations to an already-running local database:
pnpm -C src/supabase run local migration up
# Run database tests:
pnpm -C src/supabase run local test db
# Stop Supabase while preserving data:
pnpm -C src/supabase run local stop
```

To start over, stop the app, run `pnpm -C src/supabase run local db reset`
(destroys local app data), then run `pnpm dev` to recreate the user
and sample rows.
This reset is required once for local databases created before the consolidated
`20261107120000_initial_schema.sql` baseline; `migration up` cannot upgrade the
old history to the baseline. See [database setup](database.md) for fresh
hosted installations. The automatic SQL seeder remains disabled so CI can validate
migrations against an empty database. Supabase CLI v3 targets the local database
by default. Never add `--remote` to the reset command for this workflow.
