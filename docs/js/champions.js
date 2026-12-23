// The champion who holds the field each day of the week. They are played by the computer, and their results come from
// the day number, so everyone meets the same champion with the same results.
import { list, tryScore } from "./ui.js";
import { dateOf } from "./schedule.js";
import { marks } from "./rounds/tiles.js";

// skill runs from 0 to 1. best and worst are round numbers, counted from 0.
const WEEK = [
  { name: "Queen Ysolde", arms: [7, 1, 6, 24, 5], skill: 0.86, line: "Holds the field on Sundays. Few take it from her." },
  { name: "Pip the Page", arms: [0, 2, 7, 12, 0], skill: 0.24, line: "First tournament. Borrowed helmet." },
  { name: "Brother Odo", arms: [4, 5, 7, 20, 1], skill: 0.36, best: 3, worst: 2, line: "Knows every tune. Has never owned a console." },
  { name: "Miller Joan", arms: [5, 1, 7, 21, 3], skill: 0.46, best: 0, worst: 4, line: "Good with words. Gets lost easily." },
  { name: "Dame Maud", arms: [3, 0, 6, 22, 4], skill: 0.55, line: "Steady. No weak round." },
  { name: "Sir Bertram", arms: [2, 3, 6, 25, 3], skill: 0.62, best: 2, worst: 0, line: "Plays more games than he admits. Cannot spell." },
  { name: "The Black Knight", arms: [8, 4, 7, 23, 2], skill: 0.74, line: "Never speaks. Rarely misses." },
];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const weekday = (day) => new Date(dateOf(day)).getUTCDay();
export const championOf = (day) => ({ ...WEEK[weekday(day)], title: `${WEEKDAYS[weekday(day)]}'s champion`, weekday: weekday(day) });
export const LADDER = [1, 2, 3, 4, 5, 6, 0].map((n) => ({ ...WEEK[n], weekday: n, on: WEEKDAYS[n] }));

function dice(seed) {
  let a = seed >>> 0;
  return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const NAMES = { champ: ["champs", (x) => x.name], poke: ["pokemon", (x) => x[0]], craft: ["recipes", (x) => x[0]], game: ["games"], show: ["shows"], song: ["songs"], cast: ["films"], shape: ["countries", (x) => x[0]] };
const TRIES = { champ: 8, craft: 8, song: 7 };

// One round as [score, ms, log], the same shape as a player's.
export async function bout(day, i, p) {
  const who = championOf(day), roll = dice(day * 7919 + i * 104729 + 17), from = (l) => l[Math.floor(roll() * l.length)];
  const skill = Math.max(0.08, Math.min(0.92, who.skill + (who.best === i ? 0.22 : who.worst === i ? -0.22 : 0)));
  const log = [], beat = () => (26 - skill * 16) * 1000 * (0.6 + roll() * 0.9);
  let ms = 5000 + roll() * 9000;
  const say = (text, mark) => { ms += beat(); log.push([Math.round(ms), text, mark]); };
  const end = (score) => [score, Math.round(ms), log];

  if (p.m === "krillion" || p.m === "noillirk") {
    const points = Math.round((620 + skill * 1500 + (roll() - 0.5) * 420) / 5) * 5;
    return [points / 25, 0, [[0, `${points.toLocaleString("en")} points`, "g"]]];
  }
  if (p.m === "pin") {
    const km = Math.round(9000 * (1 - skill) * roll() ** 1.6 + 40 * roll());
    ms += 40000 * roll();
    say(`${km.toLocaleString("en")} km away`, km < 500 ? "g" : km < 2500 ? "n" : "m");
    return end(Math.round(1e4 * Math.exp(-km / 2000)) / 100);
  }
  if (p.m === "order") {
    const right = Math.max(8, Math.min(21, Math.round(10.5 + 10.5 * (skill + (roll() - 0.5) * 0.4))));
    ms += 30000;
    say(`${right} of 21 pairs in order`, right > 17 ? "g" : right > 13 ? "n" : "m");
    return end(Math.round(Math.max(0, right / 21 - 0.5) * 200));
  }
  if (p.m === "grid") {
    let wrong = 0, found = 0;
    while (wrong < 4 && found < 4) {
      if (roll() < (1 - skill) * 0.62) { wrong++; say("Not a group", "m"); } else say(p.g[found++].t, "g");
      if (found === 3) say(p.g[found++].t, "g");
    }
    return end(found === 4 ? 100 - wrong * 10 : found * 15);
  }
  if (p.m === "wordle") {
    // Plays it for real: guesses only words that fit what is known, or at least the skilled ones do.
    let open = (await list("common")).match(/.{5}/g), won = 0;
    const all = open;
    for (let t = 1; t <= 6 && !won; t++) {
      const guess = t === 1 ? from(["crane", "slate", "audio", "raise", "stare", "adieu", "house", "learn"]) : roll() < 0.3 + skill * 0.7 && open.length ? from(open) : from(all.filter((w) => !log.some((l) => l[1] === w.toUpperCase()))), m = marks(guess, p.a);
      open = open.filter((w) => w !== guess && marks(guess, w).join() === m.join());
      if (!open.includes(p.a) && guess !== p.a) open.push(p.a);
      say(guess.toUpperCase(), m.map((x) => x[0]).join(""));
      if (guess === p.a) won = t;
    }
    return end(won ? tryScore(won, 6) : 0);
  }
  const tries = p.shots ? p.shots.length + 1 : p.cast ? p.cast.length + 1 : TRIES[p.m] || 6;
  const [file, pick = (x) => x] = NAMES[p.m] || [];
  const data = file && await list(file), pool = file && (data.recipes || data).map(pick).filter((n) => n !== p.a);
  let won = 0;
  for (let t = 1; t <= tries && !won; t++) {
    if (roll() < skill * (0.16 + 0.72 * t / tries)) won = t;
    if (p.m === "sum") say("", won ? "gggggggg" : Array.from({ length: 8 }, () => "mmng"[Math.min(3, Math.floor(roll() * (2 + t * 0.4)))]).join(""));
    else if (won) say(p.a, "g");
    else if (["game", "show", "song", "cast", "poke"].includes(p.m) && roll() < 0.35) say("Skipped", "s");
    else say(pool.splice(Math.floor(roll() * pool.length), 1)[0], "m");
  }
  return end(won ? tryScore(won, tries) : 0);
}
