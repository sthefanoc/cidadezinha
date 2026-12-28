# Development setup

## Workspace foundation

Clone staging in an isolated directory. Use Node.js 24.22.3 (see `.nvmrc`) and npm 11.19.1.
From the repository root run

```sh
npm ci
npm run check
npm audit --audit-level=high
```

The aggregate command runs Biome format and lint checks, strict TypeScript project builds,
the Vite production build, Node tests and dependency tree validation. Audit needs registry access.
Use `npm run format -- --write` for code formatting. Check Markdown links and whitespace separately.
Server and library output lives in each package's `dist`. The client build in `apps/web/dist`
renders the bilingual room and game interface. Use the same-origin service below to verify both probes.

The build needs no credentials. The service calls `readEnvironment(process.env)` before
listening. Copy `.env.example` to an ignored root `.env` for local use and pass it to Node with
`--env-file=.env`. Set DATABASE_URL to a disposable PostgreSQL database and PORT to 1–65535
(default 3000). Keep test data separate and never expose server settings to Vite.

## Storage and language checks

Follow the [PostgreSQL 17 setup](../db/README.md) to create a fresh database,
apply the migration and run constraints against a disposable container.
Switch between English and Português on the [sample card](languages.md).
Reload to verify that the saved language overrides the browser preference.

## Same-origin service

After building with npm run build, copy .env.example to .env and run npm start.
Open http://localhost:3000 and check /health for HTTP liveness. The page sets
data-service on the html element to ready only after both HTTP and Socket.IO
probes succeed. Database availability is outside this liveness check.
Set PUBLIC_ORIGIN to the exact external HTTPS origin without a trailing slash
when using a proxy. Forward WebSocket upgrades. Local development defaults to
http://localhost on the configured PORT. See [room entry](room-entry.md) and [table play](table.md) for the multiplayer journey.

Run npx playwright install --with-deps chromium and npm run browser after the
build for the production browser smoke test on port 3187. For an existing
Chromium executable set CHROMIUM_PATH to its absolute path instead.

Before deployment, back up PostgreSQL and rehearse restoration to an isolated staging database. Verify active
snapshots and pinned rules after restore. Apply compatible migrations before service changes. Roll back only
to a build that reads every active snapshot. Record recovery commands and execution evidence in the release guide.

## Continuous integration

The GitHub Actions job `check` runs the workspace commands above on pull requests
to staging and production and on pushes to both branches. It uses read-only repository
access and no production secrets. It verifies locale and protocol behavior, migrates an isolated
PostgreSQL 17 instance, tests constraints and runs the Chromium suite and isolated restore rehearsal.

For the full browser suite set TEST_DATABASE_URL to an isolated migrated database named
`cidadezinha_test` and keep application data separate. The [operator guide](operations.md)
covers production builds, health checks and recovery.
