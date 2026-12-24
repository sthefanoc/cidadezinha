# Cidadezinha · Technical specification

Design proposal v0.1 · Brazilian Portuguese and English · Private browser play

Friends in different countries share a fictional Brazilian town. Each develops a neighborhood, negotiates public investments and decides whether quick cash is worth the risk of a scandal. The first playtest should answer one question. Will a player help a rival fund a project that benefits them both?

## Player experience

1. Choose a language and nickname. Create a private room or follow an invitation. No account required.
2. The host shares a link, creates a match and selects a rules preset. Show the roster, chat and rules before anyone commits. Reset readiness on roster or preset changes.
3. Start only with 3–8 connected, ready players. Lock the roster. Late arrivals see a generic unavailable screen. Keep the room and its chat across rematches.
4. Show the newspaper, current decision, public neighborhoods, money and prestige. Keep the local hand and role in a private tray. On phones use tabs for town, hand and chat with an unread count. Support keyboard navigation, visible focus, reduced motion and category icons alongside colors.
5. Allow a pause across time zones. If the host disconnects for 60 seconds, transfer controls to the earliest connected member. Pause on a missing required decision, never silently play a person's turn. Resume after everyone returns and confirms. The host may abandon a stalled match with confirmation, preserving its status separately from finished games.
6. Show a score breakdown and joint winners when tied. Rematch creates a fresh match ID and clears all game secrets.

## First playable rules

These numbers are hypotheses. Version them together and pin each match to its starting version. Target six rounds in 30–60 minutes.

- Shuffle seats and decks server-side. Start each player with six coins and three private development cards. Use 30 designs across six categories, four copies each. No more than 72 cards are needed for initial hands and one draw per turn at eight seats.
- **Morning.** Reveal one of 15 shuffled newspaper events without replacement. Apply its printed modifier until nightfall. For example, Festa Junina pays one extra coin to each owner of an entertainment venue at night.
- **Behind closed doors.** Everyone privately ranks three distinct roles. In seat order starting at the rotating first seat, assign the highest available choice or a uniformly random remaining role. Only the owner sees the assignment until their turn. Rotate first seat clockwise after each round.
- **Business.** In that same order reveal the active role, grant two coins and draw one card. Optionally use the power once before building. Build at most one card by paying its cost, then end the turn. No duplicate design in one neighborhood. Passing is always legal.
- **Council.** Each player secretly commits zero or one coin to a shared project. Reveal together and spend contributions. If a strict majority contributes, each contributor gains two prestige and everyone gains one coin. Promises in chat are unenforced.
- **Night.** Each operating commerce building pays one coin. Each operating underworld business pays two and adds one evidence to its owner. Resolve event bonuses, then remove each complete set of three evidence for a permanent two-point scandal penalty. Expire round effects and return roles.
- **Final score.** After night six add printed building prestige, council points, role prestige (including Journalist bonuses) and one point per distinct category, then subtract penalties. Coins have no tie-breaking value. Example with eight printed points, two council points, three categories and one scandal gives eleven.

### Role catalog for playtesting

All powers are optional. Targets must be legal at resolution. A suspended building still scores but earns no income or event bonus that night.

| Português | English | Effect |
|---|---|---|
| Prefeito | Mayor | Name a category. At night each player who built in it this round gets one coin, including earlier turns. |
| Vereador | Councilor | Add one bank-funded vote toward the threshold without changing the number of seats or awarding personal points. |
| Delegado | Police Chief | Suspend one rival underworld business for tonight. |
| Juiz | Judge | Remove one suspension. |
| Banqueiro | Banker | Give another player two bank coins. Collect three from the bank at night if they contributed. |
| Empreiteiro | Contractor | Reduce this turn's infrastructure cost by two, minimum zero. |
| Jornalista | Journalist | Gain one prestige if any rival currently has at least two evidence. |
| Dono do Boteco | Bar Owner | Privately preview tomorrow's headline. In round six gain one coin instead. |
| Chefão | Crime Boss | Take three coins and two evidence immediately. |
| Contrabandista | Smuggler | Take one evidence to reduce this turn's build cost by two, minimum zero. |

Start with printed costs of 2–6 and prestige equal to cost, reduced by one for income buildings. Example cards include Padaria / Bakery (commerce, 3 coins, 2 prestige) and Ponte / Bridge (infrastructure, 4 coins, 4 prestige). Track role preference, unused powers, project participation, seat advantage and match duration in voluntary playtests. Revisit late-seat disadvantage and situational powers before adding elections, enforceable debts, voice, bots or a standalone crime edition.

## Architecture

Use one TypeScript workspace. Serve the React/Vite bundle and Node.js HTTP/Socket.IO service from one HTTPS origin on a persistent host. Use managed PostgreSQL for durable state. A single server instance suffices for private groups. Multiple replicas require shared socket fan-out and coordinated presence.

