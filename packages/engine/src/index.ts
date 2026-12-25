import type { Game, GameView, Action } from "./types.js";
import {
  catalog,
  ordered,
  required,
  headline,
  score,
  legal,
  usePower,
  councilAndNight,
} from "./rules.js";
export type * from "./types.js";

type Draw = (maxExclusive: number) => number;
function shuffle<T>(values: readonly T[], draw: Draw) {
  const items = [...values];
  for (let i = items.length - 1; i > 0; i--) {
    const j = draw(i + 1);
    if (!Number.isInteger(j) || j < 0 || j > i)
      throw new RangeError("invalid_draw");
    const item = required(items[i]);
    items[i] = required(items[j]);
    items[j] = item;
  }
  return items;
}

export function createGame(
  guestIds: string[],
  preset: "standard" | "tutorial",
  randomInt: Draw,
): Game {
  if (
    guestIds.length < 3 ||
    guestIds.length > 8 ||
    guestIds.some((id) => !id) ||
    new Set(guestIds).size !== guestIds.length
  )
    throw new RangeError("invalid_roster");
  const deck = shuffle(
    catalog.cards.map((c) => c.id),
    randomInt,
  );
  const events = shuffle(
    catalog.events.map((e) => e.id),
    randomInt,
  );
  if (preset === "tutorial") {
    events.splice(events.indexOf(catalog.tutorialFirstEvent), 1);
    events.unshift(catalog.tutorialFirstEvent);
  }
  const fallback = Array.from({ length: catalog.rounds }, () =>
    shuffle(
      catalog.roles.map((r) => r.id),
      randomInt,
    ),
  );
  const players = shuffle(guestIds, randomInt).map((guestId) => ({
    guestId,
    hand: deck.splice(0, catalog.startingCards),
    buildings: [],
    coins: catalog.startingCoins,
    evidence: 0,
    scandals: 0,
    council: 0,
    roles: 0,
    built: null,
    role: null,
    ranking: null,
    pledge: null,
    power: null,
  }));
  return {
    version: catalog.version,
    players,
    deck,
    events,
    fallback,
    round: 1,
    phase: { kind: "ranking" },
    suspended: null,
    history: [{ round: 1, kind: "morning", headline: required(events[0]) }],
  };
}
function beginTurn(g: Game, turn: number) {
  g.phase = { kind: "business", turn };
  const p = ordered(g, turn);
  p.coins += 2;
  p.hand.push(required(g.deck.shift()));
  g.history.push({
    kind: "turn",
    actor: p.guestId,
    round: g.round,
    role: required(p.role),
  });
}
function assign(g: Game) {
  const free = new Set(required(g.fallback[g.round - 1]));
  for (let i = 0; i < g.players.length; i++) {
    const p = ordered(g, i);
    p.role = required(
      required(p.ranking).find((role) => free.has(role)) ??
        free.values().next().value,
    );
    free.delete(p.role);
    p.ranking = null;
  }
  beginTurn(g, 0);
}
function reject(): never {
  throw new RangeError("illegal_action");
}
function seat(g: Game, id: string) {
  if (g.version !== catalog.version)
    throw new RangeError("unsupported_version");
  return g.players.find((p) => p.guestId === id) ?? reject();
}
function copy<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}
export function transition(game: Game, guestId: string, action: Action): Game {
  const g = copy(game);
  const p = seat(g, guestId);
  const options = legal(g, p);
  const actor = p.guestId,
    round = g.round;
  switch (action.type) {
    case "rank": {
      if (
        !options.rank ||
        !Array.isArray(action.roles) ||
        action.roles.length !== 3 ||
        new Set(action.roles).size !== 3
      )
        reject();
      p.ranking = Array.from(
        action.roles,
        (id) => catalog.roles.find((role) => role.id === id)?.id ?? reject(),
      );
      if (g.players.every((player) => player.ranking)) assign(g);
      break;
    }
    case "power":
      if (!options.powerTargets.includes(action.target)) reject();
      usePower(g, p, action.target);
      break;
    case "build":
    case "pass": {
      if (!options.pass || g.phase.kind !== "business") reject();
      if (action.type === "pass")
        g.history.push({ kind: "pass", actor, round });
      else {
        const { cardId, cost } =
          options.builds.find((b) => b.cardId === action.cardId) ?? reject();
        p.coins -= cost;
        p.hand.splice(p.hand.indexOf(cardId), 1);
        p.buildings.push(cardId);
        p.built = cardId;
        const designId = required(
          catalog.cards.find((c) => c.id === cardId),
        ).designId;
        g.history.push({ kind: "build", actor, round, designId, cost });
      }
      if (g.phase.turn + 1 === g.players.length) g.phase = { kind: "council" };
      else beginTurn(g, g.phase.turn + 1);
      break;
    }
    case "pledge":
      if (!options.pledges.includes(action.coins)) reject();
      p.pledge = action.coins;
      if (g.players.every((player) => player.pledge !== null))
        councilAndNight(g);
      break;
    default:
      reject();
  }
  return g;
}
export function project(g: Game, guestId: string): GameView {
  const me = seat(g, guestId);
  const phase = g.phase.kind;
  const turn = g.phase.kind === "business" ? g.phase.turn : 0;
  const players = g.players.map((p, index) => {
    const position =
      (index - g.round + 1 + g.players.length * 2) % g.players.length;
    const visible =
      phase === "council" || (phase === "business" && position <= turn);
    return {
      guestId: p.guestId,
      coins: p.coins,
      evidence: p.evidence,
      score: score(p),
      role: visible ? p.role : null,
      submitted: p.ranking !== null || p.pledge !== null,
      buildings: p.buildings.map((cardId) => ({
        cardId,
        suspended: g.suspended === cardId,
      })),
    };
  });
  const high = Math.max(...players.map((p) => p.score.total));
  return {
    phase,
    phaseId: [g.round, phase, turn].join(":"),
    round: g.round,
    firstId: ordered(g, 0).guestId,
    activeId: phase === "business" ? ordered(g, turn).guestId : null,
    headline: headline(g),
    players,
    hand: [...me.hand],
    role: me.role,
    preview:
      me.role === "barOwner" && me.power && g.round < catalog.rounds
        ? required(g.events[g.round])
        : null,
    legal: legal(g, me),
    history: copy(g.history),
    winners:
      phase === "finished"
        ? players.filter((p) => p.score.total === high).map((p) => p.guestId)
        : [],
  };
}
