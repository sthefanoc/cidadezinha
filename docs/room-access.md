# Room access

Apply the [PostgreSQL migration](../db/README.md) first. Set DATABASE_URL for the server.
For isolated verification after building, set TEST_DATABASE_URL to a migrated disposable
cidadezinha_test database. Run `node --test tests/access.integration.mjs`.
Playwright reads the same override.

Only same-origin JSON POST requests can mutate rooms. Use HTTPS or localhost.
Keep the returned invitation token in the URL fragment only. Strip it from browser history
before exchanging it. Never include it in logs, query parameters or persistent client state.

| Route | Body | Result |
| --- | --- | --- |
| POST /api/rooms | nickname | roomId, guestId, inviteToken |
| POST /api/join | nickname, inviteToken | roomId, guestId |
| POST /api/rooms/:roomId/invite | empty object | new inviteToken, invalidating the old token |
| POST /api/rooms/:roomId/revoke | empty object | status ok |
| GET /api/rooms/:roomId | none | authenticated roomView |

Nicknames trim to 1–32 UTF-16 code units. A new browser joining under the same nickname
gets a separate seat. Losing the guest cookie loses access. Only hosts can rotate or
revoke links. Creation and join attempts are limited to 10 and 40 per minute respectively
per network peer on a single instance. A reverse proxy shares that quota across clients.

Use websocket transport and auth containing roomId. The room:view event carries only
the recipient's allowlisted room view. Anonymous sockets support the public probe only.
Recheck membership on each future room command. The service uses a generic UNAVAILABLE
error for denied access. Invalid payloads return INVALID_REQUEST and exhausted limits
return RATE_LIMIT.