| Boundary | Responsibility |
|---|---|
| apps/web | React views, Tailwind styling, i18next, reconnect indicator and pending actions |
| apps/server | Guest identity, room membership, command validation, persistence, chat and delivery |
| packages/engine | Pure state transitions, scoring, legal actions and per-seat projections. Server only. |
| packages/protocol | Runtime schemas, public event types, error codes and client-safe view types |
| packages/content | Versioned definitions, translations, asset manifest and provenance |

Keep clocks, network and database calls outside the engine. Supply shuffled orders and random outcomes as explicit inputs for deterministic tests. Never ship a match seed, hidden deck order or server snapshot to browsers.

### Identity and storage

Create an opaque random guest secret in a Secure, HttpOnly, SameSite=Lax cookie. Store only its digest. Use a separate revocable 128-bit invitation token in the URL fragment, exchange it by POST and remove it from browser history. A nickname or invite cannot reclaim a seat. Clearing cookies loses access in v1. Explain this before starting.

| Table | Key and important fields |
|---|---|
| guests | id, secret_hash, expires_at |
| rooms | id, host_id, invite_hash, status, last_activity |
| members | room_id + guest_id, unique seat per room, nickname, ready |
| matches | id, room_id, rules_version, revision, status, private_state JSONB |
| receipts | match_id + guest_id + command_id, request_digest, accepted_revision |
| events | match_id + revision + ordinal, audience, kind, params |
| messages | room_id + sequence, guest_id, client_message_id, body, created_at |

Enforce foreign keys, unique chat retry IDs per sender and room, and at most one unfinished match per room. Keep the current snapshot authoritative. Store private outcomes only in restricted state or seat-scoped events. Delete inactive rooms and associated data after 30 days, with expiry shown in the lobby. Keep guest sessions valid through that window by refreshing on activity.

### Transport and consistency

HTTP POST routes create rooms, join by token and create matches. Authenticate socket handshakes, check origin and authorize membership on every action. Derive the actor from the session. Example socket command for a sequential turn:

~~~json
{"type":"build","matchId":"m1","commandId":"c7","expectedRevision":18,"cardId":"instance42"}
~~~

1. Validate schema and size. In a transaction lock the match row, check membership and look up the receipt. Return the original acknowledgement for an identical retry. Reject reused IDs with changed payloads.
2. Require the expected revision for turn actions. For simultaneous rankings and pledges require the current phase ID instead, with one immutable submission per seat. Resolve the phase exactly once on the final submission.
3. Validate turn, ownership, funds and effects. Persist snapshot, incremented revision, receipt and events atomically. Reject illegal moves without changing state.
4. After commit send each seat its own allowlisted view and legal actions. Broadcast only public information to the room. Expose submission readiness but no choices. Acknowledge with command ID and revision.
5. Ignore older views. On gaps, reconnect, stale errors or acknowledgement timeout request a fresh projection and retry unresolved commands with the original ID. Check revisions periodically to recover missed final broadcasts. Persist pause state across restarts.

Chat uses separate message and history events with no game revision changes. Keep plain text up to 500 characters, escape on render, limit to five messages per ten seconds per guest and paginate by sequence. Rate-limit invitation guesses and room creation. Exclude chat, secrets and private choices from logs. Monitor rejection counts, transaction latency and disconnects.

## Languages and artwork

Offer pt-BR and en from the first screen. Prefer saved choice, then browser language, then English. Map Portuguese variants to pt-BR. Switch instantly without reconnecting. Translate rules, prompts, errors, accessibility labels, cards and history on the client. Leave player chat unchanged.

Store history as semantic events such as building.opened with actor, design ID and cost. Resolve the localized design name and plural form at display time.

| Locale | Same event |
|---|---|
| pt-BR | Ana construiu uma padaria por 3 moedas. |
| en | Ana built a bakery for 3 coins. |

Use locale-specific noun phrases with articles and i18next plural forms. Check keys, placeholders and plural coverage in CI. Add es and fr through new catalogs and locale registration without changing saved games.

Plan ten portraits, thirty development illustrations, fifteen headline entries, six category icons, card backs and a town backdrop. Use original Brazilian small-town artwork with terracotta roofs and a public square. Keep text separate from images. Record creator, license and source per asset. Use labeled placeholders until art is ready.

## Delivery and verification

| Milestone | Exit check |
|---|---|
| M0 · Foundation | Workspace builds, migrations run on empty PostgreSQL, bilingual sample card renders and CI runs type, schema and translation checks. |
| M1 · Room | Three isolated browser contexts join, chat in two locales and ready up. A revoked invite and unrelated guest cannot read history. |
| M2 · Playable table | Seeded three- and eight-seat games complete six rounds. Unit tests cover conflicts, scoring, legal passes, bank payouts and evidence thresholds. |
| M3 · Recovery | Concurrent final pledges resolve once. Duplicate builds charge once. Restart during selection restores private choices. Inspect actual socket frames for leaks to opponents and host. |
| M4 · Friends beta | Playwright covers phone and desktop, language changes, host loss, pause and rematch. Run a remote playtest and record duration and balance findings. |

Deploy migrations before compatible server changes. Back up PostgreSQL and rehearse restore in staging. Keep old rules available until pinned matches expire. Roll back the service only to a build that understands active snapshots.
