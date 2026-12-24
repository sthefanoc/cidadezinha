import {
  catalogFor,
  type CardId,
  type RoleId,
} from "@cidadezinha/content/catalog";
import type { Game, Player, Score, Legal } from "./types.js";

export const catalog = catalogFor("v1");
export function required<T>(value: T | undefined | null): T {
  if (value == null) throw new RangeError("invalid_state");
  return value;
}
export function design(cardId: CardId) {
  const card = required(catalog.cards.find((c) => c.id === cardId));
  return required(catalog.designs.find((d) => d.id === card.designId));
}
export function score(p: Player): Score {
  const designs = p.buildings.map(design);
  const buildings = designs.reduce((sum, d) => sum + d.prestige, 0);
  const diversity = new Set(designs.map((d) => d.category)).size;
  const penalties = p.scandals * 2;
  return {
    buildings,
    diversity,
    council: p.council,
    roles: p.roles,
    penalties,
    total: buildings + diversity + p.council + p.roles - penalties,
  };
}
export function ordered(g: Game, offset: number) {
  return required(g.players[(g.round - 1 + offset) % g.players.length]);
}
export function headline(g: Game) {
  return required(g.events[g.round - 1]);
}
function targets(g: Game, p: Player, role: RoleId): (string | null)[] {
  const rivals = g.players.filter((other) => other !== p);
  switch (role) {
    case "mayor":
      return catalog.categories.map((c) => c.id);
    case "policeChief":
      return rivals.flatMap((other) =>
        other.buildings.filter((id) => design(id).category === "underworld"),
      );
    case "judge":
      return g.suspended ? [g.suspended] : [];
    case "banker":
      return rivals.map((other) => other.guestId);
    case "journalist":
      return rivals.some((other) => other.evidence >= 2) ? [null] : [];
    case "barOwner":
    case "smuggler":
    case "crimeBoss":
    case "contractor":
    case "councilor":
      return [null];
  }
}
export function legal(g: Game, p: Player): Legal {
  const result: Legal = {
    rank: false,
    powerTargets: [],
    builds: [],
    pass: false,
    pledges: [],
  };
  switch (g.phase.kind) {
    case "finished":
      break;
    case "ranking":
      result.rank = !p.ranking;
      break;
    case "council":
      if (p.pledge === null) result.pledges = p.coins > 0 ? [0, 1] : [0];
      break;
    case "business": {
      if (ordered(g, g.phase.turn) !== p) break;
      result.pass = true;
      if (!p.power) result.powerTargets = targets(g, p, required(p.role));
      const existing = new Set(p.buildings.map((id) => design(id).id));
      for (const cardId of p.hand) {
        const d = design(cardId);
        const discount =
          p.power &&
          (p.role === "smuggler" ||
            (p.role === "contractor" && d.category === "infrastructure"));
        const cost = Math.max(0, d.cost - (discount ? 2 : 0));
        if (!existing.has(d.id) && cost <= p.coins)
          result.builds.push({ cardId, cost });
      }
    }
  }
  return result;
}
export function usePower(g: Game, p: Player, target: string | null) {
  const role = required(p.role);
  p.power = { target };
  switch (role) {
    case "policeChief":
      g.suspended = required(catalog.cards.find((c) => c.id === target)).id;
      break;
    case "judge":
      g.suspended = null;
      break;
    case "banker":
      required(g.players.find((other) => other.guestId === target)).coins += 2;
      break;
    case "journalist":
      p.roles++;
      break;
    case "barOwner":
      if (g.round === catalog.rounds) p.coins++;
      break;
    case "crimeBoss":
      p.coins += 3;
      p.evidence += 2;
      break;
    case "smuggler":
      p.evidence++;
      break;
  }
  g.history.push({
    round: g.round,
    kind: "power",
    actor: p.guestId,
    role,
    target,
  });
}
function earnsBonus(p: Player, g: Game, operating: CardId[]) {
  const effect = required(
    catalog.events.find((e) => e.id === headline(g)),
  ).effect;
  switch (effect.kind) {
    case "owner":
      return operating.some((id) => design(id).category === effect.category);
    case "builder":
      return (
        p.built !== null &&
        operating.includes(p.built) &&
        design(p.built).category === effect.category
      );
    case "noBuild":
      return p.built === null;
    case "diversity":
      return new Set(operating.map((id) => design(id).category)).size >= 3;
    case "contributor":
      return p.pledge === 1;
  }
}
export function councilAndNight(g: Game) {
  const { players, round } = g;
  const bankVote = players.some((p) => p.role === "councilor" && p.power);
  const contributors = players
    .filter((p) => p.pledge === 1)
    .map((p) => p.guestId);
  const passed = contributors.length + Number(bankVote) > players.length / 2;
  g.history.push({ kind: "council", round, contributors, bankVote, passed });
  const category = players.find((p) => p.role === "mayor")?.power?.target;
  for (const p of players) {
    p.coins += Number(passed) - required(p.pledge);
    if (passed && p.pledge) p.council += 2;
    const operating = p.buildings.filter((id) => id !== g.suspended);
    let income = 0;
    for (const id of operating) {
      const d = design(id);
      income += d.income;
      p.evidence += d.evidence;
    }
    const eventBonus = Number(earnsBonus(p, g, operating));
    const mayorBonus = Number(
      p.built !== null && design(p.built).category === category,
    );
    const bankerBonus =
      p.role === "banker" &&
      p.power &&
      contributors.includes(required(p.power.target))
        ? 3
        : 0;
    p.coins += income + eventBonus + mayorBonus + bankerBonus;
    const scandals = Math.floor(p.evidence / 3);
    p.evidence %= 3;
    p.scandals += scandals;
    g.history.push({
      kind: "night",
      actor: p.guestId,
      round,
      income,
      eventBonus,
      mayorBonus,
      bankerBonus,
      scandals,
    });
    p.power = null;
    p.built = null;
    p.pledge = null;
    p.role = null;
  }
  g.suspended = null;
  if (round === catalog.rounds) g.phase = { kind: "finished" };
  else {
    g.round++;
    g.phase = { kind: "ranking" };
    g.history.push({ kind: "morning", round: g.round, headline: headline(g) });
  }
}
