import { disconnected, recoveryAction } from "./recovery.js";
import { registerGame, sendGame } from "./game.js";
import { configure, connected, hostRecovery } from "./lobby.js";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { Pool, PoolClient } from "pg";
import {
  joinRequest,
  roomRequest,
  roomAuth,
  roomView,
} from "@cidadezinha/protocol";
import type { Server } from "socket.io";

const cookieName = "__Host-cz";
const digest = (s: string) => createHash("sha256").update(s).digest("hex");
const expiry = "now() + interval '30 days'";
function secret(req: IncomingMessage) {
  return req.headers.cookie
    ?.split(/;\s*/)
    .find((v) => v.startsWith(`${cookieName}=`))
    ?.match(/^__Host-cz=([\w-]{43})$/)?.[1];
}
class Failure extends Error {
  constructor(
    readonly status = 403,
    message = "UNAVAILABLE",
  ) {
    super(message);
  }
}
const invalid = () => new Failure(400, "INVALID_REQUEST");

async function read(req: IncomingMessage) {
  if (!/^application\/json(?:;|$)/i.test(req.headers["content-type"] ?? ""))
    throw invalid();
  const pieces: Buffer[] = [];
  let size = 0;
  for await (const piece of req.iterator({ destroyOnReturn: false })) {
    size += piece.length;
    if (size > 2048) throw invalid();
    pieces.push(piece);
  }
  try {
    return JSON.parse(Buffer.concat(pieces).toString()) as unknown;
  } catch {
    throw invalid();
  }
}

export async function memberView(
  db: Pool | PoolClient,
  roomId: string,
  hash: string,
  io: Server,
) {
  const result = await db.query(
    `SELECT r.id AS "roomId", r.host_id AS "hostId", g.id AS "guestId",
 r.last_activity+interval '30 days' AS "expiresAt",
 (SELECT json_build_object('id',id,'preset',private_state->>'preset','status',status,'pauseId',private_state->>'pauseId','confirmed',coalesce(private_state->'confirmed','[]'::jsonb)) FROM matches WHERE room_id=r.id AND status=r.status AND (status <> 'finished' OR private_state ? 'game') AND (status <> 'abandoned' OR private_state ? 'abandoned')) AS match,
 (SELECT json_agg(json_build_object('guestId',guest_id,'nickname',nickname,'seat',seat,'ready',ready) ORDER BY seat)
 FROM members WHERE room_id=r.id) AS members
 FROM rooms r JOIN members m ON m.room_id=r.id JOIN guests g ON m.guest_id=g.id
 WHERE r.id=$1 AND g.secret_hash=$2 AND g.expires_at>now() AND r.last_activity>now()-interval '30 days'`,
    [roomId, hash],
  );
  if (!result.rowCount) throw new Failure();
  const row = result.rows[0];
  const online = connected(io, roomId);
  for (const m of row.members) m.connected = online.includes(m.guestId);
  return roomView.parse({ ...row, expiresAt: row.expiresAt.toISOString() });
}

