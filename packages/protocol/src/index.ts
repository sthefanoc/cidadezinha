export * from "./game.js";
export * from "./chat.js";
import { z } from "zod";
export const probeRequest = z.strictObject({ version: z.literal(1) });
export const healthResponse = z.strictObject({ status: z.literal("ok") });
export const probeResponse = z.union([
  healthResponse,
  z.strictObject({ error: z.literal("INVALID_REQUEST") }),
]);
export type ProbeResponse = z.infer<typeof probeResponse>;

const nickname = z
  .string()
  .trim()
  .min(1)
  .max(32)
  .regex(/^[^\p{Cc}]+$/u);
const inviteToken = z.string().regex(/^[\w-]{22}$/);
export const roomRequest = z.strictObject({ nickname });
export const joinRequest = roomRequest.extend({ inviteToken });
export const roomAuth = z.strictObject({ roomId: z.uuid() });
export const roomJoined = roomAuth.extend({ guestId: z.uuid() });
export const roomCreated = roomJoined.extend({ inviteToken });
export const inviteRotated = z.strictObject({ inviteToken });
export const presetRequest = z.strictObject({
  preset: z.enum(["standard", "tutorial"]),
});
export const readyRequest = z.strictObject({ ready: z.boolean() });
export const pauseRequest = z.strictObject({ matchId: z.uuid() });
export const resumeRequest = pauseRequest.extend({ pauseId: z.uuid() });
export const abandonRequest = resumeRequest.extend({
  confirmed: z.literal(true),
});
export const startRequest = z.strictObject({});
export const roomView = roomJoined.extend({
  hostId: z.uuid(),
  expiresAt: z.iso.datetime(),
  match: presetRequest
    .extend({
      id: z.uuid(),
      status: z.enum(["lobby", "active", "paused", "finished", "abandoned"]),
      pauseId: z.uuid().nullable().default(null),
      confirmed: z.array(z.uuid()).default([]),
    })
    .nullable(),
  members: z
    .array(
      z.strictObject({
        guestId: z.uuid(),
        nickname,
        seat: z.int().min(1).max(8),
        ready: z.boolean(),
        connected: z.boolean(),
      }),
    )
    .max(8),
});
export type RoomView = z.infer<typeof roomView>;
