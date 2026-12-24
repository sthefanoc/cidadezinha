import assert from "node:assert/strict";
import { test } from "node:test";
import { resolve } from "node:path";
import { readEnvironment } from "../apps/server/src/env.ts";
import { assertClientModule } from "../apps/web/vite.config.mjs";
test("environment defaults, overrides and redacted failures", () => {
  const database = "postgresql://localhost/test";
  assert.deepEqual(readEnvironment({ DATABASE_URL: database }), {
    port: 3000,
    database,
  });
  assert.equal(
    readEnvironment({ DATABASE_URL: database, PORT: "8080" }).port,
    8080,
  );
  for (const PORT of ["", "-1", "1.5", "0", "65536", "0x20"])
    assert.throws(
      () => readEnvironment({ PORT, DATABASE_URL: database }),
      /Invalid PORT/,
    );
  for (const env of [
    {},
    { DATABASE_URL: "https://secret@localhost/db" },
    { DATABASE_URL: "postgres://localhost" },
  ])
    assert.throws(() => readEnvironment(env), {
      message: "Invalid DATABASE_URL",
    });
});
test("reject server imports in the web graph", () => {
  for (const path of [
    "apps/server/src/index.ts",
    "packages/engine/dist/index.js",
  ])
    assert.throws(() => assertClientModule(resolve(path)), /Server-only/);
  assertClientModule(resolve("packages/content/dist/index.js"));
});
