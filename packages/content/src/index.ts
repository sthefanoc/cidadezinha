export const bakery = {
  id: "bakery",
  category: "commerce",
  cost: 3,
  prestige: 2,
  income: 1,
} as const;

export const locales = {
  en: {
    label: "English",
    translation: {
      language: "Language",
      sample: "Development preview",
      commerce: "Commerce",
      bakery: "Bakery",
      bakeryPhrase: "a bakery",
      tagline: "A little city. Big ambitions.",
      opened: "{{actor}} built {{building}} for {{cost}}.",
      coins_one: "{{count}} coin",
      coins_other: "{{count}} coins",
      income_one: "Earn {{count}} coin each night while operating.",
      income_other: "Earn {{count}} coins each night while operating.",
      prestige: "Prestige",
      cost: "Cost",
    },
  },
  "pt-BR": {
    label: "Português",
    translation: {
      language: "Idioma",
      sample: "Prévia de construção",
      commerce: "Comércio",
      bakery: "Padaria",
      bakeryPhrase: "uma padaria",
      tagline: "Uma cidade pequena. Grandes ambições.",
      opened: "{{actor}} construiu {{building}} por {{cost}}.",
      coins_one: "{{count}} moeda",
      coins_many: "{{count}} moedas",
      coins_other: "{{count}} moedas",
      income_one: "Receba {{count}} moeda por noite em funcionamento.",
      income_many: "Receba {{count}} moedas por noite em funcionamento.",
      income_other: "Receba {{count}} moedas por noite em funcionamento.",
      prestige: "Prestígio",
      cost: "Custo",
    },
  },
} as const;

export type Locale = keyof typeof locales;
export const supported = Object.keys(locales) as Locale[];
export function chooseLocale(
  saved: string | null,
  preferences: readonly string[],
): Locale {
  for (const tag of [saved, ...preferences]) {
    if (!tag) continue;
    const language = tag.toLowerCase().split("-")[0];
    const match =
      supported.find((code) => code.toLowerCase() === tag.toLowerCase()) ??
      supported.find((code) => code.split("-")[0] === language);
    if (match) return match;
  }
  return "en";
}
