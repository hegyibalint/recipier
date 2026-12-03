# Deploy the Worker with GitHub Actions

Pull requests and pushes to `main` run `pnpm build` and then `pnpm test` with
public test settings. `pnpm test` runs type checks, Vitest, and HTTP smoke tests
against the build. A separate job applies migrations and tests a fresh local
database. Both jobs must pass before **Deploy Worker** can publish from `main`.
The deployment job rebuilds with production settings, dry-runs the bundle, deploys,
and smoke-tests the live app. You can also run it manually from `main`.

To run the application checks locally, use `pnpm build` then `pnpm test` with
`.env` or exported settings from [`.env.example`](../.env.example). For Vitest
alone, run `pnpm test:unit` without building.

Vite writes the static frontend to `.cache/build/client` and the API Worker to
`.cache/build/server`. Wrangler deploys both together. The asset rewrites in
`src/web/public/_redirects` serve the app entry (`src/web/pages/app.html`) for
known workspace URLs, so React Router handles both direct visits and in-app
navigation. Auth URLs serve separate documents from `src/web/pages/`. Each HTML
entry starts its router from `src/web/routes/`. API and MCP paths go to `src/api/worker.ts`
instead, as configured in `src/api/wrangler.jsonc`. From the repository root,
`pnpm run deploy` builds and publishes both together. To verify the bundle
without publishing, run `pnpm run deploy --dry-run`.

## Configure the production environment

In **Settings → Environments**, create `production` and restrict deployments to
`main`. Leave required reviewers disabled for automatic releases. Set these
environment variables:

| Variable | Value |
| --- | --- |
| `FRONTEND_URL` | Canonical HTTPS Worker origin, without a trailing slash |
| `CLOUDFLARE_ACCOUNT_ID` | Account that owns the Worker |
| `SUPABASE_URL` | HTTPS origin of your Supabase project |
| `SUPABASE_PUBLISHABLE_KEY` | Project's `sb_publishable_…` browser key |
| `DEMO_USER_ID` | UUID of the allowed application user |
| `MCP_CLIENT_ID` | UUID of the registered public OAuth client |

Add `CLOUDFLARE_API_TOKEN` as an **environment secret**, using a token scoped to
Worker deployments in that account. Do not commit it. This workflow does not
require a Supabase access token or database password.

## Before the first run

- Set up the database and [MCP OAuth configuration](mcp.md#self-hosted-mcp-setup)
  separately. For an existing service, verify its schema, OAuth client, and token
  audience already match the Worker settings. The public migrations contain
  fixture OAuth identifiers; do not apply them as-is to the existing production
  database or reset it as part of the cutover.
- If another repository or Git integration deploys this Worker, disable that
  deployment trigger before running this workflow. A GitHub concurrency group
  does not coordinate runs across repositories.
- The workflow does not apply production database migrations. Coordinate any
  schema changes the new Worker requires before pushing it to `main`.
- After the first deployment's smoke tests pass, verify real sign-in and an
  authenticated MCP request.
