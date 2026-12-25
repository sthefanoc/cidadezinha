import test from "node:test";
import assert from "node:assert/strict";
import { catalogFor } from "@cidadezinha/content/catalog";
import { createGame, project, transition } from "@cidadezinha/engine";

const catalog = catalogFor("v1");
const ids = Array.from("abcdefgh");
const fixed = (max) => max - 1;
const game = (n = 3) => createGame(ids.slice(0, n), "tutorial", fixed);
const rank = { type: "rank", roles: ["mayor", "judge", "banker"] };
const pass = { type: "pass" };
const power = (target = null) => ({ type: "power", target });
const build = (cardId) => ({ type: "build", cardId });
const pledge = (coins) => ({ type: "pledge", coins });
const move = (g, action) => transition(g, project(g, "a").activeId, action);
function business(roles, n = 3) {
  let g = game(n);
  for (const p of g.players) {
    const favorite = roles[ids.indexOf(p.guestId)] ?? "contractor";
    const options = [
      favorite,
      ...catalog.roles.map((r) => r.id).filter((id) => id !== favorite),
    ].slice(0, 3);
    g = transition(g, p.guestId, { type: "rank", roles: options });
  }
  return g;
}
function council(g) {
  while (g.phase.kind === "business") g = move(g, pass);
  return g;
}
function resolve(g, votes = []) {
  for (const p of g.players)
    g = transition(g, p.guestId, pledge(Number(votes.includes(p.guestId))));
  return g;
}
const night = (g, id = "a") =>
  g.history.findLast((h) => h.kind === "night" && h.actor === id);
