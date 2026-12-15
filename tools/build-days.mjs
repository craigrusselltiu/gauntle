// Bakes every day's five puzzles into docs/days and the guess lists into docs/lists.
//   node tools/build-days.mjs         only days that have not started yet
//   node tools/build-days.mjs --all   every day (changes puzzles people may have played)
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { norm } from "../docs/js/text.js";
import { pack } from "../docs/js/pack.js";
import { BAKED, dayNumber } from "../docs/js/schedule.js";

const text = (f) => readFileSync(f, "utf8");
const lines = (f) => text(`tools/src/${f}.txt`).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
const cache = (f) => JSON.parse(text(`tools/cache/${f}.json`));
const pairs = (f) => Object.fromEntries(lines(f).map((l) => { const i = l.lastIndexOf(": "); return [l.slice(0, i), l.slice(i + 2)]; }));

// A small seeded generator, so a rebuild from the same sources gives the same calendar.
function rng(seed) {
  let a = [...seed].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0;
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function shuffle(list, rand) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
// Deals from a shuffled list, reshuffling when it runs out, so repeats are as far apart as possible.
function dealer(list, seed) {
  const rand = rng(seed);
  let hand = [];
  return (ok = () => true) => {
    let i = hand.findIndex(ok);
    if (i < 0) { hand = [...hand, ...shuffle(list, rand)]; i = hand.findIndex(ok); }
    return hand.splice(i, 1)[0];
  };
}

/* ---------- pools ---------- */

const words = lines("words").join(" ").split(/\s+/);
const allowed = [...new Set([...text("tools/cache/enable.txt").split(/\s+/).filter((w) => w.length === 5), ...words])].sort();

// Countries: Natural Earth gives shape and label point; countries.txt ranks them by how readily people name them.
const fame = lines("countries").join(";").split(";");
const ALIASES = { "United States of America": ["United States", "USA", "US", "America"], "United Kingdom": ["UK", "Great Britain", "Britain", "England"], "Saint Lucia": ["St Lucia"], "Saint Kitts and Nevis": ["St Kitts and Nevis", "St Kitts", "Saint Kitts"], "Saint Vincent and the Grenadines": ["St Vincent and the Grenadines", "St Vincent", "Saint Vincent"], "Czechia": ["Czech Republic"], "Myanmar": ["Burma"], "Ivory Coast": ["Cote d'Ivoire"], "Democratic Republic of the Congo": ["Democratic Republic of Congo", "DR Congo", "DRC", "Congo Kinshasa"], "Republic of the Congo": ["Congo", "Congo Brazzaville"], "eSwatini": ["Eswatini", "Swaziland"], "East Timor": ["Timor-Leste", "Timor Leste"], "Cabo Verde": ["Cape Verde"], "North Macedonia": ["Macedonia"], "United Arab Emirates": ["UAE", "Emirates"], "Vatican": ["Vatican", "Holy See"], "The Bahamas": ["Bahamas"], "Gambia": ["The Gambia"], "Turkey": ["Turkiye"], "Netherlands": ["Holland"], "United Republic of Tanzania": ["Tanzania"], "Republic of Serbia": ["Serbia"], "Federated States of Micronesia": ["Micronesia"], "São Tomé and Principe": ["Sao Tome and Principe", "Sao Tome"], "Bosnia and Herzegovina": ["Bosnia"], "Trinidad and Tobago": ["Trinidad"], "Antigua and Barbuda": ["Antigua"], "Papua New Guinea": ["PNG"], "Saudi Arabia": ["KSA"], "New Zealand": ["NZ", "Aotearoa"] };
const RENAME = { "United States of America": "United States", "United Republic of Tanzania": "Tanzania", "Republic of Serbia": "Serbia", "eSwatini": "Eswatini", "Vatican": "Vatican City", "Federated States of Micronesia": "Micronesia", "São Tomé and Principe": "Sao Tome and Principe", "The Bahamas": "Bahamas", "Cabo Verde": "Cape Verde" };
const KEEP = new Set(["United States of America", "United Kingdom", "New Zealand", "Netherlands", "France", "Finland", "Denmark", "China", "Australia", "Kazakhstan", "Cuba", "Israel", "Kosovo", "Palestine"]);
const CONTINENT = { Mauritius: "Africa", Seychelles: "Africa", Maldives: "Asia" };

function outline(geometry) {
  let polys = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
  polys = polys.map((p) => p[0]);
  const spansDateLine = Math.max(...polys.flat().map((p) => p[0])) - Math.min(...polys.flat().map((p) => p[0])) > 300;
  if (spansDateLine) polys = polys.map((r) => r.map(([x, y]) => [x < 0 ? x + 360 : x, y]));
  const area = (r) => Math.abs(r.reduce((s, [x, y], i) => { const [u, v] = r[(i + 1) % r.length]; return s + x * v - u * y; }, 0)) / 2;
  polys.sort((a, b) => area(b) - area(a));
  const box = (r) => [Math.min(...r.map((p) => p[0])), Math.min(...r.map((p) => p[1])), Math.max(...r.map((p) => p[0])), Math.max(...r.map((p) => p[1]))];
  const main = box(polys[0]), reach = Math.max(main[2] - main[0], main[3] - main[1]) * 0.9 + 1;
  // Leaves out overseas territories and specks.
  polys = polys.filter((r) => { const b = box(r); return area(r) > area(polys[0]) * 0.002 && b[0] > main[0] - reach && b[2] < main[2] + reach && b[1] > main[1] - reach && b[3] < main[3] + reach; });
  const all = box(polys.flat()), squash = Math.cos((all[1] + all[3]) / 2 * Math.PI / 180);
  const w = (all[2] - all[0]) * squash, h = all[3] - all[1], k = 300 / Math.max(w, h);
  const at = ([x, y]) => [Math.round(((x - all[0]) * squash - w / 2) * k + 160), Math.round(((all[3] - y) - h / 2) * k + 160)];
  return polys.map((r) => {
    const pts = r.map(at).filter((p, i, a) => !i || p[0] !== a[i - 1][0] || p[1] !== a[i - 1][1]);
    return pts.length > 3 ? "M" + pts.map((p) => p.join(" ")).join("L") + "Z" : "";
  }).join("");
}
const countries = JSON.parse(text("tools/cache/ne50.geojson")).features
  .filter((f) => f.properties.TYPE === "Sovereign country" || KEEP.has(f.properties.ADMIN))
  .map(({ properties: p, geometry }) => ({
    name: RENAME[p.ADMIN] || p.ADMIN, alias: ALIASES[p.ADMIN] || [], lat: +p.LABEL_Y.toFixed(1), lng: +p.LABEL_X.toFixed(1),
    continent: CONTINENT[p.ADMIN] || p.CONTINENT, pop: p.POP_EST, geometry,
  })).sort((a, b) => fame.indexOf(a.name) - fame.indexOf(b.name));
for (const c of countries) if (!fame.includes(c.name)) throw new Error(`countries.txt has no ${c.name}`);
const shaped = countries.filter((c) => c.pop > 1.2e6 || ["Iceland", "Cyprus", "Fiji", "Luxembourg", "Montenegro", "Malta", "Bhutan", "Guyana", "Suriname"].includes(c.name));

// Prompts for the rare/common rounds: [question, base list, answers ordered from obvious to obscure].
const NO_LETTERS = new Set(["a us president", "a word that rhymes with day", "a way to say hello or goodbye in any language", "a tom cruise film", "a film with a one-word title", "something people are afraid of"]);
const PROPER = [["us president", "US president"], ["us state", "US state"], ["harry potter", "Harry Potter"], ["star wars", "Star Wars"], ["simpsons", "Simpsons"], ["disney", "Disney"], ["pixar", "Pixar"], ["marvel", "Marvel"], ["netflix", "Netflix"], ["tom cruise", "Tom Cruise"], ["greek", "Greek"], ["shakespeare", "Shakespeare"]];
const proper = (s) => PROPER.reduce((t, [a, b]) => t.replace(a, b), s);
const bases = ["lists1", "lists2", "lists3"].flatMap(lines).map((l) => {
  const [what, list] = l.split(" | ");
  return { what, answers: list.split(";").map((a) => a.split("=").map((x) => x.trim())) };
});
// A wide prompt also takes what the narrow ones take, at its obscure end.
const answersTo = (what) => bases.find((b) => b.what === what).answers;
answersTo("an animal").push(...["a bird", "a sea creature", "an insect or creepy-crawly"].flatMap(answersTo));
answersTo("a film with a one-word title").push(...["a horror film", "a romantic comedy", "a tom cruise film", "a marvel film", "a disney animated film (not pixar)"].flatMap(answersTo).filter((a) => !a[0].includes(" ")));
for (const b of bases) {
  const seen = new Set();
  b.answers = b.answers.filter((a) => { const fresh = !seen.has(norm(a[0])); for (const x of a) seen.add(norm(x)); return fresh; });
}
const named = (c) => [c.name, ...c.alias];
bases.push({ what: "a country", answers: countries.map(named) });
for (const [where, label] of [["Africa", "in Africa"], ["Europe", "in Europe"], ["Asia", "in Asia"], ["North America", "in North or Central America or the Caribbean"]]) {
  bases.push({ what: `a country ${label}`, answers: countries.filter((c) => c.continent === where).map(named), plainOnly: true });
}
const plain = [], lettered = [];
for (const b of bases) {
  plain.push({ q: `Name ${proper(b.what)}`, base: b.what, a: b.answers });
  if (b.plainOnly || NO_LETTERS.has(b.what)) continue;
  // An answer belongs to every letter one of its names starts with, under those names only. A letter
  // that only fits another name ranks lower: few people reach for "Clark Kent" before "Captain America".
  const groups = {};
  b.answers.forEach((a, i) => {
    const under = {};
    for (const name of a) (under[norm(name).replace(/^(the|a|an) /, "")[0].toUpperCase()] ||= []).push(name);
    for (const [letter, names] of Object.entries(under)) (groups[letter] ||= []).push({ names, at: i + (names[0] === a[0] ? 0 : b.answers.length * 0.3) });
  });
  for (const [letter, a] of Object.entries(groups)) if (a.length >= 7 && /[A-Z]/.test(letter)) lettered.push({ q: `Name ${proper(b.what)} starting with ${letter}`, base: b.what, a: a.sort((x, y) => x.at - y.at).map((x) => x.names) });
}
for (const ch of "ZXWVFKJY") {
  const a = countries.filter((c) => c.name.toUpperCase().includes(ch)).map((c) => named(c).filter((x) => x.toUpperCase().includes(ch)));
  if (a.length >= 5) lettered.push({ q: `Name a country with ${"XF".includes(ch) ? "an" : "a"} ${ch} in its name`, base: "a country", a });
}

// Champions.
const species = {};
for (const l of lines("species")) { const [s, who] = l.split(": "); for (const w of who.split(",")) species[w] = s; }
const GENDER = { "Cho'Gath": "Male", Nocturne: "Male", Kindred: "Other", Blitzcrank: "Other", Fiddlesticks: "Other", Yunara: "Female" };
const LANES = { TOP: "Top", JUNGLE: "Jungle", MIDDLE: "Mid", BOTTOM: "Bot", SUPPORT: "Support" };
// Where the lane data or the region differs from what players of the genre expect.
const POS = {"Corki": "Bot", "Talon": "Jungle Mid", "Taric": "Support", "Pantheon": "Top Support", "Malphite": "Top", "Heimerdinger": "Top", "Teemo": "Top", "Zac": "Jungle", "Smolder": "Bot", "Twisted Fate": "Mid Bot", "Swain": "Mid Support", "Karma": "Mid Support", "Brand": "Jungle Support", "Gragas": "Jungle Top", "Amumu": "Jungle", "Gwen": "Top", "Maokai": "Support", "Rengar": "Jungle", "Rumble": "Top", "Shaco": "Jungle", "Tristana": "Bot", "Twitch": "Bot", "Veigar": "Mid", "Vel'Koz": "Support", "Warwick": "Jungle", "Wukong": "Jungle", "Jayce": "Top Jungle", "Sylas": "Jungle Mid", "Zaahen": "Top Jungle", "Locke": "Mid"};
const REGION = {"Fizz": "Bilgewater", "Smolder": "Camavor,Noxus", "Aurelion Sol": "Runeterra,Targon", "Elise": "Shadow Isles,Noxus", "Gwen": "Shadow Isles,Camavor", "Riven": "Ionia,Noxus", "Samira": "Shurima,Noxus", "Seraphine": "Piltover,Zaun", "Soraka": "Targon,Ionia", "Udyr": "Freljord,Ionia", "Urgot": "Noxus,Zaun", "Veigar": "Runeterra,Bandle City", "Vex": "Shadow Isles,Bandle City", "Vi": "Piltover,Zaun", "Zilean": "Runeterra,Shurima", "Lucian": "Demacia,Shadow Isles", "Senna": "Runeterra,Shadow Isles", "Zaahen": "Shurima,Ionia"};
const YEAR = { Udyr: 2009, Sett: 2020, Sylas: 2019 };
const RESOURCE = { Aatrox: "None", Briar: "None", "": "None" };
const BOTH = new Set(["Gnar", "Jayce", "Elise", "Nidalee", "Kayle"]);
const region = (r) => ({ "": "Zaun", unaffiliated: "Runeterra", "mount-targon": "Targon" })[r] || r.split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");
const champs = Object.entries(cache("champions")).map(([name, c]) => ({
  name, id: c.id, gender: GENDER[name] || (c.he > c.she ? "Male" : "Female"),
  pos: POS[name]?.split(" ") || c.pos.map((p) => LANES[p]), species: species[name] || "Human",
  resource: RESOURCE[name] || RESOURCE[c.res] || c.res,
  range: BOTH.has(name) ? "Both" : c.range > 300 && name !== "Lillia" ? "Ranged" : "Melee",
  region: REGION[name]?.split(",") || [region(c.region)], year: YEAR[name] || c.year,
})).filter((c) => c.pos.length).sort((a, b) => a.name < b.name ? -1 : 1);

// Crafting: every shaped recipe that only needs the 36 ingredients on the palette.
const PALETTE = text("tools/build-items.py").match(/PALETTE = "([^"]+)"/)[1].split(" ");
const itemName = Object.fromEntries(cache("mcitems").map((i) => [i.id, i.name]));
const nice = (s) => s === "tnt" ? "TNT" : s.replace(/^white_(bed|carpet|banner)$/, "$1").replace(/^oak_(planks|slab|fence|door|stairs|sign|boat|trapdoor|fence_gate|pressure_plate)$/, "wooden_$1").replace("white_wool", "wool").replace("wooden_planks", "planks").replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
const recipes = [];
for (const [id, list] of Object.entries(cache("mcrec"))) {
  for (const r of list) {
    if (!r.inShape || !r.inShape.flat().every((i) => i == null || PALETTE.includes(itemName[i]))) continue;
    const grid = Array(9).fill(-1);
    r.inShape.forEach((row, y) => row.forEach((i, x) => { if (i != null) grid[y * 3 + x] = PALETTE.indexOf(itemName[i]); }));
    while ([0, 3, 6].every((i) => grid[i] < 0)) { grid.shift(); grid.push(-1); }
    recipes.push({ name: nice(itemName[id]), grid });
    break;
  }
}
const CRAFT_SOLO = /^(Chest|Furnace|Crafting table|Ladder|Bucket|Bowl|Glass bottle|Shears|Minecart|Cauldron|Iron door|Iron bars|Bread|Wooden boat|(Iron|Golden|Diamond|Leather) (helmet|chestplate|leggings|boots))$/;
const craftable = recipes.filter((r) => new Set(r.grid.filter((i) => i >= 0)).size > 1 || CRAFT_SOLO.test(r.name));

