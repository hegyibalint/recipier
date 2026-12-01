# Recipier

Recipier is an AI-first recipe and ingredient system. It can be used to:

- **Save recipes from ChatGPT.** Keep ingredients, quantities, and preparation
  steps together in a recipe you can come back to.
- **Browse your recipes.** Search by name or description and open a recipe to
  see its ingredients and steps.
- **Plan your week.** Set up mealtimes like breakfast or dinner, then assign
  recipes to them on the calendar.
- **Shop from your meal plan.** Pick dates to get a grouped ingredient list.

## MCP

Connect ChatGPT through the
[Model Context Protocol](https://modelcontextprotocol.io/specification/latest)
to list, read, save, and update recipes or turn your meal plan’s ingredient
list into practical buying instructions. Meal planning stays in the web app.

## Try it locally

Install [pnpm 12.25.1](https://pnpm.io/installation) and start Docker or Podman.
pnpm provisions the locked Node.js 24 runtime; no separate Node install is
needed. If this checkout was previously installed with npm, remove the old
`node_modules/` first.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open <http://127.0.0.1:5174> and sign in with the disposable credentials printed
in your terminal. No hosted account is needed. The local setup does not connect
to ChatGPT. See the [local development guide](docs/local-development.md).

## Host your own instance

Recipier uses **Supabase** for sign-in and storage. **Cloudflare** serves the
Vite-built HTML and JavaScript for each page and runs a Worker for the HTTP API
and MCP endpoint on the same origin.

1. Set up a Supabase project and an app account, then apply the
   [database migrations](docs/database.md).
2. Fill in your project settings using [`.env.example`](.env.example) and deploy
   the Worker with `pnpm run deploy` or the [GitHub deployment workflow](docs/deployment.md).
3. To connect ChatGPT, configure Supabase OAuth with `/auth/connect` as the
   authorization path. Follow the
   [MCP setup guide](docs/mcp.md#self-hosted-mcp-setup) to
   register the callback and make the token audience match your Worker’s `/mcp`
   URL.

## Find the code

- [`src/web/`](src/web/) — pages in `routes/`, each with its HTML, JSX, styles, and tests. Shared UI lives in `components/` and shared browser logic in `lib/`.
- [`src/api/`](src/api/) — Worker, HTTP routes, domain services, and MCP tools.
- [`src/common/`](src/common/) — schemas, types, and pure helpers shared by the web and API.
- [`src/supabase/`](src/supabase/) — database migrations, access policies, and SQL tests.
- [`tests/`](tests/) — cross-project checks and shared test fixtures.
- [`docs/`](docs/) — setup guides and specifications.
