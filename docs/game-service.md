# Match service

Starting a ready lobby draws a server-only v1 snapshot with Node randomInt.
Each connected member receives a separate game:view packet, checked against
the strict gameView schema. Request game:sync with an empty object to obtain
the latest view or null outside a game. Never use chat sequence as match revision.

Send game:command using a new UUID commandId, matchId and action. For rank and
pledge include phaseId. For power, build or pass include expectedRevision.
On lost acknowledgement retry the exact packet. Only an identical retry returns
the stored commandId and revision. A changed body using the same key fails
with ID_REUSED. On STALE refresh the projection before making another decision.

The transaction locks the room and match, verifies membership and checks the
receipt before applying a transition. A successful transition writes the
snapshot, revision, public semantic events and receipt together. The server
emits views only after commit. Secret submissions live only in private state.
After scoring, the host can POST a preset to /api/rooms/:id/rematch.
This clears the previous private game state, creates a new lobby match and
resets readiness. Chat, public events and membership remain in the room.

Run node --test tests/game.integration.mjs against a migrated isolated
cidadezinha_test database using TEST_DATABASE_URL after building.
