import type { Pool, PoolClient } from "pg";
import type { Game } from "@cidadezinha/engine";
import {
  startRequest,
  pauseRequest,
  resumeRequest,
  abandonRequest,
} from "@cidadezinha/protocol";

export const counters = {
  disconnects: 0,
  rejections: 0,
  transactions: 0,
  transactionMs: 0,
};

export function missing(game: Game, online: string[]) {
  const phase = game.phase;
  return game.players.some(
    (p, i) =>
      !online.includes(p.guestId) &&
      (phase.kind === "ranking"
        ? p.ranking === null
        : phase.kind === "council"
          ? p.pledge === null
          : phase.kind === "business" &&
            i === (game.round - 1 + phase.turn) % game.players.length),
  );
}

async function save(
  db: PoolClient,
  roomId: string,
  id: string,
  status: string,
  confirmed: string[],
) {
  await db.query("UPDATE rooms SET status=$1 WHERE id=$2", [status, roomId]);
  await db.query(
    `UPDATE matches SET status=$1,revision=revision+1,private_state=CASE WHEN $1='abandoned' THEN (private_state-'game')||'{"abandoned":true}'::jsonb ELSE private_state END - 'pauseId' || CASE WHEN $1='paused' THEN jsonb_build_object('pauseId',CASE WHEN status='paused' THEN private_state->>'pauseId' ELSE gen_random_uuid()::text END) ELSE '{}'::jsonb END || jsonb_build_object('confirmed',$2::text[]) WHERE id=$3`,
    [status, confirmed, id],
  );
}

export async function recoveryAction(
  db: PoolClient,
  roomId: string,
  hash: string,
  action: string,
  input: unknown,
  online: () => string[],
) {
  const user = (
    await db.query(
      `SELECT r.host_id,g.id FROM rooms r JOIN members a ON a.room_id=r.id JOIN guests g ON a.guest_id=g.id
 WHERE r.id=$1 AND g.secret_hash=$2 AND g.expires_at>now() AND r.last_activity>now()-interval '30 days' FOR UPDATE OF r`,
      [roomId, hash],
    )
  ).rows[0];
  if (!user) return false;
  if (action === "activity") {
    if (!startRequest.safeParse(input).success) return false;
  } else {
    const parsed = (
      action === "abandon"
        ? abandonRequest
        : action === "resume"
          ? resumeRequest
          : pauseRequest
    ).safeParse(input);
    if (!parsed.success) return false;
    const match = (
      await db.query(
        "SELECT id,status,private_state FROM matches WHERE room_id=$1 AND id=$2 AND status IN ('active','paused') FOR UPDATE",
        [roomId, parsed.data.matchId],
      )
    ).rows[0];
    if (!match || !online().includes(user.id)) return false;
    if (
      action !== "pause" &&
      (!("pauseId" in parsed.data) ||
        parsed.data.pauseId !== match.private_state.pauseId)
    )
      return false;
    if (action === "pause" && match.status === "active")
      await save(db, roomId, match.id, "paused", []);
    else if (action === "resume" && match.status === "paused") {
      const game: Game = match.private_state.game;
      const connected = online();
      if (!game.players.every((p) => connected.includes(p.guestId)))
        return false;
      if (match.private_state.confirmed?.includes(user.id)) return true;
      const confirmed = [
        ...new Set<string>([...(match.private_state.confirmed ?? []), user.id]),
      ];
      const ready = game.players.every((p) => confirmed.includes(p.guestId));
      await save(
        db,
        roomId,
        match.id,
        ready ? "active" : "paused",
        ready ? [] : confirmed,
      );
    } else if (
      action === "abandon" &&
      match.status === "paused" &&
      user.host_id === user.id
    )
      await save(db, roomId, match.id, "abandoned", []);
    else return false;
  }
  await db.query(
    "UPDATE rooms SET last_activity=clock_timestamp() WHERE id=$1",
    [roomId],
  );
  return true;
}

export async function disconnected(
  pool: Pool,
  roomId: string,
  online: () => string[],
) {
  counters.disconnects++;
  const db = await pool.connect();
  try {
    await db.query("BEGIN");
    const match = (
      await db.query(
        `SELECT m.id,m.status,m.private_state FROM rooms r JOIN matches m ON r.id=m.room_id WHERE r.id=$1 AND m.status IN ('paused','active') FOR UPDATE OF r,m`,
        [roomId],
      )
    ).rows[0];
    if (match?.private_state.game) {
      const current = online();
      const confirmations: string[] = match.private_state.confirmed ?? [];
      const retained = confirmations.filter((id) => current.includes(id));
      if (
        (match.status === "active" &&
          missing(match.private_state.game, current)) ||
        retained.length !== confirmations.length
      )
        await save(db, roomId, match.id, "paused", retained);
    }
    await db.query("COMMIT");
  } catch (error) {
    await db.query("ROLLBACK");
    throw error;
  } finally {
    db.release();
  }
}

export async function cleanup(pool: Pool) {
  await pool.query(
    "DELETE FROM rooms WHERE last_activity<=now()-interval '30 days'",
  );
  await pool.query(
    "DELETE FROM guests g WHERE expires_at<=now() AND NOT EXISTS(SELECT 1 FROM members WHERE guest_id=g.id)",
  );
}
export async function recover(pool: Pool) {
  await cleanup(pool);
  await pool.query(
    `WITH paused AS (UPDATE matches SET status='paused',revision=revision+1,private_state=(private_state-'confirmed')||jsonb_build_object('pauseId',gen_random_uuid()) WHERE status IN ('active','paused') RETURNING room_id) UPDATE rooms SET status='paused' FROM paused WHERE id=paused.room_id`,
  );
}
