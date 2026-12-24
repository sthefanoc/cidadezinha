import assert from "node:assert/strict";
import { test } from "node:test";
import { createInstance } from "i18next";
import {
  chooseLocale,
  locales,
  supported,
  bakery,
} from "../packages/content/src/index.ts";

test("saved preference, Portuguese variants, ordered browser languages and fallback", () => {
  assert.equal(chooseLocale("en", ["pt-BR"]), "en");
  assert.equal(chooseLocale("pt-BR", ["en"]), "pt-BR");
  assert.equal(chooseLocale("invalid", ["de", "pt-PT"]), "pt-BR");
  assert.equal(chooseLocale(null, ["PT"]), "pt-BR");
  assert.equal(chooseLocale(null, ["fr"]), "en");
});
const suffix = /_(zero|one|two|few|many|other)$/;
const tokens = (value) => value.match(/{{[^}]+}}/g)?.sort() ?? [];
for (const locale of supported) {
  test(`${locale} keys, interpolation and CLDR plurals`, () => {
    const entries = locales[locale].translation;
    const plural = new Intl.PluralRules(locale).resolvedOptions()
      .pluralCategories;
    const expected = new Set();
    for (const [key, value] of Object.entries(locales.en.translation)) {
      const keys = suffix.test(key)
        ? plural.map((category) => key.replace(suffix, `_${category}`))
        : [key];
      for (const variant of keys) {
        expected.add(variant);
        assert.ok(entries[variant]?.trim(), variant);
        assert.deepEqual(tokens(entries[variant]), tokens(value), variant);
      }
    }
    assert.deepEqual(new Set(Object.keys(entries)), expected);
  });
  test(`${locale} semantic event renders a localized article and cost`, async () => {
    const i = createInstance();
    await i.init({ resources: locales, lng: locale, fallbackLng: false });
    const event = { actor: "Ana", design: bakery.id, cost: 3 };
    assert.equal(
      i.t("opened", {
        actor: event.actor,
        building: i.t(`${event.design}Phrase`),
        cost: i.t("coins", { count: event.cost }),
      }),
      locale === "en"
        ? "Ana built a bakery for 3 coins."
        : "Ana construiu uma padaria por 3 moedas.",
    );
  });
}