// Screenshots. The stores list some PC ports by their port date, and some shows by who streams them now.
const FIRST = { "Counter-Strike 2": 2023, "Horizon Zero Dawn": 2017, "Dragon Age: Inquisition": 2014, "Titanfall 2": 2016, "Ghost of Tsushima": 2020, "Valheim": 2021, "Red Dead Redemption 2": 2018, "Destiny 2": 2017, "Final Fantasy VII Remake": 2020, "Alan Wake": 2010, "Control": 2019, "Metro Exodus": 2019, "Mirror's Edge": 2008, "Apex Legends": 2019, "Batman: Arkham City": 2011, "Limbo": 2010, "The Last of Us Part I": 2022, "Age of Empires II": 1999 };
const NETWORK = { Community: "NBC", "Twin Peaks": "ABC", "Arrested Development": "Fox", "Brooklyn Nine-Nine": "Fox", Scrubs: "NBC" };
const skip = pairs("games-skip"), gameData = cache("games");
const games = lines("games").map((l) => l.split(" | ")[0]).filter((n) => skip[n] !== "all").map((n) => {
  const bad = (skip[n] || "").split(",").map(Number).filter((x) => skip[n]);
  const g = gameData[n], shots = g.shots.filter((_, i) => !bad.includes(i)).slice(0, 5).reverse();
  return { a: n, shots, hint: `${g.genre || "Game"}, by ${g.by.replace(/\.$/, "")}. Released ${FIRST[n] || (g.year || "").match(/\d{4}/)?.[0]}.` };
}).filter((g) => g.shots.length === 5 || console.log("too few shots", g.a));
const allGames = [...new Set([...lines("games").map((l) => l.split(" | ")[0]), ...lines("games-decoys")])].sort();

