# PostgreSQL 17

Apply [001_foundation.sql](migrations/001_foundation.sql) once to an empty database
using a schema owner. Use libpq connection settings for the local development server
and a password file if needed. Never pass production credentials to tests.

```sh
createdb cidadezinha_dev
psql -X -v ON_ERROR_STOP=1 -d cidadezinha_dev -f db/migrations/001_foundation.sql
```

For isolated verification from the repository root, use a disposable local container
without published ports. Wait until PostgreSQL accepts connections before migration.

```sh
docker run -d --rm --name cz6-test -e POSTGRES_DB=cidadezinha_test -e POSTGRES_PASSWORD=ci_only postgres:17-alpine
until docker exec cz6-test pg_isready -h 127.0.0.1 -U postgres -d cidadezinha_test; do sleep 1; done
docker exec -i cz6-test psql -X -v ON_ERROR_STOP=1 -U postgres -d cidadezinha_test < db/migrations/001_foundation.sql
docker exec -i cz6-test psql -X -v ON_ERROR_STOP=1 -U postgres -d cidadezinha_test < db/test.sql
docker stop cz6-test
```

The GitHub Actions check uses the same image and SQL. The test rolls back its
fixtures. Any unexpected SQLSTATE or missing rejection fails the run.

Store opaque IDs and encoded digests as text. Create rooms and host memberships
in one transaction. Retain memberships while a room needs its chat and receipts.
Deleting a room cascades to its dependent data but preserves guest identities.
Represent pending matches as lobby, running matches as active or paused and
terminal matches as finished or abandoned. Use public or a stable guest-specific
audience for events. Enforce delivery authorization in the service.
