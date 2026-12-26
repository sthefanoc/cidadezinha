import { cleanup, recover } from "../apps/server/dist/recovery.js";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { Pool } from "pg";
import { io } from "socket.io-client";
import { createService } from "../apps/server/dist/service.js";

test("missing decisions, restart, frame privacy and retention", {
  timeout: 80000,
}, async (t) => {
  const connectionString = process.env.TEST_DATABASE_URL;
  assert.equal(new URL(connectionString).pathname, "/cidadezinha_test");
  const schema = "recovery_" + crypto.randomUUID().replaceAll("-", "");
  const admin = new Pool({ connectionString });
  await admin.query("CREATE SCHEMA " + schema);
  const pool = new Pool({
    connectionString,
    options: "-c search_path=" + schema,
  });
  await pool.query(await readFile("db/migrations/001_foundation.sql", "utf8"));
  const origin = "https://example.org";
  let service = createService(origin, pool);
  service.http.listen(0, "127.0.0.1");
  await once(service.http, "listening");
  let url = `http://127.0.0.1:${service.http.address().port}`;
  const guests = [];
  const sockets = [];
  t.after(async () => {
    for (const s of sockets) s.disconnect();
    await service.io.close();
    await pool.query("DELETE FROM rooms WHERE host_id=ANY($1)", [guests]);
    await pool.query("DELETE FROM guests WHERE id=ANY($1)", [guests]);
    await pool.end();
    await admin.query("DROP SCHEMA " + schema + " CASCADE");
    await admin.end();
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
  let clients = await Promise.all(members.map(connect));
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
  const request = cmd(rank, initial);
  const frames = [];
  clients[0].io.engine.on("packet", (p) => frames.push(JSON.stringify(p)));
  const submitted = await send(clients[1], request);
  assert.equal(submitted.revision, 1);
  const peer = await sync(clients[1]);
  const paused = new Promise((resolve) =>
    clients[0].on("room:view", (v) => {
      if (v.match?.status === "paused") resolve(v);
    }),
  );
  clients[2].disconnect();
  const beforeRestart = { matchId, pauseId: (await paused).match.pauseId };
  assert.ok(frames.length > 0);
  assert.ok(
    !frames.some(
      (f) =>
        f.includes("banker") ||
        f.includes('ranking":') ||
        peer.hand.some((id) => f.includes(id)),
    ),
  );
  await action("resume", beforeRestart, host, 403);
  for (const s of clients) s.disconnect();
  await service.io.close();
  await recover(pool);
  service = createService(origin, pool);
  service.http.listen(0, "127.0.0.1");
  await once(service.http, "listening");
  url = `http://127.0.0.1:${service.http.address().port}`;
  clients = await Promise.all(members.map(connect));
  assert.equal((await view()).match.status, "paused");
  assert.deepEqual((await sync(clients[1])).hand, peer.hand);
  assert.deepEqual(await send(clients[1], request), submitted);
  assert.equal((await send(clients[0], cmd(rank, initial))).error, "STALE");
  const consent = { matchId, pauseId: (await view()).match.pauseId };
  assert.notEqual(consent.pauseId, beforeRestart.pauseId);
  await action("resume", beforeRestart, host, 403);
  await action("resume", consent, host);
  const onceConfirmed = await sync();
  await action("resume", consent, host);
  assert.equal((await sync()).revision, onceConfirmed.revision);
  assert.deepEqual((await view()).match.confirmed, [host.guestId]);
  const lostConfirmation = new Promise((resolve) =>
    clients[1].on("room:view", (v) => {
      if (
        !v.members.find((m) => m.guestId === host.guestId).connected &&
        !v.match?.confirmed.length
      )
        resolve();
    }),
  );
  clients[0].disconnect();
  await lostConfirmation;
  clients[0] = await connect(host);
  for (const p of members) {
    assert.equal((await view()).match.status, "paused");
    await action("resume", consent, p);
  }
  assert.equal((await view()).match.status, "active");
  assert.equal((await send(clients[1], cmd(rank, initial))).error, "ILLEGAL");
  await action("pause", { matchId }, members[1]);
  const fresh = { matchId, pauseId: (await view()).match.pauseId };
  assert.notEqual(fresh.pauseId, consent.pauseId);
  await action("resume", consent, host, 403);
  await action("abandon", { ...consent, confirmed: true }, host, 403);
  assert.deepEqual((await view()).match.confirmed, []);
  await action("abandon", fresh, host, 403);
  await action("abandon", { ...fresh, confirmed: true }, members[1], 403);
  await action("abandon", { ...fresh, confirmed: true });
  assert.equal((await view()).match.status, "abandoned");
  assert.equal(await sync(), null);
  await action("rematch", preset);
  assert.equal((await view()).match.status, "lobby");
  await pool.query("UPDATE rooms SET last_activity=now()-interval '29 days'");
  await pool.query("UPDATE guests SET expires_at=now()+interval '1 hour'");
  assert.equal((await action("activity", {})).cookie, host.cookie);
  await cleanup(pool);
  assert.ok(
    (
      await pool.query(
        "SELECT 1 FROM guests WHERE id=$1 AND expires_at>now()+interval '29 days'",
        [host.guestId],
      )
    ).rowCount,
  );
  await pool.query("UPDATE rooms SET last_activity=now()-interval '30 days'");
  await action("activity", {}, host, 403);
  await pool.query("UPDATE guests SET expires_at=now()");
  await cleanup(pool);
  for (const table of [
    "rooms",
    "members",
    "guests",
    "receipts",
    "matches",
    "events",
  ])
    assert.equal((await pool.query(`SELECT 1 FROM ${table}`)).rowCount, 0);
});
