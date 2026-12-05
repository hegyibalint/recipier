# Database setup

Use a fresh Supabase project for self-hosting. The migrations in
[`src/supabase/migrations/`](../src/supabase/migrations/) define the recipe schema, planning tables, access rules,
and OAuth hook. Do not apply this baseline over an existing Recipier database
without a separately reviewed migration plan.

For local development, use [the local setup](local-development.md). To run just
the database tests, install the project dependencies, start Docker, and run
from the repository root. The `cli` script uses the project's pinned Supabase CLI
and points it at `src/supabase/`:

```sh
pnpm -C src/supabase run cli db start
pnpm -C src/supabase run cli test db
```

For a fresh hosted project, install the project dependencies, authenticate the
Supabase CLI, and link the project you intend to use:

```sh
pnpm -C src/supabase run cli link --project-ref <your-project-ref>
pnpm -C src/supabase run cli db push --remote --dry-run
pnpm -C src/supabase run cli db push --remote
```

Review the dry run before applying it. Disable public sign-ups and anonymous
sign-ins in Supabase Auth, then provision application accounts with email and
password credentials. Any non-anonymous account in the project can sign in;
row-level security isolates each user's data. For ChatGPT integration, configure
your own client and resource as described in [MCP setup](mcp.md#self-hosted-mcp-setup).
