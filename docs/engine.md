# Six-round game engine

[The specification](technical-spec.md) sets the rules. [Catalog v1](decisions/0003-catalog.md)
defines stable IDs, prices, prestige and headline eligibility.

Only the server imports `@cidadezinha/engine`. At match start validate the pinned
version, then call `createGame(guestIds, preset, randomInt)` with Node's secure
bounded integer generator. Fisher–Yates produces independent permutations for
seats, development cards, events and each round's fallback role order. The first
available entry of a uniformly shuffled role permutation is uniform over the
remaining roles. Removing preferred picks preserves the relative order of the
other entries. The tutorial moves Festa Junina to the first position.

Persist the returned private game as JSON, including its future draws. Restore
without reshuffling. The server authenticates the actor, parses the command,
checks the receipt and revision or phase, then calls `transition(game, guestId,
action)`. A rejected move throws `RangeError` and leaves the original snapshot
intact. A successful move returns a new snapshot. Persist the snapshot and new
public history entries atomically. Deduplication, pause, abandonment and rematch
belong to the match service. Each rematch needs a fresh ID and deal.

After commit send only `project(game, guestId)` to that guest, with match ID
and revision added by the server. The owner sees their assigned role immediately.
Public roles appear as business turns begin. Only submission flags are public
until voting resolves. No player sees another hand, ranking or private preview.

## Rule matrix

The [engine tests](../tests/engine.test.mjs) call the public API.
[Transitions](../packages/engine/src/index.ts) own phase sequencing and projection.
[Rules](../packages/engine/src/rules.ts) calculate legal options, power effects,
settlement and score.

| Rule | Interpretation | Test coverage |
| --- | --- | --- |
| Morning | Three distinct choices. Assign in rotating order after everyone submits. | Seeded 3–8 seat matches, ranking privacy, identical picks and deterministic fallback |
| Business | Each turn starts with two coins and a card. Build or pass ends the turn. | Ownership, affordability, duplicate designs, card conservation and phase guards |
| Contractor, Smuggler | Optional discount before construction. Smuggler takes evidence even if passing. | Discount floor, infrastructure restriction, evidence, repeated power |
| Mayor | Named category rewards all builders, including earlier turns. Suspension only blocks building income and newspaper bonuses. | Earlier builder receives the coin |
| Police Chief, Judge | Target a rival underworld card instance, then optionally restore it. | Missing target, income, evidence, bonus and retained prestige |
| Crime Boss, Journalist, Bar Owner | Immediate evidence affects Journalist eligibility. Only the Bar Owner sees tomorrow's event. Round six grants cash. | Threshold, prestige, multiple scandals, preview privacy and final round |
| Councilor, Banker | Bank vote counts toward majority. Banker earns on contribution even if the project fails. | Every seat count, immutable pledges, hidden spending and payouts |
| Night | Only operating buildings earn income, evidence and headline bonuses. Every triple removes three evidence and costs two points. | Every card design, all headlines, suspension and multiple penalties |
| Results | Complete night six before totals. Tied leaders all win. | Example eleven points, ties despite unequal cash and terminal rejection |
