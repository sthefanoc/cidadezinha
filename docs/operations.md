# Running a private Cidadezinha service

Run one persistent Node process with one persistent PostgreSQL 17 database. The same origin serves files, HTTP requests and WebSocket upgrades. Static hosting alone cannot run the game. Presence and rate limits are in memory, so keep one replica and avoid overlapping deployments. Stop the old process before starting its replacement. Schedule a maintenance window for this brief interruption.

## Isolated rehearsal

With Docker running, from a clean checkout of the reviewed SHA run

```sh
docker build -t cidadezinha:candidate .
ops/rehearse cidadezinha:candidate
```

The image builds with the locked workspace and runs as the unprivileged node user. The rehearsal creates a temporary PostgreSQL container without network access, hosts the app in its network namespace, migrates an empty database and seeds a three-seat game after one ranking. It checks HTTP liveness and the client bundle, backs up the database, restores into an empty second database and intentionally rejects a second restore. Expect “Expected a fresh database” once. It compares the game snapshot before and after startup and exercises a projection and a second ranking in memory. The temporary containers and database volume are removed at exit.

The one-image run checks restart compatibility. Before a real rollback use `ops/rehearse cidadezinha:candidate cidadezinha:previous` with the exact trusted previous image built from a compatible release. Repeat on a restricted copy of actual active versions before cutover. Reject the rollback if any active rules, schema, receipts or snapshot formats cannot be read. Earlier milestones without the current game or recovery support are unsuitable rollback targets.

## Configuration

| Setting | Value |
| --- | --- |
| DATABASE_URL | Private PostgreSQL URL with explicit database name. Store as a runtime secret. Percent-encode credentials. Use a dedicated app role with DML privileges only. |
| PUBLIC_ORIGIN | Exact browser origin, for example `https://town.example.org`, without a path or trailing slash. Only localhost and 127.0.0.1 support plain HTTP for testing. |
| PORT | Platform port, default 3000. Forward HTTP and WebSocket upgrades on this same port. |
| NODE_ENV | production in the final image. |

Never put the database URL in a Vite variable, build argument, repository, ticket or command line. Use private networking and verified TLS where supported. Require verified TLS over any untrusted link. Set a short retention policy for access logs and suppress request bodies, cookies, private selections and invite URLs.

## Railway pilot