function seeded(seed) {
  let state = seed;
  return (max) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor((state * max) / 4294967296);
  };
}
test("seeded 3–8 seat games rotate priority, conserve cards and finish in six rounds", () => {
  for (let n = 3; n <= 8; n++) {
    const roster = ids.slice(0, n);
    let g = createGame(roster, "standard", seeded(n));
    assert.deepEqual(g, createGame(roster, "standard", seeded(n)));
    const headlines = new Set();
    for (let i = 0; i < 6; i++) {
      const view = project(g, "a");
      assert.equal(view.firstId, g.players[i % n].guestId);
      headlines.add(view.headline);
      for (const id of roster.toReversed()) g = transition(g, id, rank);
      assert.equal(new Set(g.players.map((p) => p.role)).size, n);
      assert.equal(project(g, view.firstId).role, "mayor");
      for (let j = 0; j < n; j++) {
        const actor = g.players[(i + j) % n].guestId;
        const { legal, activeId, players } = project(g, actor);
        assert.equal(actor, activeId);
        assert.equal(players.filter((p) => p.role).length, j + 1);
        assert.ok(legal.pass);
        if (legal.powerTargets.length)
          g = move(g, power(legal.powerTargets[0]));
        const card = project(g, actor).legal.builds[0];
        g = move(g, card ? build(card.cardId) : pass);
      }
      assert.equal(g.phase.kind, "council");
      g = resolve(
        g,
        g.players.filter((p) => p.coins).map((p) => p.guestId),
      );
      const cards = g.deck.concat(
        g.players.flatMap((p) => [...p.hand, ...p.buildings]),
      );
      assert.equal(cards.length, 120);
      assert.equal(new Set(cards).size, 120);
      assert.ok(g.players.every((p) => p.coins >= 0 && !p.role && !p.power));
    }
    assert.equal(headlines.size, 6);
    assert.equal(g.phase.kind, "finished");
    assert.ok(project(g, "a").winners.length);
    for (const action of [pass, power(), pledge(0), rank, build("bakery:1")])
      assert.throws(() => transition(g, "a", action));
  }
});
test("ranking is single submission, masked even to host, and fallback follows explicit shuffle", () => {
  const g = game(8);
  assert.equal(project(g, "a").headline, "festaJunina");
  for (const roles of [
    ["judge", "judge", "mayor"],
    ["bogus", "judge", "mayor"],
    ["judge"],
  ])
    assert.throws(() => transition(g, "a", { type: "rank", roles }));
  assert.throws(() => project(g, "unknown"));
  assert.throws(() => createGame(["a", "b", "a"], "standard", fixed));
  assert.throws(() => createGame(["a", "b"], "standard", fixed));
  assert.throws(() => createGame(ids, "standard", (max) => max));
  let next = transition(g, "b", rank);
  assert.equal(g.players[1].ranking, null);
  assert.throws(() => transition(next, "b", rank));
  const view = project(next, "a");
  assert.equal(view.players[1].submitted, true);
  assert.ok(!JSON.stringify(view).includes("judge"));
  assert.ok(!JSON.stringify(view).includes(next.players[1].hand[0]));
  assert.ok(!("deck" in view || "fallback" in view || "events" in view));
  for (const id of "acdefgh") next = transition(next, id, rank);
  assert.deepEqual(
    next.players.slice(0, 4).map((p) => p.role),
    ["mayor", "judge", "banker", "councilor"],
  );
  assert.equal(project(next, "b").role, "judge");
  assert.equal(project(next, "a").players[1].role, null);
  assert.throws(() => transition(next, "b", pass));
});
test("only owned, affordable and unique designs can be built; contractor and smuggler apply once", () => {
  let g = business(["contractor", "smuggler", "mayor"]);
  g.players[0].hand = ["busStop:1", "bakery:2", "bar:2"];
  g.players[0].buildings = ["bakery:1"];
  g.players[0].coins = 0;
  assert.throws(() => move(g, build("busStop:1")));
  g = move(g, power());
  assert.throws(() => move(g, power()));
  assert.throws(() => move(g, build("bar:2")));
  assert.throws(() => move(g, build("bridge:1")));
  g.players[0].coins = 6;
  assert.throws(() => move(g, build("bakery:2")));
  assert.deepEqual(project(g, "a").legal.builds, [
    { cardId: "busStop:1", cost: 0 },
    { cardId: "bar:2", cost: 4 },
  ]);
  g = move(g, build("busStop:1"));
  assert.equal(g.players[0].coins, 6);
  assert.throws(() => transition(g, "a", build("bar:2")));
  g.players[1].hand = ["bar:3"];
  g = move(g, power());
  assert.equal(g.players[1].evidence, 1);
  g = move(g, build("bar:3"));
  assert.equal(g.players[1].coins, 6);
  g = move(g, power("infrastructure"));
  g = resolve(council(g));
  assert.equal(night(g).mayorBonus, 1);
});
test("suspension cancels income, evidence and event bonus but preserves score. Judge restores all", () => {
  for (const lift of [true, false]) {
    let g = business(["policeChief", "judge", "banker"]);
    assert.throws(() => move(g, power("casino:1")));
    g.players[2].buildings = ["casino:1"];
    g.events[0] = "blackout";
    g = move(g, power("casino:1"));
    g = move(g, pass);
    assert.deepEqual(project(g, "b").legal.powerTargets, ["casino:1"]);
    if (lift) g = move(g, power("casino:1"));
    g = resolve(council(g));
    assert.equal(night(g, "c").income, lift ? 2 : 0);
    assert.equal(night(g, "c").eventBonus, Number(lift));
    assert.equal(g.players[2].evidence, Number(lift));
    assert.equal(g.suspended, null);
    assert.equal(project(g, "a").players[2].score.total, 6);
  }
});
test("crime boss, journalist, multiple scandals and private bar preview", () => {
  let g = business(["crimeBoss", "journalist", "barOwner"]);
  g.players[0].buildings = [
    "casino:1",
    "warehouse:1",
    "bingo:1",
    "speakeasy:1",
  ];
  g = move(g, power());
  assert.equal(g.players[0].coins, 11);
  g = move(move(g, pass), power());
  assert.equal(g.players[1].roles, 1);
  g = move(move(g, pass), power());
  assert.equal(project(g, "c").preview, g.events[1]);
  assert.equal(project(g, "b").preview, null);
  assert.ok(!JSON.stringify(project(g, "a")).includes(g.events[1]));
  g = resolve(council(g));
  assert.equal(g.players[0].scandals, 2);
  assert.equal(g.players[0].evidence, 0);
  assert.equal(project(g, "a").players[0].score.penalties, 4);
  assert.throws(() => move(business(["journalist"]), power()));
  const final = business(["barOwner"]);
  final.round = 6;
  final.players[2].role = "barOwner";
  const used = move(final, power());
  assert.equal(used.players[2].coins, final.players[2].coins + 1);
  assert.equal(project(used, "c").preview, null);
});
test("council hides immutable pledges until simultaneous reveal. Banker earns even on failure", () => {
  let g = business(["banker", "mayor", "judge"]);
  assert.throws(() => move(g, power("a")));
  g = council(move(g, power("b")));
  assert.equal(g.players[1].coins, 10);
  g.players[0].coins = 0;
  assert.throws(() => transition(g, "a", pledge(1)));
  const next = transition(g, "b", pledge(1));
  assert.deepEqual(
    project(next, "a"),
    project(transition(g, "b", pledge(0)), "a"),
  );
  assert.throws(() => transition(next, "b", pledge(0)));
  g = transition(transition(next, "c", pledge(0)), "a", pledge(0));
  assert.equal(g.players[0].coins, 3);
  assert.equal(g.players[1].coins, 9);
  assert.equal(g.players[1].council, 0);
});
test("strict majority for every count; councilor counts once without earning credit", () => {
  for (let n = 3; n <= 8; n++) {
    const base = business(["councilor"], n);
    const voters = ids.slice(1, 1 + Math.floor(n / 2));
    for (const bank of [true, false]) {
      const g = resolve(council(bank ? move(base, power()) : base), voters);
      assert.equal(g.players[0].council, 0);
      assert.equal(g.players[1].council, bank ? 2 : 0);
      assert.equal(g.players[0].coins, bank ? 9 : 8);
    }
  }
});
test("each design earns printed income and prestige, all fifteen headlines pay exactly one per eligible player", () => {
  const base = council(business(["mayor"]));
  for (const d of catalog.designs) {
    const g = structuredClone(base);
    g.players[0].buildings = [`${d.id}:1`];
    assert.equal(project(g, "a").players[0].score.buildings, d.prestige);
    assert.equal(night(resolve(g)).income, d.income);
  }
  for (const event of catalog.events) {
    const g = structuredClone(base);
    g.events[0] = event.id;
    const p = g.players[0];
    const effect = event.effect;
    if (effect.category) {
      const cards = catalog.designs
        .filter((d) => d.category === effect.category)
        .map((d) => `${d.id}:1`);
      p.buildings = cards;
      if (effect.kind === "builder") p.built = cards[0];
    }
    if (effect.kind === "diversity")
      p.buildings = ["bakery:1", "bridge:1", "mural:1"];
    if (effect.kind === "noBuild") g.players[1].built = "bridge:1";
    const after = resolve(g, ["a"]);
    assert.equal(night(after).eventBonus, 1, event.id);
    assert.equal(night(after, "b").eventBonus, 0, event.id);
  }
});
test("the specification's eleven points and joint winners ignore cash", () => {
  const g = council(business(["mayor"]));
  g.round = 6;
  for (const p of g.players.slice(0, 2)) {
    p.buildings = ["bakery:1", "bridge:1", "mural:1"];
    p.scandals = 1;
    p.council = 2;
  }
  g.players[1].coins = 100;
  const end = project(resolve(g), "a");
  assert.deepEqual(end.players[0].score, {
    buildings: 8,
    council: 2,
    roles: 0,
    diversity: 3,
    penalties: 2,
    total: 11,
  });
  assert.deepEqual(end.winners, ["a", "b"]);
});
