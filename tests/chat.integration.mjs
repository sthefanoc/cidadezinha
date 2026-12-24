import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { Pool } from "pg";
import { io } from "socket.io-client";
import { createService } from "../apps/server/dist/service.js";

test("chat persistence, retry, rate and isolation", {
  timeout: 20000,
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
  async function call(path, body, cookie = "", status = 200, Origin = origin) {
    const result = await fetch(`${url}/api/${path}`, {
      method: body ? "POST" : "GET",
      headers: { Origin, Cookie: cookie, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const response = await result.json();
    assert.equal(result.status, status);
    if (response.guestId) guests.push(response.guestId);
    const header = result.headers.get("set-cookie");
    return { ...response, header, cookie: header?.split(";")[0] };
  }
  const host = await call("rooms", { nickname: "Ana" });
  const peer = await call("join", {
    nickname: "Ben",
    inviteToken: host.inviteToken,
  });
  const outsider = await call("rooms", { nickname: "Cam" });
  async function connect(member) {
    const socket = io(url, {
      transports: ["websocket"],
      extraHeaders: { Origin: origin, Cookie: member.cookie },
      auth: { roomId: host.roomId },
      reconnection: false,
    });
    sockets.push(socket);
    await once(socket, "connect");
    return socket;
  }
  const a = await connect(host),
    b = await connect(peer);
  const denied = io(url, {
    transports: ["websocket"],
    extraHeaders: { Origin: origin, Cookie: outsider.cookie },
    auth: { roomId: host.roomId },
    reconnection: false,
  });
  sockets.push(denied);
  await once(denied, "connect_error");
  const send = (body, clientMessageId = crypto.randomUUID()) =>
    a.timeout(2000).emitWithAck("chat:send", { body, clientMessageId });
  const history = (s, params = {}) =>
    s.timeout(2000).emitWithAck("chat:history", params);
  const room = host.roomId;
  await pool.query(
    "INSERT INTO matches VALUES ($1,$1,'v1',3,'active',json_build_object('preset','standard'))",
    [room],
  );
  assert.equal((await send("a".repeat(501))).error, "INVALID_REQUEST");
  const id = crypto.randomUUID(),
    text = "<b>Olá</b> 🥖";
  const received = once(b, "chat:message");
  const [first, retry] = await Promise.all([send(text, id), send(text, id)]);
  assert.equal(first.message.body, text);
  assert.deepEqual(first, retry);
  assert.deepEqual((await received)[0], first.message);
  assert.equal((await send("changed", id)).error, "ID_REUSED");
  const burst = await Promise.all(
    Array.from({ length: 6 }, () => send("🥖".repeat(500))),
  );
  assert.equal(burst.filter((r) => r.error === "RATE_LIMITED").length, 2);
  assert.deepEqual(await send(text, id), first);
  assert.equal((await history(b)).messages.length, 5);
  await pool.query(
    `INSERT INTO messages SELECT $1,i,$2,gen_random_uuid()::text,'older',now() FROM generate_series(6,55) i`,
    [room, host.guestId],
  );
  b.disconnect();
  const c = await connect(peer);
  const page = await history(c);
  assert.equal(page.hasMore, true);
  assert.equal(page.messages.length, 50);
  assert.equal(page.messages[0].sequence, "6");
  const earlier = await history(c, { before: "6" });
  assert.equal(earlier.hasMore, false);
  assert.deepEqual(earlier.messages[0], first.message);
  assert.equal(
    (await pool.query("SELECT revision FROM matches WHERE id=$1", [room]))
      .rows[0].revision,
    "3",
  );
  await pool.query("UPDATE guests SET expires_at=now() WHERE id=$1", [
    peer.guestId,
  ]);
  assert.equal((await history(c)).error, "UNAVAILABLE");
});
