import { z } from "zod";
export const probeRequest = z.strictObject({ version: z.literal(1) });
export const healthResponse = z.strictObject({ status: z.literal("ok") });
export const probeResponse = z.union([
  healthResponse,
  z.strictObject({ error: z.literal("INVALID_REQUEST") }),
]);
export type ProbeResponse = z.infer<typeof probeResponse>;