A provider account, explicit authorization and a cost limit are prerequisites for hosting. Check [current prices](https://railway.com/pricing) before provisioning. Account for subscription minimums, two services, CPU, memory, persistent storage, backup retention and network transfer. Set alerts and a spending limit before inviting players. Hard stops can interrupt matches. A project copy and extra environments can add charges.

### Select a build

For a human beta, first integrate the reviewed container tooling into staging. Freeze the exact validated staging SHA on a dedicated pilot branch, confirm that it contains the Dockerfile and the features under test, then disable automatic deployments. Record that SHA with the playtest results. The production branch may still lack the Dockerfile or game features at this stage. Use separate pilot credentials, URL, database and synthetic test data. Do not connect the pilot to production.

For the subsequent production launch use the approved production SHA after milestone promotion, with its own infrastructure and backups. Recheck the Dockerfile and repeat the smoke tests. A successful pilot cannot establish the production deployment status.

### Provision the selected build

1. Create an isolated project with a PostgreSQL 17 service and persistent volume. Keep database and app in the same region. Verify who manages upgrades and backups. Prefer managed PostgreSQL with private connectivity when provider maintenance is required. Keep public database access disabled.
2. Using a trusted administration session on the private network, provision a dedicated database, perform the migration below and grant the application role access. Verify backups. Never point tests at this database.
3. Add one service from the selected frozen commit at the repository root. Use the Dockerfile, no custom start command, one replica, no sleeping and manual deployments. Generate a Railway HTTPS domain. Configure the variables above using private service connection details for the application role. Use the platform PORT. Set the health path to `/health`. Keep the public domain stable so session cookies continue to work.
4. Verify the image revision, DNS and certificate. Confirm the proxy passes the original Origin and supports WebSocket upgrades. Avoid connection draining overlap with an old service. A second live server could pause games on startup. Monitor a test invitation from an unrelated network before sharing more widely.
5. Open the HTTPS URL in three separate browser profiles. Switch one to Portuguese, create a room, join, exchange chat, ready up, start, pause, reconnect and resume. Revoke an invitation and verify an outsider is denied. Repeat on a phone. Record only sanitized timings, device types, SHA and outcomes.

A green `curl -fsS https://town.example.org/health` reports HTTP liveness. Replace the hostname. Separately check the database and the browser journey. For repeated failures inspect the actual scheme and port, blocked WebSocket upgrades, database reachability, available storage, connection count and hourly rejection, disconnect and transaction counters. Clients behind a proxy may share rate limits. Do not trust arbitrary forwarded addresses.

## Provisioning and migration

Use a dedicated schema owner with PostgreSQL 17 client tools. Set PGHOST, PGPORT, PGUSER and PGDATABASE explicitly. Supply credentials through a protected PGPASSFILE (mode 0600) and the provider TLS settings. The following assumes an administrator has created the owner and a separate login named cz_app.

```sh
export PGDATABASE=cidadezinha
createdb "$PGDATABASE"
ops/database init
psql -X -v ON_ERROR_STOP=1 <<'SQL'
GRANT CONNECT ON DATABASE cidadezinha TO cz_app;
GRANT USAGE ON SCHEMA public TO cz_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO cz_app;
SQL
ops/database check
```

Skip createdb when a dedicated empty database is already provisioned. The init operation applies [001](../db/migrations/001_foundation.sql) exactly once. Record the migration and SHA in the release log. Before each upgrade, take and verify a backup, rehearse new migrations and both images on a copy, apply only outstanding compatible migrations in order, review grants on added tables and then replace the service. Stop on SQL errors. Preserve old rules for all pinned games.

## Backup and restore

Schedule daily encrypted backups and a backup before each migration. Test restoring on a schedule. If daily loss is unacceptable, configure provider point-in-time recovery. Store snapshots off the service volume in restricted encrypted storage with a defined expiry. They contain private game state and messages. Never upload a dump to GitHub. Use trusted dumps only.

```sh
ops/database check
snapshot="/secure/backups/cz-$(date -u +%Y%m%dT%H%M%SZ)"
ops/database backup "$snapshot"
export PGDATABASE=cidadezinha_restore
createdb "$PGDATABASE"
ops/database restore "$snapshot"
ops/database check
```

The parent backup directory must exist. Use a separate isolated target host for drills when available. Restore excludes ownership and grants. Reapply the app grants above with the correct target name. Compare room counts, active rules versions and revisions, verify private hands in a synthetic session, and check that the backup timestamp meets the recovery objective. After a restore consider expired rooms, revoked invites and sessions that might have been resurrected. Quarantine affected data until access is reconciled.

Prefer a compatible application rollback using the current database. For actual data loss, stop writers, retain an untouched snapshot, restore to a new database, validate it and obtain owner approval for any lost interval. Switch DATABASE_URL only after validation. Restart one service, verify reconnect and ask all players to confirm before continuing. Retain the old database isolated until the recovery decision is final.

## Release record

Verify reviewed task SHAs, required CI, secret hygiene, no unresolved critical or high-severity defects and independent QA. Freeze staging and promote through a dedicated branch per [AGENTS.md](../AGENTS.md). Confirm production tree, CI and runtime health. Record the exact production SHA, release tag, migration, backup time, rollback target, playtest evidence and approved public URL separately. Mark any unperformed human playtest or deployment explicitly.

## Rehearsal evidence

[CI run 51789020306](https://github.com/sthefanoc/cidadezinha/actions/runs/51789020306) built the Dockerfile and passed the single-image rehearsal at PR head `1f36091`. A separate local PostgreSQL 17 drill used candidate `2ec29df` and rollback `c4f8ba0`, each compiled after a clean offline install from the unchanged lockfile. The two Node 24.22.3 images used flattened runtime files and read-only host system libraries to fit the worker disk limit. The candidate created an active v1 snapshot with one private ranking. Restoration to an empty database succeeded, a repeat restore was rejected, and the older service paused the restored match on startup. The game snapshot stayed identical and the restored engine projected a private hand and accepted a second ranking in memory. Both HTTP checks passed. This exercises data compatibility across these two builds only. Repeat with the actual release images before a live rollback.

## Private pilot bootstrap

For a dedicated empty PostgreSQL 17 database, a single temporary Railway service
can run [ops/pilot.Dockerfile](../ops/pilot.Dockerfile) from the reviewed pilot
commit. Keep its source root at the repository root. Disable retries and public
networking. Supply secrets only at runtime via private variable references.

- `ADMIN_DATABASE_URL` uses `postgresql://user:password@host:port/database`
  with a private DNS name, a simple database name and URL-safe credentials.
  System databases, query strings and percent escapes are unsupported.
- `APP_PASSWORD` is a fresh random secret of at least 32 URL-safe characters
  (letters, digits, period, underscore, tilde or hyphen). Only the app and
  bootstrap job need this password. Keep the administrator URL off the app.

Run once while the app is stopped. A successful job exits zero after applying
001, creating the cz_app login with DML grants and checking its login. Repeating
with the same inputs checks a schema marker without changing game rows or
resetting the login. A pre-existing unmarked schema or role conflict aborts.
On failure inspect the private database configuration before retrying. Never
clear a populated database to force initialization. Remove the temporary job
and its secret references after success. Configure the real app with only its
cz_app connection URL. Use the regular backup and migration procedure for
future upgrades.

To validate locally with throwaway data, run the following from the repository
root. The schema error from the final drift test is expected.

```sh
docker build -t cz-pilot-test -f ops/pilot.Dockerfile .
ops/check-pilot cz-pilot-test
```
