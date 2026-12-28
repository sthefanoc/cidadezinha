# Cidadezinha

**Uma cidade pequena. Grandes ambições.** Construa seu bairro, negocie com os amigos e vote em projetos para a cidade. Jogue com 3 a 8 pessoas em uma sala privada. Vence quem tiver mais prestígio ao fim de seis rodadas.

Build a neighborhood, negotiate with friends and vote on shared projects in a Brazilian town. The game runs for six rounds with 3–8 people in a private browser room. Each player can switch between Brazilian Portuguese and English.

**[Manual ilustrado em português](docs/manual-pt-BR.md)** · **[Illustrated guide in English](docs/manual-en.md)** · [Guia rápido / Quick start](docs/players.md)

[Operator guide](docs/operations.md) · [Development](docs/setup.md) · [Project status](docs/project-status.md)

## Run locally

Install Node 24.22.3, npm 11.19.1 and PostgreSQL 17. From the repository root, using a local PostgreSQL role allowed to create a fresh database and authenticate over loopback, run

```sh
npm ci
npm run build
export PGHOST=127.0.0.1 PGUSER="$(id -un)" PGDATABASE=cidadezinha_dev
createdb "$PGDATABASE"
ops/database init
export DATABASE_URL="postgresql://$PGHOST:5432/$PGDATABASE"
export PUBLIC_ORIGIN=http://localhost:3000 PORT=3000 NODE_ENV=production
npm start
```

Use a password file or your local secret manager for database authentication. Adjust the role and URL together if your database username differs from your system user. Run initialization only once. Use the [container rehearsal](docs/operations.md#isolated-rehearsal) for a disposable database.

Visit http://localhost:3000 in three separate browser profiles. Normal tabs share the same guest cookie. A localhost invitation works only on the host machine. For remote friends use a persistent HTTPS service with WebSocket upgrades and a private database. A GitHub branch is not a live game URL.

The service serves a single React/Vite bundle and authenticated Socket.IO connections. PostgreSQL stores guest sessions, rooms, chat, actions and game state. The server alone runs the [rules engine](docs/engine.md). See the [technical specification](docs/technical-spec.md) for contracts and [testing](docs/testing.md) for release evidence requirements.
