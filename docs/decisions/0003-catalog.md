# 0003 · Versioned game catalog

The lobby already records `v1` in `matches.rules_version`. Resolve that
stored value with `catalogFor(version)` from `@cidadezinha/content/catalog`
on start and restore. Unknown versions fail closed. Retain prior catalogs and
engine readers for active matches when introducing new versions. Never store
translated text in place of IDs.

The public catalog is immutable. Shuffle a copy of the card and headline
arrays on the server. The catalog lists possible instances without revealing
the private shuffle. Use `card.id` for ownership and `card.designId` for the
duplicate-building rule. Names, development noun phrases, powers and event
descriptions are indexed by locale. Art provenance is tracked separately.

## Initial rules matrix

[Catalog source](../../packages/content/src/catalog.ts) and
[contract tests](../../tests/catalog.test.mjs) cover the definitions below.
The [technical specification](../technical-spec.md) defines resolution.
Engine tests must cover execution before M2 exit.

| IDs | Definition | Resolution |
| --- | --- | --- |
| commerce, underworld | Five designs each with costs 2–6 and prestige one below cost | Each operating building earns one or two coins respectively. Underworld also adds one evidence. |
| infrastructure, entertainment, culture, services | Five designs each with costs 2–6 | Printed prestige equals cost. No base income. |
| mayor, councilor, policeChief, judge, banker, contractor, journalist, barOwner, crimeBoss, smuggler | Optional powers per role | Use the ID as the effect discriminator. Apply at most once before construction. |
| festaJunina, payday, holiday, blackout, tourists, rush | owner | At night pay one coin per player with an operating building in the target category, regardless of count. |
| fair, ribbons, detour, loophole, grants, expansion | builder | Same check restricted to this round's new building. |
| mutirao | contributor | Pay one coin to each contributor even on project failure. Exclude the Councilor's bank vote. |
| award | diversity | Pay one coin to each owner of operating buildings in at least three distinct categories. |
| quiet | noBuild | Pay one coin to each player who built nothing this round. |

The tutorial reserves Festa Junina for the first draw and shuffles the other
fourteen events. Standard play shuffles all fifteen. The extra categories and
fourteen additional headlines are playtest choices. Equal cost ranges and
single-coin bonuses give a baseline for later balance comparisons.
