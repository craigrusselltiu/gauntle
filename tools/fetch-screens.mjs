// Finds six screenshots for each game (Steam store) and six episode stills for each show (TVmaze).
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { norm } from "../docs/js/text.js";

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const lines = (f) => readFileSync(f, "utf8").split(/\r?\n/).filter(Boolean);
const load = (f) => (existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : {});
const json = async (url) => {
  for (let i = 0; i < 6; i++) {
    const r = await fetch(url);
    if (r.ok) return r.json();
    await wait(15000);
  }
  throw new Error(url);
};

const games = load("tools/cache/games.json");
for (const line of lines("tools/src/games.txt")) {
  const [name, appid] = line.split(" | ");
  if (games[name] && (!appid || games[name].id === +appid)) continue;
  const found = appid ? [{ id: +appid, name }] : (await json(`https://store.steampowered.com/api/storesearch/?cc=us&l=en&term=${encodeURIComponent(name)}`)).items;
  const hit = found.find((i) => norm(i.name) === norm(name)) || found.find((i) => norm(i.name).startsWith(norm(name))) || found[0];
  if (!hit) { console.log("MISS game", name); continue; }
  const data = (await json(`https://store.steampowered.com/api/appdetails?appids=${hit.id}&cc=us&l=en`))[hit.id].data;
  games[name] = { id: hit.id, steam: hit.name, year: data?.release_date.date, genre: data?.genres?.[0]?.description, by: data?.developers?.[0], shots: (data?.screenshots || []).map((s) => s.path_full.split("?")[0]) };
  if (norm(hit.name) !== norm(name)) console.log("CHECK game", name, "->", hit.name);
  if (games[name].shots.length < 6) console.log("FEW game", name, games[name].shots.length);
  writeFileSync("tools/cache/games.json", JSON.stringify(games, null, 1));
  await wait(1600);
}

const shows = load("tools/cache/shows.json");
for (const line of lines("tools/src/shows.txt")) {
  const [name, hint] = line.split(" | ");
  if (shows[name]) continue;
  const found = (await json(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(name)}`)).map((x) => x.show).filter((s) => norm(s.name) === norm(name));
  const hit = found.find((s) => hint && (s.premiered?.startsWith(hint) || s.network?.country?.code === hint)) || found[0];
  if (!hit) { console.log("MISS show", name); continue; }
  const eps = (await json(`https://api.tvmaze.com/shows/${hit.id}/episodes`)).filter((e) => e.image);
  shows[name] = { id: hit.id, year: hit.premiered?.slice(0, 4), genre: hit.genres[0], network: (hit.network || hit.webChannel)?.name, url: hit.url, eps: eps.map((e) => [e.season, e.number, e.image.original]) };
  console.log("show", name, hit.premiered, shows[name].network, eps.length);
  writeFileSync("tools/cache/shows.json", JSON.stringify(shows, null, 1));
  await wait(700);
}
console.log("done", Object.keys(games).length, Object.keys(shows).length);
