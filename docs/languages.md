# Language and card preview

Run the [production preview](setup.md). Open a fresh browser context with
Portuguese (Portugal) and verify Padaria, 3 moedas and Prestígio 2. Tab to
English, press Enter and check Bakery, 3 coins and Prestige 2 without a reload.
Refresh to confirm persistence. If storage is disabled the choice lasts for
the page session. Unsupported browser languages fall back to English.

Register a language in `packages/content/src/index.ts`. Give it its native
label, every English message key and the plural variants required by
`Intl.PluralRules`. Keep noun phrases together with articles and use stable
design IDs. Run `npm test` for key, interpolation and plural checks and update
the localized history examples. Review natural phrasing separately.

Tailwind tokens in `apps/web/src/style.css` define ink, paper, clay and honey.
Use visible button focus and pressed states. Card imagery is decorative when
the adjacent heading identifies the design.

## Asset manifest

| ID | Source | Creator | License |
| --- | --- | --- | --- |
| bakery | [Original SVG](../apps/web/public/bakery.svg) | Codex for Cidadezinha | Project use only, no third-party assets |
