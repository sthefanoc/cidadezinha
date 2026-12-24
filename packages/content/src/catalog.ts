import type { Locale } from "./index.js";

type Copy = Readonly<Record<Locale, string>>;
const text = (en: string, pt: string): Copy => ({ en, "pt-BR": pt });
const categories = [
  { id: "commerce", name: text("Commerce", "Comércio") },
  { id: "infrastructure", name: text("Infrastructure", "Infraestrutura") },
  { id: "entertainment", name: text("Entertainment", "Lazer") },
  { id: "underworld", name: text("Underworld", "Submundo") },
  { id: "culture", name: text("Culture", "Cultura") },
  { id: "services", name: text("Services", "Serviços") },
] as const;
export type CategoryId = (typeof categories)[number]["id"];

function design<const Id extends string>(
  id: Id,
  category: CategoryId,
  cost: 2 | 3 | 4 | 5 | 6,
  en: string,
  pt: string,
  article: "um" | "uma",
) {
  const income =
    category === "commerce" ? 1 : category === "underworld" ? 2 : 0;
  return {
    id,
    category,
    cost,
    prestige: cost - Number(income > 0),
    income,
    evidence: Number(category === "underworld"),
    name: text(en, pt),
    phrase: text(
      `${/^[aeiou]/i.test(en) ? "an" : "a"} ${en.toLowerCase()}`,
      `${article} ${pt.toLowerCase()}`,
    ),
  } as const;
}
const designs = [
  design("fruitStand", "commerce", 2, "Fruit stand", "Banca de frutas", "uma"),
  design("bakery", "commerce", 3, "Bakery", "Padaria", "uma"),
  design("bar", "commerce", 4, "Corner bar", "Boteco", "um"),
  design("grocery", "commerce", 5, "Grocery store", "Mercearia", "uma"),
  design(
    "market",
    "commerce",
    6,
    "Municipal market",
    "Mercado municipal",
    "um",
  ),
  design("busStop", "infrastructure", 2, "Bus stop", "Ponto de ônibus", "um"),
  design("footbridge", "infrastructure", 3, "Footbridge", "Passarela", "uma"),
  design("bridge", "infrastructure", 4, "Bridge", "Ponte", "uma"),
  design("station", "infrastructure", 5, "Bus terminal", "Rodoviária", "uma"),
  design("reservoir", "infrastructure", 6, "Reservoir", "Represa", "uma"),
  design("bandstand", "entertainment", 2, "Bandstand", "Coreto", "um"),
  design("court", "entertainment", 3, "Sports court", "Quadra", "uma"),
  design("danceHall", "entertainment", 4, "Dance hall", "Salão de baile", "um"),
  design("cinema", "entertainment", 5, "Movie theater", "Cinema", "um"),
  design("stadium", "entertainment", 6, "Stadium", "Estádio", "um"),
  design(
    "bettingDen",
    "underworld",
    2,
    "Betting den",
    "Banca clandestina",
    "uma",
  ),
  design("speakeasy", "underworld", 3, "Speakeasy", "Bar clandestino", "um"),
  design(
    "bingo",
    "underworld",
    4,
    "Illegal bingo hall",
    "Bingo clandestino",
    "um",
  ),
  design(
    "warehouse",
    "underworld",
    5,
    "Smuggler’s warehouse",
    "Galpão de contrabando",
    "um",
  ),
  design(
    "casino",
    "underworld",
    6,
    "Underground casino",
    "Cassino clandestino",
    "um",
  ),
  design("mural", "culture", 2, "Mural", "Mural", "um"),
  design("studio", "culture", 3, "Art studio", "Ateliê", "um"),
  design("library", "culture", 4, "Library", "Biblioteca", "uma"),
  design("theater", "culture", 5, "Playhouse", "Teatro", "um"),
  design("museum", "culture", 6, "Museum", "Museu", "um"),
  design(
    "repairShop",
    "services",
    2,
    "Bike repair shop",
    "Bicicletaria",
    "uma",
  ),
  design(
    "postOffice",
    "services",
    3,
    "Post office",
    "Agência dos correios",
    "uma",
  ),
  design("clinic", "services", 4, "Health clinic", "Posto de saúde", "um"),
  design("school", "services", 5, "School", "Escola", "uma"),
  design("hospital", "services", 6, "Hospital", "Hospital", "um"),
] as const;
export type DesignId = (typeof designs)[number]["id"];
export type CardId = `${DesignId}:${1 | 2 | 3 | 4}`;
const cards = designs.flatMap(({ id }) =>
  ([1, 2, 3, 4] as const).map((copy) => ({
    id: `${id}:${copy}` as const,
    designId: id,
  })),
);

