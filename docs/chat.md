# Room chat

Use the authenticated room socket. The server derives the guest and room from the connection.
Every request requires an acknowledgement callback and current membership.

- Send `chat:send` with `{clientMessageId, body}`. Generate a UUID once, retaining the same ID and text on retry. The acknowledgement contains `{message}` or `{error}`.
- Deliveries use `chat:message`. The sender also receives the broadcast. Deduplicate by sequence within the room and compare decimal strings as BigInt, since sequence is a PostgreSQL bigint.
- On connection or a gap, request `chat:history` with `{}`. The response contains up to 50 messages in ascending order and a `hasMore` flag. Request older pages with `{before: oldestSequence}`. The cursor is exclusive.
- Render the original body as literal text. Reject empty or whitespace-only text, invalid Unicode, NUL, and more than 500 Unicode code points. Five new messages per guest in a rolling ten seconds are allowed across rooms. Retries do not consume quota.
- Error codes are `INVALID_REQUEST`, `ID_REUSED`, `RATE_LIMITED` and `UNAVAILABLE`. Use localized UI labels. Keep raw message bodies out of logs.

Chat survives rematches and has no match revision. Run `node --test tests/chat.integration.mjs` after the build with TEST_DATABASE_URL set to an isolated, migrated cidadezinha_test database.
