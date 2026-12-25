import { z } from "zod";
const id = z.string().min(1).max(100),
  uuid = z.uuid(),
  n = z.int(),
  b = z.boolean(),
  target = id.nullable(),
  coin = z.union([z.literal(0), z.literal(1)]);
const action = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("rank"), roles: z.array(id).length(3) }),
  z.strictObject({ type: z.literal("pledge"), coins: coin }),
  z.strictObject({ type: z.literal("build"), cardId: id }),
  z.strictObject({ type: z.literal("pass") }),
  z.strictObject({ type: z.literal("power"), target }),
]);
export type Action = z.infer<typeof action>;
export const gameCommand = z
  .strictObject({
    matchId: uuid,
    commandId: uuid,
    action,
    phaseId: id.optional(),
    expectedRevision: n.nonnegative().optional(),
  })
  .refine((c) =>
    c.action.type === "rank" || c.action.type === "pledge"
      ? c.phaseId !== undefined && c.expectedRevision === undefined
      : c.phaseId === undefined && c.expectedRevision !== undefined,
  );
export type GameCommand = z.infer<typeof gameCommand>;
const score = z.strictObject({
  buildings: n,
  council: n,
  roles: n,
  diversity: n,
  penalties: n,
  total: n,
});
const history = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("morning"), round: n, headline: id }),
  z.strictObject({ kind: z.literal("turn"), round: n, actor: uuid, role: id }),
  z.strictObject({
    kind: z.literal("power"),
    round: n,
    actor: uuid,
    role: id,
    target,
  }),
  z.strictObject({
    kind: z.literal("build"),
    round: n,
    actor: uuid,
    designId: id,
    cost: n,
  }),
  z.strictObject({ kind: z.literal("pass"), round: n, actor: uuid }),
  z.strictObject({
    kind: z.literal("council"),
    round: n,
    contributors: z.array(uuid),
    bankVote: b,
    passed: b,
  }),
  z.strictObject({
    kind: z.literal("night"),
    round: n,
    actor: uuid,
    income: n,
    eventBonus: n,
    mayorBonus: n,
    bankerBonus: n,
    scandals: n,
  }),
]);
export const gameView = z.strictObject({
  matchId: uuid,
  revision: n,
  phase: z.enum(["ranking", "business", "council", "finished"]),
  phaseId: id,
  round: n,
  firstId: uuid,
  activeId: uuid.nullable(),
  headline: id,
  players: z.array(
    z.strictObject({
      guestId: uuid,
      coins: n,
      evidence: n,
      score,
      role: target,
      submitted: b,
      buildings: z.array(z.strictObject({ cardId: id, suspended: b })),
    }),
  ),
  hand: z.array(id),
  role: target,
  preview: target,
  legal: z.strictObject({
    rank: b,
    powerTargets: z.array(target),
    builds: z.array(z.strictObject({ cardId: id, cost: n })),
    pass: b,
    pledges: z.array(coin),
  }),
  history: z.array(history),
  winners: z.array(uuid),
});
export type GameView = z.infer<typeof gameView>;
const failure = z.strictObject({
  error: z.enum([
    "INVALID_REQUEST",
    "ID_REUSED",
    "STALE",
    "ILLEGAL",
    "UNAVAILABLE",
  ]),
});
export const gameAck = z.union([
  z.strictObject({ commandId: uuid, revision: n }),
  failure,
]);
export const gameSyncResponse = z.union([
  z.strictObject({ view: gameView.nullable() }),
  failure,
]);