const roles = [
  {
    id: "mayor",
    name: text("Mayor", "Prefeito"),
    power: text(
      "Choose a category. Tonight, everyone who built in it this round earns one coin, even if they built earlier.",
      "Escolha uma categoria. À noite, cada pessoa que construiu nela nesta rodada ganha uma moeda, mesmo se já tiver jogado.",
    ),
  },
  {
    id: "councilor",
    name: text("Councilor", "Vereador"),
    power: text(
      "Add one bank vote to the project. It awards no personal points and leaves the majority threshold unchanged.",
      "Some um voto do banco ao projeto. Esse voto não dá pontos pessoais nem altera a maioria necessária.",
    ),
  },
  {
    id: "policeChief",
    name: text("Police Chief", "Delegado"),
    power: text(
      "Suspend one rival underworld business for tonight.",
      "Suspenda um negócio do submundo de um rival nesta noite.",
    ),
  },
  {
    id: "judge",
    name: text("Judge", "Juiz"),
    power: text("Lift one suspension.", "Revogue uma suspensão."),
  },
  {
    id: "banker",
    name: text("Banker", "Banqueiro"),
    power: text(
      "Give another player two bank coins. If they contribute, collect three bank coins tonight.",
      "Dê duas moedas do banco a outra pessoa. Se ela contribuir, receba três moedas do banco à noite.",
    ),
  },
  {
    id: "contractor",
    name: text("Contractor", "Empreiteiro"),
    power: text(
      "Pay two coins less for infrastructure this turn, down to zero.",
      "Pague duas moedas a menos por infraestrutura neste turno, até o mínimo de zero.",
    ),
  },
  {
    id: "journalist",
    name: text("Journalist", "Jornalista"),
    power: text(
      "Gain one prestige if any rival now has at least two evidence tokens.",
      "Ganhe um ponto de prestígio se algum rival tiver pelo menos duas provas agora.",
    ),
  },
  {
    id: "barOwner",
    name: text("Bar Owner", "Dono do Boteco"),
    power: text(
      "Peek at tomorrow’s headline in private. In round six, take one coin instead.",
      "Veja em segredo a manchete de amanhã. Na sexta rodada, receba uma moeda em vez disso.",
    ),
  },
  {
    id: "crimeBoss",
    name: text("Crime Boss", "Chefão"),
    power: text(
      "Take three coins and two evidence tokens now.",
      "Receba três moedas e duas provas agora.",
    ),
  },
  {
    id: "smuggler",
    name: text("Smuggler", "Contrabandista"),
    power: text(
      "Take one evidence token to reduce this turn’s build cost by two coins, down to zero.",
      "Receba uma prova para reduzir o custo da construção deste turno em duas moedas, até o mínimo de zero.",
    ),
  },
] as const;
export type RoleId = (typeof roles)[number]["id"];

export type EventEffect =
  | { readonly kind: "owner" | "builder"; readonly category: CategoryId }
  | { readonly kind: "contributor" | "diversity" | "noBuild" };
