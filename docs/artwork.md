# Cidadezinha artwork

The [asset manifest](../packages/content/art.json) records ID, public source,
creator and license for each of 65 original SVGs. The [drawing modules](../scripts/art/)
compose hand-authored paths and shapes. No external fonts, image requests,
embedded copy or third-party artwork are needed. The existing M0 bakery sample
remains documented [separately](languages.md).

| Public URL | Count | View box |
| --- | ---: | --- |
| `/art/roles/{id}.svg` | 10 | 240 × 240 |
| `/art/designs/{id}.svg` | 30 | 320 × 210 |
| `/art/events/{id}.svg` | 15 | 320 × 210 |
| `/art/categories/{id}.svg` | 6 | 100 × 100 |
| `/art/town.svg` | 1 | 1280 × 672 |
| `/art/{role,development,event}Back.svg` | 3 | 240 × 336 |

Use the pinned catalog ID, without the instance suffix. Keep the localized
heading visible beside the illustration and give decorative images empty alt
text. Pair category icons with translated labels. Display a generic card back
until an identity is public or the current player owns the card. Never use an
asset URL to send secret information.

To revise the set, edit the drawing modules and run from the repository root
under Node 24.

```sh
node scripts/art/build.mjs
node --test tests/art.test.mjs
git diff --check
```

Commit the generated files and manifest alongside the source. Review the set
in a browser at card size and check that all images load, silhouettes are
distinct and details stay legible. The files are served unchanged by Vite.
