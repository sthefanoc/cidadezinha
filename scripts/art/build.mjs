import { mkdirSync, writeFileSync } from "node:fs";
import { catalogFor } from "../../packages/content/src/catalog.ts";
import { at, clay, icons, ink, star, svg, teal } from "./draw.mjs";
import { portrait } from "./portraits.mjs";
import { back, headline, town } from "./prints.mjs";
import { scene } from "./streets.mjs";

const catalog = catalogFor("v1");
const manifest = [];
function publish(id, w, h, content) {
  if (!content) throw new Error(id);
  const source = `/art/${id}.svg`;
  const file = `apps/web/public${source}`;
  mkdirSync(file.slice(0, file.lastIndexOf("/")), { recursive: true });
  writeFileSync(file, svg(w, h, content));
  manifest.push({
    id,
    source,
    creator: "Codex for Cidadezinha",
    license: "Project use only, no third-party assets",
  });
}
for (const { id } of catalog.categories)
  publish(`categories/${id}`, 100, 100, icons[id]);
for (const { id } of catalog.roles)
  publish(`roles/${id}`, 240, 240, portrait(id));
for (const design of catalog.designs)
  publish(`designs/${design.id}`, 320, 210, scene(design));
for (const { id } of catalog.events)
  publish(`events/${id}`, 320, 210, headline(id));
publish("town", 1280, 672, town);
publish("roleBack", 240, 336, back(ink, at(0, 0, star, 2.8)));
publish("eventBack", 240, 336, back(clay, at(-50, -50, icons.culture)));
publish("developmentBack", 240, 336, back(teal, at(-50, -50, icons.commerce)));
writeFileSync(
  "packages/content/art.json",
  `${JSON.stringify(manifest, null, 2)}\n`,
);
