// Pokemon names, generations and types from PokeAPI's CSV dump.
import { writeFileSync } from "node:fs";
const csv = async (f) => (await (await fetch(`https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/${f}.csv`)).text()).trim().split("\n").slice(1).map((l) => l.split(","));
const [names, species, types, typeNames] = await Promise.all([csv("pokemon_species_names"), csv("pokemon_species"), csv("pokemon_types"), csv("types")]);
const tn = Object.fromEntries(typeNames.map((t) => [t[0], t[1]]));
const out = species.map((s) => ({
  id: +s[0], gen: +s[2], legend: s[16] === "1" || s[17] === "1",
  name: names.find((n) => n[0] === s[0] && n[1] === "9")[2],
  types: types.filter((t) => t[0] === s[0]).map((t) => tn[t[1]]),
}));
writeFileSync("tools/cache/pokemon.json", JSON.stringify(out));
console.log(out.length, JSON.stringify(out[5]), JSON.stringify(out[149]), JSON.stringify(out.at(-1)));
