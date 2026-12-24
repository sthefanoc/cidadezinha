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
contains only a title screen at this checkpoint. For local preview run
`npm exec -w apps/web -- vite preview` and open the printed local address.

The build needs no credentials. The service must call `readEnvironment(process.env)` before
listening. Copy `.env.example` to an ignored root `.env` for local use and pass it to Node with
`--env-file=.env`. Set DATABASE_URL to a disposable PostgreSQL database and PORT to 1–65535
(default 3000). Keep test data separate and never expose server settings to Vite.

## Remaining foundation work

CZ-005 through CZ-008 must document actual service startup and health probes, migrations,
PostgreSQL version, browser installation, language switching and CI as they land.
No service listener, database migration or playable game ships with CZ-004.

Before deployment, back up PostgreSQL and rehearse restoration to an isolated staging database. Verify active
snapshots and pinned rules after restore. Apply compatible migrations before service changes. Roll back only
to a build that reads every active snapshot. Record recovery commands and execution evidence in the release guide.

## Continuous integration

The GitHub Actions job `check` runs the workspace commands above on pull requests
to staging and production and on pushes to both branches. It uses read-only repository
access and no production secrets. Extend the job with protocol, locale, disposable
PostgreSQL and browser checks as those capabilities land.
