# Development setup

## Governance bootstrap

At the initial governance checkpoint the repository contains documents only.
Use Git and an authorized GitHub account. In a fresh directory run

```sh
git clone --branch staging https://github.com/sthefanoc/cidadezinha.git
cd cidadezinha
git status --short --branch
git rev-parse HEAD
git ls-files
```

Expect a clean staging checkout tracking origin/staging. Compare the SHA against the assigned base before editing.
Use a separate checkout or worktree per worker. See [testing](testing.md) for documentation checks.
There is no application start command or database migration at this checkpoint.

## Foundation handoff

M0 must replace this section with tested commands from a clean checkout. Pin a supported Node.js runtime
and package manager, commit its lockfile and document the PostgreSQL version and Playwright browser installation.
Provide a safe example environment and validate configuration at startup. Use separate disposable development
and test databases. Keep local credentials outside Git and production secrets in the authorized environment.

Document locked installation, empty database creation, migration, local startup, URL and health probe,
bilingual sample rendering, aggregate checks, production build and production-mode startup. Verify the
[service boundaries](architecture.md) under the same origin. Record supported versions and actual outcomes.

Before deployment, back up PostgreSQL and rehearse restoration to an isolated staging database. Verify active
snapshots and pinned rules after restore. Apply compatible migrations before service changes. Roll back only
to a build that reads every active snapshot. Record recovery commands and execution evidence in the release guide.