const picks = pairs("shows-picks"), showData = cache("shows");
const showName = (n) => n === "La casa de papel" ? "Money Heist" : n;
const shows = Object.entries(picks).map(([n, p]) => ({
  a: showName(n), shots: p.split(",").map((i) => showData[n].eps[i][2].replace("http:", "https:")),
  hint: `${showData[n].genre || "Series"} on ${NETWORK[n] || showData[n].network}, from ${showData[n].year}.`, url: showData[n].url,
}));
const allShows = [...new Set([...shows.map((s) => s.a), ...lines("shows-decoys")])].sort();

const films = lines("films").map((l) => { const [a, year, by, cast] = l.split(" | "); return { a, cast: cast.split(";"), hint: `Directed by ${by}, ${year}.` }; });
const allFilms = [...new Set([...films.map((f) => f.a), ...lines("films-decoys")])].sort();

// Songs.
const songData = JSON.parse(text("tools/cache/songs.json").replaceAll("JA\u0178-Z", "JAY-Z"));
const songs = lines("songs").filter((l) => songData[l]).map((l) => { const [t, by] = l.split(" | "), s = songData[l]; return { a: `${t} - ${s.artist}`, by: s.artist, key: by, id: s.id, url: s.url, start: s.start, art: s.art, link: s.link.split("&uo")[0] }; });
const allSongs = lines("songs").map((l) => songData[l] ? `${l.split(" | ")[0]} - ${songData[l].artist}` : l.replace(" | ", " - ")).sort();

