import { z } from "zod";
const sequence = z
  .string()
  .regex(/^[1-9]\d{0,18}$/)
  .refine((s) => s.length < 19 || s <= "9223372036854775807");
export const chatSend = z.strictObject({
  clientMessageId: z.uuid(),
  body: z
    .string()
    .refine(
      (s) =>
        !/\p{Cs}/u.test(s) &&
        s.trim().length > 0 &&
        !s.includes("\0") &&
        [...s].length <= 500,
    ),
});
export const chatHistory = z.strictObject({ before: sequence.optional() });
export const chatMessage = chatSend.extend({
  sequence,
  guestId: z.uuid(),
  nickname: z.string(),
  createdAt: z.iso.datetime(),
});
export type ChatMessage = z.infer<typeof chatMessage>;
const failure = z.strictObject({
  error: z.enum([
    "INVALID_REQUEST",
    "UNAVAILABLE",
    "RATE_LIMITED",
    "ID_REUSED",
  ]),
});
export const chatHistoryResponse = z.union([
  z.strictObject({
    messages: z.array(chatMessage).max(50),
    hasMore: z.boolean(),
  }),
  failure,
]);
export const chatSendResponse = z.union([
  z.strictObject({ message: chatMessage }),
  failure,
]);
