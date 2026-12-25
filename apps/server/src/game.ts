import { missing, counters } from "./recovery.js";
import { connected } from "./lobby.js";
import { createHash, randomInt, randomUUID } from "node:crypto";
import {
  createGame,
  project,
  transition,
  type Game,
} from "@cidadezinha/engine";
import { gameCommand, gameView, type GameCommand } from "@cidadezinha/protocol";
import type { Pool, PoolClient } from "pg";
import type { Server, Socket } from "socket.io";

type User = { guestId: string; roomId: string; hash: string };
const membership = `FROM members a JOIN guests g ON a.guest_id=g.id JOIN rooms r ON a.room_id=r.id
 JOIN matches m ON m.room_id=r.id WHERE r.id=$1 AND a.guest_id=$2 AND g.secret_hash=$3
 AND g.expires_at>clock_timestamp() AND r.last_activity>clock_timestamp()-interval '30 days'`;

async function record(
  db: PoolClient,
  matchId: string,
  revision: number,
  game: Game,
  start: number,
) {
  for (const [ordinal, { kind, ...params }] of game.history
    .slice(start)
    .entries()) {
    await db.query(
      "INSERT INTO events(match_id,revision,ordinal,audience,kind,params) VALUES($1,$2,$3,'public',$4,$5)",
      [matchId, revision, ordinal, kind, params],
    );
  }
}
export async function initialize(
  db: PoolClient,
  matchId: string,
  ids: string[],
  preset: "standard" | "tutorial",
) {
  const game = createGame(ids, preset, randomInt);
  await db.query(
    "UPDATE matches SET status='active',private_state=$1 WHERE id=$2",
    [{ game, preset }, matchId],
  );
  await record(db, matchId, 0, game, 0);
}

async function snapshot(pool: Pool, user: User) {
  const { rows } = await pool.query(
    `SELECT m.id,m.private_state,m.revision ${membership} AND r.status IN ('active','finished','paused') AND m.status=r.status AND m.private_state ? 'game'`,
    [user.roomId, user.guestId, user.hash],
  );
  const row = rows[0];
  if (!row) return null;
  return gameView.parse({
    matchId: row.id,
    revision: Number(row.revision),
    ...project(row.private_state.game, user.guestId),
  });
}

async function apply(
  db: PoolClient,
  user: User,
  command: GameCommand,
  io: Server,
) {
  const { guestId, roomId, hash } = user;
  const { matchId, commandId, action, phaseId, expectedRevision } = command;
  const row = (
    await db.query(
      `SELECT m.revision,m.status,m.private_state ${membership} AND m.id=$4 FOR UPDATE OF g,r,m`,
      [roomId, guestId, hash, matchId],
    )
  ).rows[0];
  if (!row) return { error: "UNAVAILABLE" };
  const digest = createHash("sha256")
    .update(JSON.stringify(command))
    .digest("hex");
  const receipt = (
    await db.query(
      "SELECT request_digest,accepted_revision FROM receipts WHERE match_id=$1 AND guest_id=$2 AND command_id=$3",
      [matchId, guestId, commandId],
    )
  ).rows[0];
  if (receipt)
    return receipt.request_digest === digest
      ? { commandId, revision: Number(receipt.accepted_revision) }
      : { error: "ID_REUSED" };
  const prior: Game = row.private_state.game;
  if (row.status !== "active" || !prior) return { error: "STALE" };
  const revision = Number(row.revision) + 1;
  if (
    phaseId !== undefined
      ? project(prior, guestId).phaseId !== phaseId
      : expectedRevision !== revision - 1
  )
    return { error: "STALE" };
  let next: Game;
  try {
    next = transition(prior, guestId, action);
  } catch (e) {
    if (e instanceof RangeError) return { error: "ILLEGAL" };
    throw e;
  }
  const status =
    next.phase.kind === "finished"
      ? "finished"
      : missing(next, connected(io, roomId))
        ? "paused"
        : "active";
  await db.query(
    "UPDATE matches SET private_state=$1,revision=$2,status=$3 WHERE id=$4",
    [
      {
        ...row.private_state,
        game: next,
        pauseId: status === "paused" ? randomUUID() : null,
      },
      revision,
      status,
      matchId,
    ],
  );
  await db.query(
    "UPDATE rooms SET last_activity=clock_timestamp(),status=$1 WHERE id=$2",
    [status, roomId],
  );
  await db.query(
    "INSERT INTO receipts (room_id,match_id,guest_id,command_id,request_digest,accepted_revision) VALUES($1,$2,$3,$4,$5,$6)",
    [roomId, matchId, guestId, commandId, digest, revision],
  );
  await db.query(
    "UPDATE guests SET expires_at=clock_timestamp()+interval '30 days' WHERE id=$1",
    [guestId],
  );
  await record(db, matchId, revision, next, prior.history.length);
  return { commandId, revision, changed: true };
}

export async function sendGame(pool: Pool, socket: Socket) {
  const view = await snapshot(pool, socket.data);
  if (view) socket.emit("game:view", view);
}

export function registerGame(
  pool: Pool,
  io: Server,
  broadcast: (room: string) => void,
) {
  io.on("connection", (socket) => {
    if (!socket.data.roomId) return;
    socket.on("game:sync", async (_: unknown, ack: unknown) => {
      if (typeof ack !== "function") return;
      try {
        ack({ view: await snapshot(pool, socket.data) });
      } catch {
        ack({ error: "UNAVAILABLE" });
      }
    });
    socket.on("game:command", async (input: unknown, ack: unknown) => {
      if (typeof ack !== "function") return;
      const parsed = gameCommand.safeParse(input);
      if (!parsed.success) {
        counters.rejections++;
        return ack({ error: "INVALID_REQUEST" });
      }
      const started = performance.now();
      try {
        const db = await pool.connect();
        let result: Awaited<ReturnType<typeof apply>>;
        try {
          await db.query("BEGIN");
          result = await apply(db, socket.data, parsed.data, io);
          await db.query("COMMIT");
        } catch (error) {
          await db.query("ROLLBACK");
          throw error;
        } finally {
          db.release();
          counters.transactions++;
          counters.transactionMs += performance.now() - started;
        }
        if ("error" in result) {
          counters.rejections++;
          return ack({ error: result.error });
        }
        ack({ commandId: result.commandId, revision: result.revision });
        if ("changed" in result) broadcast(socket.data.roomId);
      } catch {
        ack({ error: "UNAVAILABLE" });
      }
    });
  });
}