// Panoramas.
const geoData = cache("geo");
const places = Object.entries(pairs("geo-picks")).map(([name, ref]) => {
  const [, city, i] = ref.match(/^(.*) (\d+)$/), g = geoData[city][i];
  return { name, lat: g.lat, lng: g.lng, url: g.thumb.replace(/\/\d+px-/, "/3840px-"), by: g.by, lic: g.lic, page: g.page };
});

const grids = lines("grids").map((l) => l.split(" | ").map((g) => { const i = g.lastIndexOf(": "); return { t: g.slice(0, i), w: g.slice(i + 2).split(", ") }; }));
const events = lines("events").map((l) => [+l.slice(0, 4), l.slice(5)]);

// Equations of exactly eight characters.
const sums = (() => {
  const rand = rng("sums"), out = new Set(), int = (a, b) => a + Math.floor(rand() * (b - a + 1)), op = () => "+-*/"[int(0, 3)];
  while (out.size < 80) {
    const left = rand() < 0.5 ? `${int(2, 99)}${op()}${int(2, 99)}${op()}${int(2, 9)}` : `${int(10, 999)}${op()}${int(2, 99)}`;
    const v = eval(left), e = `${left}=${v}`;
    if (Number.isInteger(v) && v > 0 && e.length === 8) out.add(e);
  }
  return [...out];
})();

