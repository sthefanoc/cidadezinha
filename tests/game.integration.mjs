import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { Pool } from "pg";
import { io } from "socket.io-client";
import { createService } from "../apps/server/dist/service.js";

test("game transaction, secrecy, concurrency and rematch", {
  timeout: 80000,
}, async (t) => {
  const connectionString = process.env.TEST_DATABASE_URL;
  assert.equal(new URL(connectionString).pathname, "/cidadezinha_test");
  const pool = new Pool({ connectionString });
  const origin = "https://example.org";
  const service = createService(origin, pool);
  service.http.listen(0, "127.0.0.1");
  await once(service.http, "listening");
  const url = `http://127.0.0.1:${service.http.address().port}`;
  const guests = [];
  const sockets = [];
  t.after(async () => {
    for (const s of sockets) s.disconnect();
    await service.io.close();
    await pool.query("DELETE FROM rooms WHERE host_id=ANY($1)", [guests]);
    await pool.query("DELETE FROM guests WHERE id=ANY($1)", [guests]);
    await pool.end();
  });
  async function call(path, body, person, status = 200) {
    const result = await fetch(`${url}/api/${path}`, {
      method: body ? "POST" : "GET",
      headers: {
        Origin: origin,
        Cookie: person?.cookie ?? "",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
    const response = await result.json();
    assert.equal(result.status, status, path);
    if (response.guestId) guests.push(response.guestId);
    return {
      ...response,
      cookie: result.headers.get("set-cookie")?.split(";")[0],
    };
  }
  const host = await call("rooms", { nickname: "Ana" });
  const { roomId, inviteToken } = host;
  const path = `rooms/${roomId}`;
  const view = () => call(path, undefined, host);
  const action = (command, body, person = host, status = 200) =>
    call(`${path}/${command}`, body, person, status);
  async function connect(person) {
    const s = io(url, {
      auth: { roomId },
      transports: ["websocket"],
      extraHeaders: { Origin: origin, Cookie: person.cookie },
      reconnection: false,
    });
    sockets.push(s);
    await once(s, "room:view");
    return s;
  }
  const members = [
    host,
    await call("join", { nickname: "Ben", inviteToken }),
    await call("join", { nickname: "Cam", inviteToken }),
  ];
  const clients = await Promise.all(members.map(connect));
  const preset = { preset: "standard" };
  await action("match", preset);
  for (const p of members) await action("ready", { ready: true }, p);
  const welcome = once(clients[0], "game:view");
  await action("start", {});
  const [initial] = await welcome;
  const { matchId } = initial;
  const sync = async (s = clients[0]) =>
    (await s.timeout(5000).emitWithAck("game:sync", {})).view;
  const send = (s, c) => s.timeout(5000).emitWithAck("game:command", c);
  const cmd = (action, v) => ({
    action,
    matchId,
    commandId: crypto.randomUUID(),
    ...(["rank", "pledge"].includes(action.type)
      ? { phaseId: v.phaseId }
      : { expectedRevision: v.revision }),
  });
  const rank = { type: "rank", roles: ["mayor", "judge", "banker"] };
  const pledge = { type: "pledge", coins: 0 };
  const all = async (a, v) => {
    const responses = await Promise.all(clients.map((s) => send(s, cmd(a, v))));
    assert.deepEqual(
      responses.map((r) => r.revision).sort((a, b) => a - b),
      [1, 2, 3].map((n) => n + v.revision),
    );
  };
  assert.equal(initial.hand.length, 3);
  const peer = await sync(clients[1]);
  assert.ok(
    peer.hand.every((id) => !JSON.stringify(initial).includes('"' + id + '"')),
  );
  assert.ok(!("private_state" in (await view())));
  let current = initial;
  for (let round = 1; round <= 6; round++) {
    assert.equal(current.phase, "ranking");
    assert.equal(current.round, round);
    await all(rank, current);
    assert.equal((await send(clients[0], cmd(rank, current))).error, "STALE");
    current = await sync();
    assert.equal(current.players.filter((p) => p.role).length, 1);
    for (let i = 0; i < 3; i++) {
      const seat =
        clients[members.findIndex((m) => m.guestId === current.activeId)];
      const turn = await sync(seat);
      const card = turn.legal.builds[0];
      const c = cmd(
        card ? { type: "build", cardId: card.cardId } : { type: "pass" },
        turn,
      );
      const [accept, retry] = await Promise.all([send(seat, c), send(seat, c)]);
      assert.equal(accept.revision, turn.revision + 1);
      assert.deepEqual(retry, accept);
      assert.equal(
        (await send(seat, { ...c, expectedRevision: 0 })).error,
        "ID_REUSED",
      );
      assert.equal(
        (await send(seat, cmd({ type: "pass" }, turn))).error,
        "STALE",
      );
      current = await sync();
    }
    assert.equal(current.phase, "council");
    await all(pledge, current);
    current = await sync();
  }
  assert.equal(current.phase, "finished");
  assert.ok(current.winners.length);
  assert.equal(current.history.filter((h) => h.kind === "council").length, 6);
  assert.equal(
    (
      await pool.query("SELECT count(*)::int n FROM events WHERE match_id=$1", [
        matchId,
      ])
    ).rows[0].n,
    current.history.length,
  );
  assert.equal((await view()).match.status, "finished");
  await action("rematch", preset, members[1], 403);
  await action("rematch", preset);
  const fresh = await view();
  assert.notEqual(fresh.match.id, matchId);
  assert.equal(fresh.match.status, "lobby");
  assert.ok(fresh.members.every((m) => !m.ready));
  assert.equal(await sync(), null);
  assert.equal(
    (
      await pool.query("SELECT private_state FROM matches WHERE id=$1", [
        matchId,
      ])
    ).rows[0].private_state.game,
    undefined,
  );
});
