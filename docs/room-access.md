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

## Lobby lifecycle

POST a JSON object to the indicated suffix of `/api/rooms/:roomId/`.
Success returns status ok. Each mutation locks the room and checks the session and
membership again. A committed change delivers a new room:view to connected members.
The view adds expiresAt (UTC), a connected flag per member and either a null match
or its id, status and preset. Match secrets remain server-side.

| Suffix | Actor | Body |
| --- | --- | --- |
| match | host | preset as standard or tutorial |
| preset | host | preset as standard or tutorial |
| ready | connected member | ready as a boolean |
| start | host | empty object |

Both presets use six starting coins. For rules v1, standard shuffles all headlines.
Tutorial opens with Festa Junina and shuffles the remaining fourteen without replacement.
The lobby persists the choice in private_state.preset. The M2 engine must preserve
that field and implement the corresponding deal.

Creating a match, changing presets or adding a member clears everyone's readiness.
Start requires 3–8 connected, ready members with valid sessions. It marks the room
and match active and invalidates the invitation. Multiple sockets count as one guest.
After the host loses all connections for 60 seconds while others remain, the server
rechecks presence and transfers controls to the earliest joined connected member.
The new host can generate a fresh link while still in the lobby. This timer is
process-local. After restart, connected clients establish presence again.

Run `node --test tests/*.integration.mjs` with the disposable database above.
The host transfer test waits the full 60 seconds.
