# Cidadezinha architecture

This is the target design from the [technical specification](technical-spec.md).
See [setup](setup.md) for the bootstrap state and [decision 0002](decisions/0002-single-service.md) for the deployment choice.

## Trust boundaries

| Workspace | Owns | May consume |
| --- | --- | --- |
| apps/web | React, Vite, Tailwind, i18next, pending intentions and client views | Public protocol and public content only |
| apps/server | Node.js HTTP, Socket.IO, sessions, room policy, storage, randomness and clocks | All three packages |
| packages/engine | Pure transitions, scoring, legal actions and seat projections | Versioned definitions and protocol types |
| packages/protocol | Runtime schemas, errors, semantic events and wire views | Client-safe primitives |
| packages/content | Versioned designs, translations and asset provenance | Static definitions only |

Keep engine code and server dependencies out of browser imports, including transitive exports.
Public definitions describe possible cards. Dealt instances, hidden order, seed and private snapshots stay server-side.
Supply shuffled orders and random outcomes as explicit engine inputs. Pin the rules and compatible content for each match.

## Guest lifecycle

Serve one HTTPS origin. Set an opaque random guest secret in a Secure, HttpOnly, SameSite=Lax cookie.
Store only a digest. Refresh sessions on activity through the room retention window.
Create rooms, exchange invitations and create matches via authenticated POST requests with origin checks.
Exchange a separate revocable 128-bit fragment token, remove it from history and persist only its digest.
Limit room creation and invite guesses. Return a generic unavailable response for inaccessible rooms.

Bind membership to the guest and room. A nickname or invitation cannot recover a seat after cookie loss.
Explain this before start. Reset readiness after roster or preset changes. Lock the roster at start with
3–8 connected, ready members. Track presence across sockets per guest. After 60 seconds of host absence
recheck under lock and transfer control to the earliest connected member. Host privileges never extend to hidden information.

## Durable command path

1. Authenticate socket handshakes and validate origin. Bound message size and parse the runtime schema.
   Derive actor from session. Recheck authority and membership for every command and history request.
2. Within a PostgreSQL transaction lock the match row, verify membership and look up the receipt by match, guest and command ID.
   Compare request digests before revision checks. An identical retry returns the original acknowledgement.
   Changed input with the same ID fails.
3. Require current revision for sequential moves. For simultaneous rankings and pledges require the current phase ID
   and allow one immutable submission per seat. Only the final submission resolves the phase, within the same lock.
4. Validate status, turn, ownership, targets, funds and effects. Atomically write the authoritative JSONB snapshot,
   incremented revision, receipt and audience-scoped events ordered by revision and ordinal. Roll back rejected actions.
5. After commit acknowledge ID and revision. Send each member an allowlisted view and legal actions.
   Broadcast only public facts such as submission readiness. Filter history by audience before serialization.
6. Ignore old views. On gaps, stale replies, reconnect or timeout, refresh the projection and retry pending intentions
   with original IDs. Poll revisions periodically to catch a missed last broadcast.

Pause durably for a missing required decision. Resume only after everyone returns and confirms.
Keep confirmed abandonment distinct from completion. Enforce foreign keys, unique seats and at most one
unfinished match per room in PostgreSQL. A rematch keeps chat and room but gets a fresh match ID and secrets.

## Chat and retention

Sequence chat per room independently of game revisions. Deduplicate on room, guest and client message ID.
Limit each guest to five messages per ten seconds and each plain text message to 500 characters.
Render escaped text, paginate by sequence and retain the original language. Show room expiry in the lobby.
Delete inactive rooms and associated records after 30 days. Monitor rejection counts, transaction latency and
disconnects without logging secrets, private choices, raw payloads or chat.
