import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { io } from "socket.io-client";
import { createService } from "../apps/server/dist/service.js";
test("probe validates messages and origins", { timeout: 10000 }, async (t) => {
  const origin = "https://example.org";
  const service = createService(origin);
  t.after(() => service.io.close());
  service.http.listen(0, "127.0.0.1");
  await once(service.http, "listening");
  const url = `http://127.0.0.1:${service.http.address().port}`;
  function client(Origin) {
    const socket = io(url, {
      transports: ["websocket"],
      extraHeaders: { Origin },
      reconnection: false,
    });
    t.after(() => socket.disconnect());
    return socket;
  }
  await once(client("https://other.example"), "connect_error");
  const socket = client(origin);
  await once(socket, "connect");
  for (const payload of [
    null,
    1,
    { version: 2 },
    { version: 1, extra: true },
  ]) {
    assert.deepEqual(await socket.timeout(1000).emitWithAck("probe", payload), {
      error: "INVALID_REQUEST",
    });
  }
  assert.deepEqual(
    await socket.timeout(1000).emitWithAck("probe", { version: 1 }),
    { status: "ok" },
  );
  assert.equal((await fetch(`${url}/.env`)).status, 404);
});
