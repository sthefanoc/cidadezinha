import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { Pool } from "pg";
import { io } from "socket.io-client";
import { createService } from "../apps/server/dist/service.js";
import { hostGraceMs } from "../apps/server/dist/lobby.js";

test("lobby eligibility, launch isolation and host recovery", {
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
  const first = await connect(host);
  const ben = await call("join", { nickname: "Ben", inviteToken });
  const second = await connect(ben);
  const preset = { preset: "standard" };
  await action("match", preset, ben, 403);
  await action("match", preset);
  await action("match", preset, host, 403);
  const ready = { ready: true };
  await action("ready", ready);
  await action("ready", ready, ben);
  await action("start", {}, host, 403);
  const cam = await call("join", { nickname: "Cam", inviteToken });
  assert.ok((await view()).members.every((m) => !m.ready));
  await action("ready", ready, cam, 403);
  await action("ready", ready, ben);
  await action("preset", { preset: "tutorial" });
  const snapshot = await view();
  assert.ok(snapshot.members.every((m) => !m.ready));
  assert.ok(Date.parse(snapshot.expiresAt) > Date.now());
  assert.equal(snapshot.match.preset, "tutorial");
  await connect(cam);
  await action("start", {}, host, 403);
  for (const p of [host, ben, cam]) await action("ready", ready, p);
  await action("start", {}, cam, 403);
  await action("start", {});
  assert.equal((await view()).match.status, "active");
  await action("preset", preset, host, 403);
  await call("join", { nickname: "Late", inviteToken }, undefined, 403);
  const transferred = new Promise((resolve) =>
    second.on("room:view", (v) => {
      if (v.hostId === ben.guestId) resolve(v);
    }),
  );
  const start = Date.now();
  first.disconnect();
  const recovered = await transferred;
  assert.equal(hostGraceMs, 60000);
  assert.ok(Date.now() - start >= hostGraceMs);
  assert.equal(recovered.members[0].connected, false);
});
