import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { createHash } from "node:crypto";
import { Pool } from "pg";
import { io } from "socket.io-client";
import { createService } from "../apps/server/dist/service.js";

test("guest access and isolation across HTTP and socket connections", {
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
  const name = { nickname: "Ana" };
  await call("rooms", name, "", 403, "https://other.example");
  await call("rooms", { ...name, host: true }, "", 400);
  await call("rooms", { nickname: "a".repeat(2100) }, "", 400);
  const host = await call("rooms", name);
  assert.match(
    host.header,
    /^__Host-cz=[\w-]{43}; Path=\/; Secure; HttpOnly; SameSite=Lax/,
  );
  assert.equal(Buffer.from(host.inviteToken, "base64url").length, 16);
  const { roomId } = host;
  const path = `rooms/${roomId}`;
  const digest = (v) => createHash("sha256").update(v).digest("hex");
  const stored = (
    await pool.query(
      "SELECT invite_hash,secret_hash FROM rooms r JOIN guests g ON r.host_id=g.id WHERE r.id=$1",
      [roomId],
    )
  ).rows[0];
  assert.deepEqual(stored, {
    invite_hash: digest(host.inviteToken),
    secret_hash: digest(host.cookie.split("=")[1]),
  });
  const outsider = await call("rooms", name);
  await call(path, undefined, outsider.cookie, 403);
  const connect = (Cookie) => {
    const s = io(url, {
      auth: { roomId },
      transports: ["websocket"],
      extraHeaders: { Origin: origin, Cookie },
      reconnection: false,
    });
    sockets.push(s);
    return s;
  };
  await once(connect(outsider.cookie), "connect_error");
  const socket = connect(host.cookie);
  const [initial] = await once(socket, "room:view");
  assert.equal(initial.members.length, 1);
  const update = once(socket, "room:view");
  const join = { ...name, inviteToken: host.inviteToken };
  const member = await call("join", join);
  assert.notEqual(member.guestId, host.guestId);
  const [view] = await update;
  assert.equal(view.members.length, 2);
  assert.equal(view.guestId, host.guestId);
  assert.equal(view.inviteToken, undefined);
  assert.equal(
    (await call("join", join, member.cookie)).guestId,
    member.guestId,
  );
  await call(`${path}/invite`, {}, member.cookie, 403);
  const rotated = await call(`${path}/invite`, {}, host.cookie);
  await call("join", join, "", 403);
  await call(`${path}/revoke`, {}, host.cookie);
  await call("join", { ...name, inviteToken: rotated.inviteToken }, "", 403);
  assert.equal((await call(path, undefined, member.cookie)).members.length, 2);
  await pool.query("UPDATE guests SET expires_at=now() WHERE id=$1", [
    member.guestId,
  ]);
  await call(path, undefined, member.cookie, 403);
  await once(connect(member.cookie), "connect_error");
  for (let i = 0; i < 36; i++) await call("join", join, "", 403);
  await call("join", join, "", 429);
});
