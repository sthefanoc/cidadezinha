import { initialize } from "./game.js";
import { randomUUID } from "node:crypto";
import type { Pool, PoolClient } from "pg";
import type { Server } from "socket.io";
import {
  presetRequest,
  readyRequest,
  startRequest,
} from "@cidadezinha/protocol";

export function connected(io: Server, roomId: string) {
  const ids = new Set<string>();
  for (const id of io.sockets.adapter.rooms.get(roomId) ?? []) {
    const guestId = io.sockets.sockets.get(id)?.data.guestId;
    if (guestId) ids.add(guestId);
  }
  return [...ids];
}

export async function configure(
  db: PoolClient,
  io: Server,
  roomId: string,
  hash: string,
  action: string,
  input: unknown,
) {
  const room = (
    await db.query(
      `SELECT r.host_id,g.id FROM rooms r JOIN members m ON r.id=m.room_id
 JOIN guests g ON g.id=m.guest_id WHERE r.id=$1 AND r.status=ANY($3::text[])
 AND r.last_activity>now()-interval '30 days' AND g.secret_hash=$2 AND g.expires_at>now() FOR UPDATE OF r`,
      [
        roomId,
        hash,
        action === "rematch" ? ["finished", "abandoned"] : ["lobby"],
      ],
    )
  ).rows[0];
  if (!room || (action !== "ready" && room.id !== room.host_id)) return false;
  if (action === "rematch") {
    if (!presetRequest.safeParse(input).success) return false;
    await db.query(
      "UPDATE matches SET private_state=private_state-'game'-'abandoned' WHERE room_id=$1 AND status IN ('finished','abandoned')",
      [roomId],
    );
    await db.query("UPDATE rooms SET status='lobby' WHERE id=$1", [roomId]);
    action = "match";
  }
  const match = (
    await db.query(
      "SELECT id,private_state->>'preset' AS preset FROM matches WHERE room_id=$1 AND status='lobby'",
      [roomId],
    )
  ).rows[0];
  if (action === "match" || action === "preset") {
    const parsed = presetRequest.safeParse(input);
    if (!parsed.success || Boolean(match) !== (action === "preset"))
      return false;
    const { preset } = parsed.data;
    if (match) {
      if (match.preset === preset) return true;
      await db.query("UPDATE matches SET private_state=$1 WHERE id=$2", [
        { preset },
        match.id,
      ]);
    } else {
      await db.query(
        "INSERT INTO matches(id,room_id,rules_version,status,private_state) VALUES ($1,$2,'v1','lobby',$3)",
        [randomUUID(), roomId, { preset }],
      );
    }
    await db.query("UPDATE members SET ready=false WHERE room_id=$1", [roomId]);
  } else if (action === "ready" && match) {
    const parsed = readyRequest.safeParse(input);
    if (!parsed.success || !connected(io, roomId).includes(room.id))
      return false;
    await db.query(
      "UPDATE members SET ready=$1 WHERE room_id=$2 AND guest_id=$3",
      [parsed.data.ready, roomId, room.id],
    );
  } else if (
    action === "start" &&
    match &&
    startRequest.safeParse(input).success
  ) {
    const { rows } = await db.query(
      "SELECT m.guest_id,m.ready AND g.expires_at>now() AS eligible FROM members m JOIN guests g ON m.guest_id=g.id WHERE room_id=$1",
      [roomId],
    );
    const online = connected(io, roomId);
    if (
      rows.length < 3 ||
      rows.length > 8 ||
      rows.some((m) => !m.eligible || !online.includes(m.guest_id))
    )
      return false;
    await initialize(
      db,
      match.id,
      rows.map((m) => m.guest_id),
      match.preset,
    );
    await db.query(
      "UPDATE rooms SET status='active',invite_hash=NULL WHERE id=$1",
      [roomId],
    );
  } else return false;
  await db.query("UPDATE rooms SET last_activity=now() WHERE id=$1", [roomId]);
  return true;
}

export const hostGraceMs = 60000;
export function hostRecovery(
  pool: Pool,
  io: Server,
  broadcast: (id: string) => void,
  delay = hostGraceMs,
) {
  const timers = new Map<string, NodeJS.Timeout>();
  function observe(roomId: string, hostId: string) {
    const online = connected(io, roomId);
    if (online.includes(hostId) || !online.length) {
      clearTimeout(timers.get(roomId));
      timers.delete(roomId);
    } else if (!timers.has(roomId)) {
      const timer = setTimeout(async () => {
        try {
          const db = await pool.connect();
          try {
            await db.query("BEGIN");
            const result = await db.query(
              `SELECT r.host_id,m.guest_id FROM rooms r JOIN members m ON r.id=m.room_id
 JOIN guests g ON m.guest_id=g.id WHERE r.id=$1 AND r.host_id=$2 AND g.expires_at>now()
 AND r.last_activity>now()-interval '30 days' ORDER BY m.joined_at,m.seat FOR UPDATE OF r`,
              [roomId, hostId],
            );
            const current = connected(io, roomId);
            const next = result.rows.find((m) => current.includes(m.guest_id));
            if (
              timers.get(roomId) === timer &&
              next &&
              !current.includes(hostId)
            ) {
              await db.query(
                "UPDATE rooms SET host_id=$1,invite_hash=NULL WHERE id=$2",
                [next.guest_id, roomId],
              );
            }
            await db.query("COMMIT");
          } catch (e) {
            await db.query("ROLLBACK");
            throw e;
          } finally {
            db.release();
          }
        } catch {
          console.error("Host recovery unavailable");
        } finally {
          if (timers.get(roomId) === timer) timers.delete(roomId);
          broadcast(roomId);
        }
      }, delay);
      timers.set(roomId, timer.unref());
    }
  }
  return observe;
}
