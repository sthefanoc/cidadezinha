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

## Recovery and retention

Use one persistent server process per database. Before accepting connections,
the server removes expired rooms, pauses active games and clears previous
resume confirmations. A second process would interrupt live games. Apply the
schema before startup. If recovery fails, investigate database connectivity
and migrations before retrying.

A guest may lose a connection while waiting for another seat. The server
checks the required decision after a disconnect and after each game action.
It pauses when an offline player owes a ranking, a turn or a pledge. No
automatic move is made. A second connection for that guest preserves presence.

Use same-origin JSON POST requests under `/api/rooms/:roomId/`.

| Suffix | Actor | Body |
| --- | --- | --- |
| pause | connected member of active game | matchId |
| resume | connected member of paused game, all seats online | matchId and pauseId |
| abandon | connected host of paused game | matchId, pauseId and confirmed set to true |
| rematch | host after finish or abandonment | preset |
| activity | current member after user interaction | empty object |

Each pause and server restart creates a new match.pauseId. It stays fixed while consent is collected. Old consent and abandonment payloads are rejected.

The room view includes `match.confirmed`, the IDs of guests who confirmed
resume. Each guest confirms once. Losing all connections withdraws that
guest's confirmation. Play resumes when every seat confirms. Abandonment
records a separate terminal status and removes the playable snapshot. The
room and chat remain available for a new match.

Use `game:sync` with an empty object after reconnecting or missing a view.
The acknowledgement contains the caller's view or null. Retry an unacknowledged
command with its original ID and payload. A committed receipt survives a
restart and returns its original revision, including while paused.

Successful room mutations renew the 30-day guest cookie. Socket messages cannot
set cookies. Send a throttled activity POST on real interaction to keep the
browser session current. Never send it from an idle timer. Read-only sync does
not extend room lifetime. Inactive rooms become inaccessible at 30 days. At
startup and hourly the server deletes expired rooms, their dependent records
and expired guests with no remaining membership. Hourly logs record aggregate
game command rejections, transaction counts, elapsed transaction milliseconds
and socket disconnects without guest identifiers or private payloads.

The recovery integration test uses an isolated PostgreSQL schema and inspects
live Socket.IO packets, interrupts a selection, restarts the service, checks
receipt replay, disconnects a confirmed seat, abandons and rematches, and
exercises the retention boundary. It requires permission to create schemas
inside the disposable test database.

### Client recovery

Keep the original browser profile and room URL. The game retries an
unacknowledged choice with its original command ID. Only that pending command
is stored in session storage under room, guest and match IDs. An authoritative room view clears obsolete choices after abandonment or rematch. The browser
removes it on acknowledgement. If storage is blocked, retries work in the
current page only. Reloading requests the current seat view. Switching
language does not reconnect the seat.

Pause from the table and confirm. After a disconnect, wait for all guests to
return, then each player confirms the current pause. Only the host may
abandon a paused match, after a separate confirmation. Abandonment preserves
chat and never awards victory. The host may start another game in the room.