/* ---------- calendar ---------- */

const deal = {
  word: dealer(words, "word"), plain: dealer(plain, "plain"), lettered: dealer(lettered, "lettered"),
  champ: dealer(champs, "champ"), poke: dealer(cache("pokemon").filter((p) => p.gen <= 4 || (p.gen <= 6 && p.legend)), "poke"),
  craft: dealer(craftable, "craft"), game: dealer(games, "game"), song: dealer(songs, "song"),
  show: dealer(shows, "show"), cast: dealer(films, "film"), pin: dealer(places, "place"), shape: dealer(shaped, "shape"),
  grid: dealer(grids, "grid"), sum: dealer(sums, "sum"), event: dealer(events, "event"),
  third: dealer(["champ", "poke", "craft", "game"], "third"), fifth: dealer(["show", "cast", "pin", "shape", "grid", "sum", "order"], "fifth"),
};
const coin = rng("rare or common"), mixer = rng("mixer");

const make = {
  champ: () => ({ a: deal.champ().name }),
  poke: () => { const p = deal.poke(); return { a: p.name, id: p.id, gen: p.gen, types: p.types }; },
  craft: () => { const r = deal.craft(); return { a: r.name, g: r.grid }; },
  game: () => deal.game(), show: () => deal.show(), cast: () => deal.cast(), pin: () => deal.pin(),
  shape: () => { const c = deal.shape(); return { a: c.name, d: outline(c.geometry), hint: c.continent }; },
  grid: () => { const g = deal.grid(); return { g, w: shuffle(g.flatMap((x) => x.w), mixer) }; },
  sum: () => ({ a: deal.sum() }),
  order: () => {
    const got = [];
    while (got.length < 7) got.push(deal.event((e) => got.every((x) => Math.abs(x[0] - e[0]) >= 12)));
    return { e: got };
  },
};

