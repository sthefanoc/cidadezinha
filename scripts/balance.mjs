import assert from "node:assert/strict";
import { catalogFor } from "@cidadezinha/content/catalog";
import { createGame, project, transition } from "@cidadezinha/engine";

const ids = catalogFor("v1").roles.map((r) => r.id);
const roles = Object.fromEntries(
  ids.map((id) => [id, { first: 0, assigned: 0, used: 0 }]),
);
const games = 100;
const percent = (x, y) => ((100 * x) / y).toFixed(1);
const row = (...cells) => console.log(`| ${cells.join(" | ")} |`);
row(
  "Seats",
  "Mean score",
  "Win share by starting seat (%)",
  "Top pick first / last in round (%)",
  "Contributed (%)",
  "Funded (%)",
);
row(...Array(6).fill("---"));
for (let n = 3; n <= 8; n++) {
  const roster = Array.from("abcdefgh").slice(0, n);
  const wins = Array(n).fill(0);
  const preferred = Array(n).fill(0);
  let score = 0,
    pledged = 0,
    funded = 0;
  for (let seed = 1; seed <= games; seed++) {
    let state = n * 10000 + seed;
    const draw = (max) => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return Math.floor((state * max) / 4294967296);
    };
    const pick = (items) => items[draw(items.length)];
    let g = createGame(roster, "standard", draw);
    const play = (id, action) => {
      g = transition(g, id, action);
    };
    for (let round = 1; round <= 6; round++) {
      assert.equal(g.round, round);
      const top = {};
      for (const id of roster) {
        const choices = ids.slice();
        const ranking = Array.from(
          { length: 3 },
          () => choices.splice(draw(choices.length), 1)[0],
        );
        top[id] = ranking[0];
        roles[top[id]].first++;
        play(id, { type: "rank", roles: ranking });
      }
      for (let turn = 0; turn < n; turn++) {
        const id = project(g, roster[0]).activeId;
        assert.ok(id);
        const { role, legal } = project(g, id);
        if (role === top[id]) preferred[turn]++;
        roles[role].assigned++;
        if (legal.powerTargets.length) {
          play(id, { type: "power", target: pick(legal.powerTargets) });
          roles[role].used++;
        }
        const card = pick(project(g, id).legal.builds);
        play(
          id,
          card ? { type: "build", cardId: card.cardId } : { type: "pass" },
        );
      }
      assert.equal(g.phase.kind, "council");
      for (const id of roster) {
        const coins = pick(project(g, id).legal.pledges);
        pledged += coins;
        play(id, { type: "pledge", coins });
      }
    }
    assert.equal(g.phase.kind, "finished");
    const results = project(g, roster[0]);
    const councils = results.history.filter((e) => e.kind === "council");
    assert.equal(councils.length, 6);
    funded += councils.filter((e) => e.passed).length;
    const best = Math.max(...results.players.map((p) => p.score.total));
    g.players.forEach(({ guestId }, index) => {
      const total = results.players.find((p) => p.guestId === guestId).score
        .total;
      score += total;
      assert.equal(results.winners.includes(guestId), total === best);
      if (total === best) wins[index] += 1 / results.winners.length;
    });
  }
  assert.ok(Math.abs(wins.reduce((a, b) => a + b) - games) < 1e-6);
  row(
    n,
    (score / games / n).toFixed(2),
    wins.map((x) => percent(x, games)).join(" / "),
    [preferred[0], preferred.at(-1)]
      .map((x) => percent(x, games * 6))
      .join(" / "),
    percent(pledged, games * n * 6),
    percent(funded, games * 6),
  );
}
console.log();
row("Role ID", "Ranked first", "Assigned", "Unused powers", "Used (%)");
row(...Array(5).fill("---"));
for (const [role, { first, assigned, used }] of Object.entries(roles)) {
  row(role, first, assigned, assigned - used, percent(used, assigned));
}
