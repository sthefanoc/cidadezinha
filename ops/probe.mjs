// Only execute inside the disposable containers created by ops/rehearse.
import assert from "node:assert/strict";
import { setTimeout as wait } from "node:timers/promises";
import { createGame, project, transition } from "@cidadezinha/engine";
import { Client } from "pg";

const seed = process.argv[2] === "seed";
const db = seed ? "stage" : "restored";
const connectionString = process.env.DATABASE_URL;
assert.equal(
  connectionString,
  `postgresql://postgres:fixture@127.0.0.1:5432/${db}`,
);
const origin = "http://127.0.0.1:3000";
for (let i = 0; i < 30; i++) {
  if (
    await fetch(`${origin}/health`).then(
      (r) => r.ok,
      () => false,
    )
  )
    break;
  await wait(500);
}
assert.equal((await (await fetch(`${origin}/health`)).json()).status, "ok");
assert.ok((await fetch(origin)).ok);
const client = new Client({ connectionString });
await client.connect();
const players = ["ana", "bia", "leo"];
const rank = { type: "rank", roles: ["mayor", "judge", "banker"] };
if (seed) {
  const game = transition(
    createGame(players, "standard", () => 0),
    players[0],
    rank,
  );
  await client.query("BEGIN");
  await client.query(
    "INSERT INTO guests SELECT id,id,now()+interval '1 day' FROM unnest($1::text[]) AS id",
    [players],
  );
  await client.query(
    "INSERT INTO rooms(id,host_id,status) VALUES('room','ana','active')",
  );
  await client.query(
    "INSERT INTO members(room_id,guest_id,seat,nickname) SELECT 'room',id,n,id FROM unnest($1::text[]) WITH ORDINALITY AS p(id,n)",
    [players],
  );
  await client.query(
    "INSERT INTO matches VALUES('match','room','v1',1,'active',$1)",
    [{ preset: "standard", game }],
  );
  await client.query("COMMIT");
}
const {
  rows: [match],
} = await client.query(
  "SELECT rules_version,private_state FROM matches WHERE id='match'",
);
assert.equal(match.rules_version, "v1");
const game = match.private_state.game;
assert.equal(project(game, "ana").hand.length, 3);
assert.ok(
  project(transition(game, "bia", rank), "bia").players.find(
    (p) => p.guestId === "bia",
  ).submitted,
);
await client.end();