let lastThird, lastFifth, lastArtist;
const lastAsked = {};
const days = [];
for (let n = 1; n <= BAKED; n++) {
  const common = coin() < 0.5, used = new Set();
  const prompt = (from) => { const p = from((x) => !used.has(x.base) && !(n - lastAsked[x.q] < 14)); used.add(p.base); lastAsked[p.q] = n; return { q: p.q, a: p.a }; };
  const open = common ? 3 : 2;
  const prompts = shuffle([...Array(7)].map((_, i) => prompt(i < open ? deal.plain : deal.lettered)), mixer);
  lastThird = deal.third((m) => m !== lastThird);
  lastFifth = deal.fifth((m) => m !== lastFifth);
  const song = deal.song((s) => s.key !== lastArtist);
  lastArtist = song.key;
  const { key, ...track } = song;
  days.push([{ m: "word", a: deal.word() }, { m: common ? "common" : "rare", p: prompts }, { m: lastThird, ...make[lastThird]() }, { m: "song", ...track }, { m: lastFifth, ...make[lastFifth]() }]);
}

mkdirSync("docs/days", { recursive: true });
const from = process.argv.includes("--all") ? 1 : dayNumber() + 1;
let wrote = 0;
days.forEach((d, i) => { const f = `docs/days/${i + 1}.txt`; if (i + 1 >= from || !existsSync(f)) { writeFileSync(f, pack(d)); wrote++; } });

const save = (name, v) => writeFileSync(`docs/lists/${name}.json`, JSON.stringify(v));
save("words", allowed.join(""));
save("champs", champs);
save("pokemon", cache("pokemon").map((p) => [p.name, p.gen, p.types.join("/")]));
save("recipes", { palette: PALETTE.map(nice), recipes: recipes.map((r) => [r.name, r.grid]) });
save("games", allGames); save("shows", allShows); save("films", allFilms); save("songs", allSongs);
save("countries", countries.map((c) => [c.name, c.lat, c.lng, c.alias]).sort((a, b) => a[0] < b[0] ? -1 : 1));

const count = (i) => days.reduce((o, d) => (o[d[i].m] = (o[d[i].m] || 0) + 1, o), {});
console.log({ words: words.length, plain: plain.length, lettered: lettered.length, champs: champs.length, craftable: craftable.length, recipes: recipes.length, games: games.length, shows: shows.length, films: films.length, songs: songs.length, places: places.length, shaped: shaped.length, grids: grids.length, events: events.length, countries: countries.length });
console.log(count(1), count(2), count(4), `wrote ${wrote} days`);
if (process.argv.includes("--peek")) for (const d of days.slice(0, 12)) console.log(d.map((r) => `${r.m}:${r.a || r.name || r.p?.map((p) => `${p.q}(${p.a.length})`).join("; ") || JSON.stringify(r.e || r.g.map((g) => g.t))}`).join(" | "));
