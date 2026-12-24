import type { Pool, PoolClient } from "pg";
import type { Server } from "socket.io";
import { chatHistory, chatSend, type ChatMessage } from "@cidadezinha/protocol";

const fields = `m.sequence::text AS sequence,m.guest_id AS "guestId",a.nickname,m.body,
 m.created_at AS "createdAt",m.client_message_id AS "clientMessageId"`;
const fromMessages =
  "FROM messages m JOIN members a USING(room_id,guest_id) WHERE m.room_id=$1";
const membership = `FROM members a JOIN guests g ON g.id=a.guest_id JOIN rooms r ON r.id=a.room_id
WHERE a.room_id=$1 AND a.guest_id=$2 AND g.secret_hash=$3
AND g.expires_at>clock_timestamp() AND r.last_activity>clock_timestamp()-interval '30 days'`;
type Identity = { roomId: string; guestId: string; hash: string };
const credentials = ({ roomId, guestId, hash }: Identity) => [
  roomId,
  guestId,
  hash,
];

async function execute(
  db: PoolClient,
  user: Identity,
  event: string,
  input: unknown,
) {
  const { roomId, guestId } = user;
  const auth = await db.query(
    `SELECT a.nickname ${membership} FOR UPDATE OF g,r`,
    credentials(user),
  );
  if (!auth.rowCount) return { error: "UNAVAILABLE" };
  if (event === "chat:history") {
    const parsed = chatHistory.safeParse(input);
    if (!parsed.success) return { error: "INVALID_REQUEST" };
    const result = await db.query(
      `SELECT ${fields} ${fromMessages}
 AND ($2::bigint IS NULL OR m.sequence<$2) ORDER BY m.sequence DESC LIMIT 51`,
      [roomId, parsed.data.before ?? null],
    );
    return {
      messages: result.rows.slice(0, 50).reverse(),
      hasMore: result.rows.length > 50,
    };
  }
  const parsed = chatSend.safeParse(input);
  if (!parsed.success) return { error: "INVALID_REQUEST" };
  const { body, clientMessageId } = parsed.data;
  const existing = await db.query(
    `SELECT ${fields} ${fromMessages}
 AND m.guest_id=$2 AND m.client_message_id=$3`,
    [roomId, guestId, clientMessageId],
  );
  if (existing.rowCount)
    return existing.rows[0].body === body
      ? { message: existing.rows[0] }
      : { error: "ID_REUSED" };
  // Guest lock serializes rate checks across rooms. Room lock serializes sequence allocation.
  const recent = await db.query(
    "SELECT 1 FROM messages WHERE guest_id=$1 AND created_at>clock_timestamp()-interval '10 seconds' LIMIT 5",
    [guestId],
  );
  if (recent.rows.length >= 5) return { error: "RATE_LIMITED" };
  const saved = await db.query(
    `WITH added AS (
 INSERT INTO messages(room_id,sequence,guest_id,client_message_id,body,created_at)
 SELECT $1,coalesce(max(sequence),0)+1,$2,$3,$4,clock_timestamp() FROM messages WHERE room_id=$1
 RETURNING *)
 SELECT ${fields} FROM added m JOIN members a USING(room_id,guest_id)`,
    [roomId, guestId, clientMessageId, body],
  );
  await db.query(
    "UPDATE rooms SET last_activity=clock_timestamp() WHERE id=$1",
    [roomId],
  );
  await db.query(
    "UPDATE guests SET expires_at=clock_timestamp()+interval '30 days' WHERE id=$1",
    [guestId],
  );
  return { message: saved.rows[0], broadcast: true };
}

async function deliver(
  pool: Pool,
  io: Server,
  roomId: string,
  message: ChatMessage,
) {
  for (const id of io.sockets.adapter.rooms.get(roomId) ?? []) {
    const socket = io.sockets.sockets.get(id);
    if (socket?.data.roomId !== roomId) continue;
    const allowed = await pool.query(
      `SELECT 1 ${membership}`,
      credentials(socket.data),
    );
    if (allowed.rowCount) socket.emit("chat:message", message);
  }
}
export function registerChat(pool: Pool, io: Server) {
  io.on("connection", (socket) => {
    for (const event of ["chat:history", "chat:send"]) {
      socket.on(event, async (input: unknown, ack: unknown) => {
        if (typeof ack !== "function") return;
        const user = socket.data;
        if (!user.roomId || !user.guestId || !user.hash)
          return ack({ error: "UNAVAILABLE" });
        try {
          const db = await pool.connect();
          let result: Awaited<ReturnType<typeof execute>>;
          try {
            await db.query("BEGIN");
            result = await execute(db, user, event, input);
            await db.query("COMMIT");
          } catch (error) {
            await db.query("ROLLBACK");
            throw error;
          } finally {
            db.release();
          }
          if ("broadcast" in result && result.broadcast) {
            ack({ message: result.message });
            // A reconnect retrieves committed history if a live notification fails.
            void deliver(pool, io, user.roomId, result.message).catch(() => {});
          } else ack(result);
        } catch {
          ack({ error: "UNAVAILABLE" });
        }
      });
    }
  });
}
