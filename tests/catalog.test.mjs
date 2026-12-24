import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogFor } from "../packages/content/src/catalog.ts";
import { bakery, supported } from "../packages/content/src/index.ts";
const catalog = catalogFor("v1");
const { categories, designs, cards, roles, events } = catalog;

test("v1 remains pinned and immutable, unknown versions cannot silently fall back", () => {
  assert.equal(catalog.version, "v1");
  assert.deepEqual(
    [catalog.startingCoins, catalog.startingCards, catalog.rounds],
    [6, 3, 6],
  );
  assert.throws(() => catalogFor("v2"), RangeError);
  assert.throws(() => {
    catalog.roles[0].name.en = "changed";
  }, TypeError);
  assert.throws(() => catalog.cards.reverse(), TypeError);
  assert.equal(catalogFor("v1"), catalog);
});

test("designs produce 120 distinct instances across six categories", () => {
  const all = [...categories, ...designs, ...cards, ...roles, ...events];
  assert.equal(new Set(all.map((item) => item.id)).size, all.length);
  assert.equal(categories.length, 6);
  assert.equal(designs.length, 30);
  assert.equal(cards.length, 120);
  for (const category of categories) {
    assert.deepEqual(
      designs
        .filter((d) => d.category === category.id)
        .map((d) => d.cost)
        .sort(),
      [2, 3, 4, 5, 6],
    );
  }
  for (const design of designs) {
    const income = { commerce: 1, underworld: 2 }[design.category] ?? 0;
    assert.equal(design.income, income);
    assert.equal(design.evidence, Number(design.category === "underworld"));
    assert.equal(design.prestige, design.cost - Number(income > 0));
    assert.deepEqual(
      cards.filter((c) => c.designId === design.id).map((c) => c.id),
      [1, 2, 3, 4].map((copy) => `${design.id}:${copy}`),
    );
  }
  const sample = designs.find((d) => d.id === "bakery");
  for (const [key, value] of Object.entries(bakery))
    assert.equal(sample[key], value);
  const bridge = designs.find((d) => d.id === "bridge");
  assert.deepEqual(
    [bridge.category, bridge.cost, bridge.prestige],
    ["infrastructure", 4, 4],
  );
});

test("all required powers and event targets are available", () => {
  assert.deepEqual(
    roles.map((r) => r.id),
    [
      "mayor",
      "councilor",
      "policeChief",
      "judge",
      "banker",
      "contractor",
      "journalist",
      "barOwner",
      "crimeBoss",
      "smuggler",
    ],
  );
  assert.equal(events.length, 15);
  assert.equal(catalog.tutorialFirstEvent, "festaJunina");
  assert.deepEqual(
    events.find((e) => e.id === catalog.tutorialFirstEvent).effect,
    { kind: "owner", category: "entertainment" },
  );
  for (const kind of ["owner", "builder"]) {
    assert.deepEqual(
      events
        .filter((e) => e.effect.kind === kind)
        .map((e) => e.effect.category)
        .sort(),
      categories.map((c) => c.id).sort(),
    );
  }
  for (const kind of ["contributor", "diversity", "noBuild"])
    assert.equal(events.filter((e) => e.effect.kind === kind).length, 1);
});

for (const locale of supported) {
  test(`${locale} names, phrases, powers and headlines are complete`, () => {
    for (const [items, extra] of [
      [categories, null],
      [designs, "phrase"],
      [roles, "power"],
      [events, "description"],
    ]) {
      assert.equal(
        new Set(items.map((item) => item.name[locale])).size,
        items.length,
      );
      for (const item of items) {
        assert.ok(item.name[locale].trim());
        if (extra) assert.ok(item[extra][locale].trim());
        if (extra === "phrase")
          assert.match(
            item.phrase[locale],
            locale === "en" ? /^an? / : /^uma? /,
          );
      }
    }
  });
}
