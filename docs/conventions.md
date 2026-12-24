# Engineering conventions

Follow [repository instructions](../AGENTS.md) for branches, review and merge authority.
Keep each change scoped to its issue. Record substantial choices with context, alternatives and consequences
in a numbered Markdown file under `docs/decisions/`.

## Types and state

- Use strict TypeScript across the [workspace boundaries](architecture.md). Parse untrusted values as unknown
  through runtime schemas. Model phases and outcomes as discriminated unions with exhaustive handling.
- Keep game logic deterministic. Return stable error codes and semantic events. Never derive actor,
  funds, turn, points or random outcomes from a client's claims. Explicitly construct each viewer's fields.
- Separate stable design IDs from card instance IDs. Version rules together with content. Retain old readers
  and definitions until all pinned matches expire. Add fixtures and update the rule matrix with each behavior change.
- Commit the workspace lockfile. Serialize migrations, enforce invariants in the database and test on isolated
  PostgreSQL. Use additive migrations before compatible releases. Keep secrets out of fixtures and browser configuration.

## Language and interaction

Register pt-BR and en at entry. Prefer supported saved choice, then browser preference (Portuguese variants
map to pt-BR), then English. Switch without reconnecting. Keep history as event keys and typed parameters.
For example, store `building.opened` with actor, design ID and cost. Resolve noun phrases, articles and
i18next plural forms locally. Avoid joining translated fragments. Never translate player chat.

Localize prompts, rules, errors, labels, scores and accessible names. Provide visible focus, keyboard access,
reduced motion, usable touch targets and category icons alongside colors. Expose legal choices without hover.
Show pending, empty, failure and reconnect states. Confirm consequential actions.

Use original, text-free artwork. Record asset ID, source, creator and license in the manifest.
Label placeholders during construction and replace them before visual acceptance. Run the relevant
[checks](testing.md) and include evidence and outstanding limitations in the PR.
