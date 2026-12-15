// Champion attributes: Data Dragon (resource, icon), Riot Universe (race, region, release),
// Meraki Analytics (lane, attack type). Pronouns in the lore give gender.
import { readFileSync, writeFileSync } from "node:fs";
const dd = JSON.parse(readFileSync("tools/cache/dd.json", "utf8"));
const meraki = JSON.parse(readFileSync("tools/cache/meraki.json", "utf8"));
const out = {};
for (const c of Object.values(dd.data)) {
  const slug = c.id.toLowerCase();
  const r = await fetch(`https://universe-meeps.leagueoflegends.com/v1/en_us/champions/${slug}/index.json`);
  const u = r.ok ? (await r.json()).champion : null;
  const m = meraki[c.id] || meraki[Object.keys(meraki).find((k) => k.toLowerCase() === slug)];
  const text = ` ${c.lore} ${u?.biography?.full || ""} `.toLowerCase();
  const n = (re) => (text.match(re) || []).length;
  out[c.name] = {
    id: c.id, he: n(/\b(he|his|him)\b/g), she: n(/\b(she|her|hers)\b/g), they: n(/\b(they|their|them|it|its)\b/g),
    races: (u?.races || []).map((x) => x.name), region: u?.["associated-faction-slug"] || "", year: +(u?.["release-date"] || m?.releaseDate || "0").slice(0, 4),
    res: c.partype, range: c.stats.attackrange, pos: m?.positions || [], tags: c.tags,
  };
}
writeFileSync("tools/cache/champions.json", JSON.stringify(out, null, 1));
for (const [k, v] of Object.entries(out)) {
  const g = v.he > v.she ? "M" : "F";
  console.log(`${k}|${g} ${v.he}/${v.she}/${v.they}|${v.races}|${v.region}|${v.year}|${v.res}|${v.range}|${v.pos.map((p) => p[0] + p[1]).join()}`);
}