async function enter(
  db: PoolClient,
  body: unknown,
  join: boolean,
  existing: string | undefined,
) {
  const parsed = join
    ? joinRequest.safeParse(body)
    : roomRequest.safeParse(body);
  if (!parsed.success) throw invalid();
  const token =
    "inviteToken" in parsed.data
      ? String(parsed.data.inviteToken)
      : randomBytes(16).toString("base64url");
  const { nickname } = parsed.data;
  let guestId: string | undefined;
  if (existing)
    guestId = (
      await db.query(
        `UPDATE guests SET expires_at=${expiry} WHERE secret_hash=$1 AND expires_at>now() RETURNING id`,
        [digest(existing)],
      )
    ).rows[0]?.id;
  const key =
    guestId && existing ? existing : randomBytes(32).toString("base64url");
  if (!guestId) {
    guestId = randomUUID();
    await db.query(`INSERT INTO guests VALUES ($1,$2,${expiry})`, [
      guestId,
      digest(key),
    ]);
  }
  let roomId: string;
  if (join) {
    const room = (
      await db.query(
        "SELECT id FROM rooms WHERE invite_hash=$1 AND status='lobby' AND last_activity>now()-interval '30 days' FOR UPDATE",
        [digest(token)],
      )
    ).rows[0];
    if (!room) throw new Failure();
    roomId = room.id;
  } else {
    roomId = randomUUID();
    await db.query(
      "INSERT INTO rooms (id,host_id,invite_hash) VALUES ($1,$2,$3)",
      [roomId, guestId, digest(token)],
    );
  }
  const members = (
    await db.query("SELECT guest_id,seat FROM members WHERE room_id=$1", [
      roomId,
    ])
  ).rows;
  if (!members.some((m) => m.guest_id === guestId)) {
    const seat = [1, 2, 3, 4, 5, 6, 7, 8].find(
      (s) => !members.some((m) => m.seat === s),
    );
    if (!seat) throw new Failure();
    await db.query(
      "INSERT INTO members (room_id,guest_id,seat,nickname) VALUES ($1,$2,$3,$4)",
      [roomId, guestId, seat, nickname],
    );
    await db.query(
      "UPDATE members SET ready=false WHERE room_id=$1 AND ready",
      [roomId],
    );
    await db.query("UPDATE rooms SET last_activity=now() WHERE id=$1", [
      roomId,
    ]);
  }
  return {
    key,
    roomId,
    response: join
      ? { roomId, guestId }
      : { roomId, guestId, inviteToken: token },
  };
}

