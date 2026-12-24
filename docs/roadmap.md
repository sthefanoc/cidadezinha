# Cidadezinha delivery roadmap

The [specification](technical-spec.md) defines the rules and the
[orchestration guide](../.agents/orchestrator.md) defines the gates. Each row
below gives a stable scope key. Reference that key in the corresponding
[GitHub issue](https://github.com/sthefanoc/cidadezinha/issues), splitting large
rows into focused issues as needed. Link the issue to its PR, approved SHA,
tests and integration evidence. Track promotions in the [ledger](project-status.md).
These rows describe required outcomes, not completed work.

## M-1 Governance

| Key | Required work | Exit evidence |
| --- | --- | --- |
| CZ-001 Guidance | Replace inherited workflow conflicts, define worker, reviewer, QA and delegated promotion duties | Independent review finds consistent instructions and no obsolete project requirements |
| CZ-002 Tracking | Establish issue backlog, roadmap and status ledger | Compare active work, branch tips and delivery gates with GitHub |
| CZ-003 Decisions | Record architecture, setup, conventions, tests and decision rationale | Check paths, package boundaries and explicit distinction between planned and runnable checks |

## M0 Foundation

Build on reviewed governance. Workspace precedes dependent packages. Introduce CI
as soon as commands exist, extending it with each new capability.

| Key | Required work | Exit evidence |
| --- | --- | --- |
| CZ-004 Workspace | Lock strict TypeScript dependencies for web, server, engine, protocol and content. Validate environment | Clean install, format, lint, type checks, dependency checks, production builds and server-only engine boundary |
| CZ-005 Service | Serve React/Vite and Node HTTP/Socket.IO together. Add health checks and runtime schemas | Browser reaches server and invalid messages fail safely |
| CZ-006 Storage | Migrate PostgreSQL for guests, rooms, members, matches, receipts, events and messages | Fresh database enforces foreign keys, seat uniqueness, retry keys and one unfinished match per room |
| CZ-007 Languages | Tailwind design system, i18next sample card, semantic IDs and extensible locale registry | Saved preference wins over browser, Portuguese variants select pt-BR, fallback en. Switch instantly. Verify keys, placeholders, articles and plurals |
| CZ-008 Checks | Aggregate GitHub Actions job named `check` | Verify locked install and all applicable checks above, unit, protocol, isolated database and browser suites without production secrets |

## M1 Rooms

Use the M0 service and storage contracts. Identity precedes access. Exercise the
whole lobby with three isolated contexts using both languages.

| Key | Required work | Exit evidence |
| --- | --- | --- |
| CZ-009 Identity | Landing, language and nickname, opaque guest cookie and seat binding | Secure, HttpOnly, SameSite=Lax, digest only in storage. Explain cookie loss. Reject nickname or invite as recovery |
| CZ-010 Access | Private rooms, share and revoke 128-bit fragment invites, POST exchange and history cleanup | Limit guesses and creation. Check origin, session, membership and payload on actions. Reject revoked links, unrelated guests and cross-room traffic |
| CZ-011 Lobby | Responsive roster, host match creation, preset and rules, readiness, expiry and start | Reset readiness on changes. Lock only 3–8 connected ready seats. Reject late arrivals generically. Transfer host after 60 seconds to earliest connected member |
| CZ-012 Chat | Persistent plain text, escaped rendering, paginated history and unread counts | Preserve language and order. Deduplicate retries. Enforce 500 characters and five per guest per ten seconds. Deny outsiders history. Leave match revision unchanged |

## M2 Playable game

Build the engine against versioned content before connecting it to M1 rooms.
Maintain a rule matrix mapping each design, role, event and interaction to code
and tests. Use explicit random inputs and server authority throughout.

| Key | Required work | Exit evidence |
| --- | --- | --- |
| CZ-013 Catalog | Pin rules per match, 30 designs × four copies, six categories, ten roles and 15 events | Verify costs, printed prestige, translations, unique IDs and availability of pinned versions |
| CZ-014 Morning | Shuffle seats and decks, deal three private cards and six coins, draw headlines, rank three roles privately | Test no repeated events, identical preferences, distinct rankings, rotating priority, uniform fallback and secrecy through reveal |
| CZ-015 Business | Reveal in order, grant two coins and a draw, optional power then build or pass | Exercise all ten powers, legal targets, empty targets, final-round exceptions, discounts, duplicates, ownership, funds and once-only limits |
| CZ-016 Council | Lock secret zero or one coin pledges. Spend and reveal together | Test strict majority at every seat count, failed projects, contributor prestige, common rewards and bank-funded effects |
| CZ-017 Night | Resolve operating income, evidence, bonuses, scandals, cleanup and rotation | Verify suspensions, multiple triples, permanent penalties, effect expiry and conservation of cards |
| CZ-018 Results | Finish after night six. Break down buildings, council, roles, diversity and penalties | Verify example score of eleven, Journalist, shared wins regardless of coins, terminal states and fresh rematch ID with chat retained and secrets reset |
| CZ-019 Table | Connect commands and per-seat legal actions to board, newspaper, private tray, negotiation, votes, bilingual rules, semantic history and results | Complete seeded games at three and eight seats and cover all intermediate counts. Verify private views, confirmations, empty, pending and failure states |

## M3 Recovery

Implement transactional safeguards with the first affected command. Verify
the following across every M2 phase before promoting recovery.

| Key | Required work | Exit evidence |
| --- | --- | --- |
| CZ-020 Atomicity | Lock match, check actor, receipt digest and revision or phase ID, commit snapshot, receipt and scoped events together | Retry a build without double charging. Reject changed payloads and stale turns. Race final rankings and pledges. Verify immutable submissions and single resolution |
| CZ-021 Resync | Deliver allowlisted views after commit. Detect gaps and missed broadcasts, ignore old views, retry original IDs | Restart during selection, simulate lost acknowledgements and reconnect. Inspect HTTP, actual socket frames, browser state, errors, history and logs for leaks including to host |
| CZ-022 Continuity | Persist pause on missing decisions, return to bound seats, require unanimous resume and confirmed host abandonment | Simulate time zones, restart and host loss. Never auto-play. Separate abandoned from finished matches |
| CZ-023 Retention | Refresh active sessions, expire inactive rooms and related data after 30 days | Test boundary times, active seats, cleanup and privacy-safe rejection, latency and disconnect metrics |

## M4 Friends beta

Use recovered games and real services for regression. Start asset production
once catalog IDs stabilize.

| Key | Required work | Exit evidence |
| --- | --- | --- |
| CZ-024 Art | Original Brazilian town backdrop, ten portraits, 30 developments, 15 headlines, six icons and card backs | Verify creator, source and license per asset, no baked text or remaining placeholders |
| CZ-025 Experience | Phone town, hand and chat tabs, desktop layouts, keyboard, visible focus, reduced motion, touch and non-color cues | Playwright and screenshots from entry and invitation through lobby, chat, board, rankings, cards, newspaper, votes, results, rematch, host loss, errors and recovery |
| CZ-026 Fluency | Review both languages across rules, prompts, accessibility labels, notifications, history and scores | Fluent reviews and mid-game switches without reconnect, state changes or chat translation |
| CZ-027 Balance | Seeded simulations and separate voluntary remote human playtest | Record seat advantage, deadlocks, preference, powers, cooperation, scoring and duration against 30–60 minutes. Confirm friends can play unaided. Record limitations before tuning |

## M5 Delivery

Require M4 evidence and independent end-to-end QA. Record unavailable human
or deployment evidence separately and continue every independent check.

| Key | Required work | Exit evidence |
| --- | --- | --- |
| CZ-028 Operations | README, player and administrator guides, configuration, costs, backup, recovery and rollback | Reproduce clean production-mode setup. Restore a staging backup. Migrate before compatible server changes. Verify pinned matches survive rollback |
| CZ-029 Release | Freeze validated staging, promote via dedicated branch, verify production and tag release | Check all mandatory issues and PRs, no P0/P1 defects, required checks, secrets, release SHA and independent QA. On authorized infrastructure verify HTTPS, persistent service, database, health and invitation journey |

Apply the [promotion procedure](../.agents/orchestrator.md#25-promotion) to
every milestone. Track later work separately from each frozen candidate.
Additional languages, voice, bots, matchmaking, statistics and expansions
remain outside this delivery.
