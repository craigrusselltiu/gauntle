// Writes docs/lists/world.json, the map for Pin Drop: land, country names and cities, from Natural
// Earth (public domain).
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const SRC = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/";
async function get(file, name) {
  if (!existsSync(`tools/cache/${file}`)) writeFileSync(`tools/cache/${file}`, await (await fetch(SRC + name)).text());
  return JSON.parse(readFileSync(`tools/cache/${file}`, "utf8")).features;
}
const round = (n) => Math.round(n * 100) / 100;
const ring = (r) => r.map(([x, y]) => [round(y), round(x)]).filter((p, i, a) => !i || p[0] !== a[i - 1][0] || p[1] !== a[i - 1][1]);

const land = (await get("ne50.geojson", "ne_50m_admin_0_countries.geojson")).map(({ properties: p, geometry: g }) => ({
  n: p.NAME_EN.replace(/^People's Republic of China$/, "China"), at: [round(p.LABEL_Y), round(p.LABEL_X)], z: Math.max(2, Math.ceil(p.MIN_LABEL)),
  g: (g.type === "Polygon" ? [g.coordinates] : g.coordinates).map((poly) => poly.map(ring).filter((r) => r.length > 3)).filter((poly) => poly.length),
}));
const cities = (await get("cities.geojson", "ne_50m_populated_places_simple.geojson")).map(({ properties: p }) => [p.name, round(p.latitude), round(p.longitude), Math.max(4, Math.ceil(p.min_zoom) + 1)]);
const out = JSON.stringify({ land, cities });
writeFileSync("docs/lists/world.json", out);
console.log(land.length, "countries,", cities.length, "cities,", Math.round(out.length / 1024), "KB");