export function access(pool: Pool, origin: string, io: Server) {
  const limits = new Map<string, { until: number; count: number }>();
  function limit(req: IncomingMessage, join: boolean) {
    const now = Date.now();
    const id = String(req.socket.remoteAddress) + String(join);
    let bucket = limits.get(id);
    if (!bucket || bucket.until <= now) {
      for (const [k, b] of limits) if (b.until <= now) limits.delete(k);
      if (limits.size >= 10000) throw new Failure(429, "RATE_LIMIT");
      bucket = { until: now + 60000, count: 0 };
      limits.set(id, bucket);
    }
    if (++bucket.count > (join ? 40 : 10)) throw new Failure(429, "RATE_LIMIT");
  }

  io.use(async (socket, next) => {
    const auth = socket.handshake.auth;
    // Anonymous connections support only the public service probe.
    if (
      auth &&
      typeof auth === "object" &&
      !Array.isArray(auth) &&
      Object.keys(auth).length === 0
    )
      return next();
    try {
      const { roomId } = roomAuth.parse(auth);
      const key = secret(socket.request);
      if (!key) throw new Failure();
      const hash = digest(key);
      const view = await memberView(pool, roomId, hash, io);
      socket.data = { roomId, hash, guestId: view.guestId };
      next();
    } catch {
      next(new Error("UNAVAILABLE"));
    }
  });
  function broadcast(roomId: string) {
    for (const id of io.sockets.adapter.rooms.get(roomId) ?? []) {
      const socket = io.sockets.sockets.get(id);
      if (socket) void refresh(socket);
    }
  }
  registerGame(pool, io, broadcast);
  const observe = hostRecovery(pool, io, broadcast);
  async function refresh(socket: import("socket.io").Socket) {
    const { roomId, hash } = socket.data;
    try {
      const view = await memberView(pool, roomId, hash, io);
      observe(roomId, view.hostId);
      socket.emit("room:view", view);
      if (view.match && view.match.status !== "lobby")
        await sendGame(pool, socket);
    } catch {
      socket.disconnect(true);
    }
  }
  io.on("connection", (socket) => {
    if (socket.data.roomId) {
      void socket.join(socket.data.roomId);
      broadcast(socket.data.roomId);
      socket.on("disconnect", () => {
        const { roomId } = socket.data;
        void disconnected(pool, roomId, () => connected(io, roomId))
          .catch(() => console.error("Disconnect recovery unavailable"))
          .finally(() => broadcast(roomId));
      });
    }
  });

  return async (req: IncomingMessage, res: ServerResponse) => {
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Cache-Control", "no-store");
    try {
      const url = req.url ?? "";
      const existing = secret(req);
      const route =
        /^\/api\/rooms\/([^/]+)(?:\/(invite|revoke|match|preset|ready|start|rematch|pause|resume|abandon|activity))?$/.exec(
          url,
        );
      if (req.method === "GET" && route && !route[2]) {
        if (!existing || !roomAuth.safeParse({ roomId: route[1] }).success)
          throw new Failure();
        res.end(
          JSON.stringify(
            await memberView(pool, String(route[1]), digest(existing), io),
          ),
        );
        return;
      }
      if (req.method !== "POST" || req.headers.origin !== origin)
        throw new Failure();
      const join = url === "/api/join";
      const create = url === "/api/rooms";
      if (join || create) limit(req, join);
      const body = await read(req);
      const db = await pool.connect();
      try {
        await db.query("BEGIN");
        let response: unknown;
        let key: string | undefined;
        let updated: string | undefined;
        if (join || create) {
          const entry = await enter(db, body, join, existing);
          response = entry.response;
          key = entry.key;
          updated = entry.roomId;
        } else {
          if (
            !route?.[2] ||
            !existing ||
            !roomAuth.safeParse({ roomId: route[1] }).success
          )
            throw new Failure();
          const refreshed = await db.query(
            `UPDATE guests SET expires_at=${expiry} WHERE secret_hash=$1 AND expires_at>now()`,
            [digest(existing)],
          );
          if (!refreshed.rowCount) throw new Failure();
          key = existing;
          if (["pause", "resume", "abandon", "activity"].includes(route[2])) {
            const id = String(route[1]);
            if (
              !(await recoveryAction(
                db,
                id,
                digest(existing),
                route[2],
                body,
                () => connected(io, id),
              ))
            )
              throw new Failure();
            updated = id;
            response = { status: "ok" };
          } else if (route[2] !== "invite" && route[2] !== "revoke") {
            const roomId = String(route[1]);
            if (
              !(await configure(
                db,
                io,
                roomId,
                digest(existing),
                route[2],
                body,
              ))
            )
              throw new Failure();
            updated = roomId;
            response = { status: "ok" };
          } else {
            if (
              !body ||
              typeof body !== "object" ||
              Array.isArray(body) ||
              Object.keys(body).length
            )
              throw invalid();
            const token =
              route[2] === "invite"
                ? randomBytes(16).toString("base64url")
                : null;
            const result = await db.query(
              `UPDATE rooms r SET invite_hash=$1,last_activity=now() FROM guests g
 WHERE r.id=$2 AND r.host_id=g.id AND g.secret_hash=$3 AND g.expires_at>now() AND r.status='lobby'
 AND r.last_activity>now()-interval '30 days'`,
              [token ? digest(token) : null, route[1], digest(existing)],
            );
            if (!result.rowCount) throw new Failure();
            response = token ? { inviteToken: token } : { status: "ok" };
          }
        }
        await db.query("COMMIT");
        if (key)
          res.setHeader(
            "Set-Cookie",
            cookieName +
              "=" +
              key +
              "; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=2592000",
          );
        res.end(JSON.stringify(response));
        if (updated) broadcast(updated);
      } catch (e) {
        await db.query("ROLLBACK");
        throw e;
      } finally {
        db.release();
      }
    } catch (e) {
      const err = e instanceof Failure ? e : new Failure(500, "SERVER_ERROR");
      res.writeHead(err.status).end(JSON.stringify({ error: err.message }));
    }
  };
}