function headline<const Id extends string>(
  id: Id,
  en: string,
  pt: string,
  effect: EventEffect,
) {
  let description: Copy;
  switch (effect.kind) {
    case "owner":
    case "builder": {
      const category = categories.find((c) => c.id === effect.category)?.name;
      if (!category) throw new Error("Unknown category");
      description =
        effect.kind === "owner"
          ? text(
              `Tonight, earn one coin if you have an operating building in this category: ${category.en}.`,
              `À noite, ganhe uma moeda se tiver uma construção em funcionamento na categoria ${category["pt-BR"]}.`,
            )
          : text(
              `Tonight, earn one coin if you built in this category this round and the building is operating: ${category.en}.`,
              `À noite, ganhe uma moeda se a construção desta rodada estiver em funcionamento e for da categoria ${category["pt-BR"]}.`,
            );
      break;
    }
    case "contributor":
      description = text(
        "Tonight, earn one coin if you contributed to the project, even if it failed.",
        "À noite, ganhe uma moeda se contribuiu para o projeto, mesmo que ele não tenha sido aprovado.",
      );
      break;
    case "diversity":
      description = text(
        "Tonight, earn one coin if you have operating buildings in at least three categories.",
        "À noite, ganhe uma moeda se tiver construções em funcionamento em pelo menos três categorias.",
      );
      break;
    case "noBuild":
      description = text(
        "Tonight, earn one coin if you built nothing this round.",
        "À noite, ganhe uma moeda se não construiu nesta rodada.",
      );
      break;
  }
  return { id, name: text(en, pt), effect, description } as const;
}
const events = [
  headline(
    "festaJunina",
    "June festival fills the square",
    "Festa Junina lota a praça",
    { kind: "owner", category: "entertainment" },
  ),
  headline(
    "payday",
    "Payday brings out shoppers",
    "Saiu o pagamento, o comércio lotou",
    { kind: "owner", category: "commerce" },
  ),
  headline(
    "holiday",
    "Holiday traffic breaks records",
    "Feriado bate recorde de trânsito",
    { kind: "owner", category: "infrastructure" },
  ),
  headline(
    "blackout",
    "Blackout keeps inspectors home",
    "Apagão dá folga à fiscalização",
    { kind: "owner", category: "underworld" },
  ),
  headline(
    "tourists",
    "Tour buses roll into town",
    "Excursões chegam à cidade",
    { kind: "owner", category: "culture" },
  ),
  headline("rush", "Queues start before dawn", "Fila começa de madrugada", {
    kind: "owner",
    category: "services",
  }),
  headline(
    "fair",
    "Funfair seeks new attractions",
    "Parque procura novas atrações",
    { kind: "builder", category: "entertainment" },
  ),
  headline(
    "ribbons",
    "Mayor cuts five ribbons before lunch",
    "Prefeito corta cinco fitas antes do almoço",
    { kind: "builder", category: "commerce" },
  ),
  headline(
    "detour",
    "New routes dodge potholes",
    "Novas rotas desviam dos buracos",
    { kind: "builder", category: "infrastructure" },
  ),
  headline(
    "loophole",
    "Printing error leaves loophole",
    "Erro de impressão abre brecha na lei",
    { kind: "builder", category: "underworld" },
  ),
  headline(
    "grants",
    "Artists win new grants",
    "Artistas conquistam novos incentivos",
    { kind: "builder", category: "culture" },
  ),
  headline(
    "expansion",
    "New facilities ease queues",
    "Novas unidades desafogam filas",
    { kind: "builder", category: "services" },
  ),
  headline("mutirao", "Neighbors pitch in", "Vizinhança organiza mutirão", {
    kind: "contributor",
  }),
  headline(
    "award",
    "Town honors varied neighborhoods",
    "Cidade premia bairros diversificados",
    { kind: "diversity" },
  ),
  headline(
    "quiet",
    "Quiet streets earn a rebate",
    "Ruas sem obras ganham desconto",
    { kind: "noBuild" },
  ),
] as const;
export type EventId = (typeof events)[number]["id"];

function freeze<T>(value: T): Readonly<T> {
  if (value && typeof value === "object") {
    for (const child of Object.values(value)) freeze(child);
    Object.freeze(value);
  }
  return value;
}

const v1 = freeze({
  version: "v1",
  rounds: 6,
  startingCoins: 6,
  startingCards: 3,
  tutorialFirstEvent: "festaJunina",
  categories,
  designs,
  cards: cards as readonly Readonly<(typeof cards)[number]>[],
  roles,
  events,
} as const);

export function catalogFor(version: string) {
  if (version === "v1") return v1;
  throw new RangeError("Unsupported rules version");
}
