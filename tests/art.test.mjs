import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import manifest from "../packages/content/art.json" with { type: "json" };
import { catalogFor } from "../packages/content/src/catalog.ts";

test("every v1 subject has a unique, self-contained, text-free illustration and provenance", () => {
  const catalog = catalogFor("v1");
  const ids = ["town", "roleBack", "eventBack", "developmentBack"];
  for (const group of ["categories", "roles", "designs", "events"]) {
    for (const subject of catalog[group]) ids.push(`${group}/${subject.id}`);
  }
  assert.deepEqual(manifest.map((asset) => asset.id).sort(), ids.sort());
  const seen = new Set();
  for (const { id, source, creator, license } of manifest) {
    assert.equal(source, `/art/${id}.svg`);
    assert.ok(creator && license, id);
    const body = readFileSync(
      new URL(`../apps/web/public${source}`, import.meta.url),
      "utf8",
    );
    assert.match(body, /^<svg .*viewBox="0 0 \d+ \d+"/);
    assert.match(body, /^<svg aria-hidden="true"/);
    assert.ok(body.trim().endsWith("</svg>"), id);
    assert.doesNotMatch(
      body,
      /<(text|script|image|foreignObject|style)|\bhref=|\bon\w+=|url\((?!#)|NaN|undefined/i,
    );
    assert.ok(!seen.has(body), id);
    seen.add(body);
  }
});
