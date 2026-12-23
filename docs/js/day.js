// Today's card: the puzzles, your progress, your opponents, and which clashes you have watched.
import { load, save } from "./store.js";
import { unpack } from "./pack.js";
import { dayFile, dayNumber, startOf } from "./schedule.js";
import { judge, roundWinner } from "./score.js";
import { done, over, results } from "./history.js";
import { fromName, random } from "./arms.js";
import { bout, championOf } from "./champions.js";
import * as duel from "./duel.js";
import { krillion, noillirk } from "./rounds/crowdict.js";
import { sum, word } from "./rounds/tiles.js";
import { cast, champ, game, poke, shape, show } from "./rounds/guess.js";
import { craft } from "./rounds/craft.js";
import { song } from "./rounds/song.js";
import { pin } from "./rounds/pin.js";
import { grid, order } from "./rounds/sort.js";

const ROUNDS = { wordle: word, krillion, noillirk, champ, poke, craft, game, song, show, cast, pin, shape, grid, sum, order };
const HIDDEN = ["", "", "Video games", "Song", "Tiebreaker"]; // what rounds are called until you reach them
const HOME = "https://craigrusselltiu.github.io/gauntle/";
const local = ["localhost", "127.0.0.1"].includes(location.hostname);
const ours = local || location.hostname.endsWith(".github.io");
export const base = ours ? location.origin + location.pathname : HOME;
export const link = (room) => `${base}#vs=${room.code}`;
export const many = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;

// Someone caught half way through a card at midnight has two hours to finish it.
const started = (n) => { const d = load(`day:${n}`); return d?.rounds.length && !done(d); };
export function pickDay() {
  const asked = local && +new URLSearchParams(location.search).get("day");
  if (asked) return asked;
  const n = dayNumber();
  return Date.now() - startOf(n) < 72e5 && started(n - 1) ? n - 1 : n;
}
export const day = pickDay();

export const me = { name: load("name", ""), arms: load("arms") };
if (!me.arms) save("arms", me.arms = random());
export const setMe = (k, v) => { me[k] = v; save(k, v); };

/* ---------- your card ---------- */

export let puzzles;
export const card = { record: load(`day:${day}`, { rounds: [] }) };
export const keep = () => save(`day:${day}`, card.record);
export const mine = () => results(card.record);
export const next = () => [0, 1, 2, 3, 4].findIndex((i) => !over(card.record.rounds[i])); // -1 when the card is done
export const roundOf = (i) => ROUNDS[puzzles[i].m];
export const nameOf = (i) => !HIDDEN[i] || card.record.rounds[i] ? roundOf(i).name : HIDDEN[i];
// A result in the round's own terms: "3 tries", "1,204 km away".
export function tell(i, [score, , log]) {
  const round = roundOf(i);
  if (round.tell) return round.tell(score, log);
  const n = round.tries(puzzles[i]);
  return score ? many(Math.round(1 + (100 - score) * (n - 1) / 70), "try", "tries") : "Missed";
}

/* ---------- opponents ---------- */

export const champion = { key: "champion", ...championOf(day), card: [null, null, null, null, null] };
// The champion's result for a round is worked out once you have finished it. The record keeps who won the day.
export async function meet(i) {
  champion.card[i] ||= await bout(day, i, puzzles[i]);
  const j = settled(champion);
  if (j && card.record.bout == null) { card.record.bout = j.winner; keep(); }
}
// Notes saved by the first version have no tries in them.
const theirs = (room) => (room.days[day]?.rounds || []).map((r) => r && [r[0], r[1], r[2] || []]);
function status(room) {
  const d = room.days[day], got = theirs(room).filter(Boolean).length;
  return !d ? "Not here yet today" : got === 5 ? "Finished today's card" : d.on ? `On round ${d.on} now` : got ? `${got} of 5 rounds done` : "Here, not started";
}
export const rivals = () => duel.list().filter((r) => r.rival && !r.full).map((room) => {
  const name = room.rival.name || "Rival";
  return { key: room.code, name, arms: room.rival.arms || fromName(name), title: status(room), card: theirs(room), room };
});
export const foes = () => [champion, ...rivals()];
export const foe = () => foes().find((f) => f.key === load("foe")) || champion;
export const face = (key) => save("foe", key);

export const bothIn = (f, i) => !!(over(card.record.rounds[i]) && f.card[i]);
// Each round as 1, -1 or 0, or null while either player has yet to finish it.
export const versus = (f) => mine().map((r, i) => bothIn(f, i) ? roundWinner(r, f.card[i]) : null);
export const settled = (f) => done(card.record) && versus(f).every((w) => w !== null) ? judge(mine(), f.card) : null;

// The rounds whose clash you have watched, for each opponent. "end" is the final result.
const seen = () => load(`seen:${day}`, {});
export const watched = (f) => seen()[f.key] || [];
export const watch = (f, what) => save(`seen:${day}`, { ...seen(), [f.key]: [...new Set([...watched(f), what])] });
export const unwatched = (f) => versus(f).flatMap((w, i) => w === null || watched(f).includes(i) ? [] : [i]);

/* ---------- loading ---------- */

export const sync = () => Promise.all(card.record.rounds.map((r, i) => over(r) && meet(i)));
export async function open() {
  const r = await fetch(dayFile(day));
  if (!r.ok) throw new Error(`day file: ${r.status}`);
  const list = unpack(await r.text()).map((p) => ({ ...p, day }));
  // The day's word is fetched daily from the live site, so copies of the game elsewhere stay up to date.
  const words = await fetch(`${ours ? "" : HOME}lists/wordle.txt`, { cache: "no-cache" });
  list[0].a = words.ok && unpack(await words.text())[day] || local && "crane"; // lets ?day=N open days with no word yet
  if (!list[0].a) throw new Error(`no word for day ${day}`);
  puzzles = list;
  await sync();
}
// The name and shield are read afresh, as another tab may have changed them.
const note = (n, d) => ({ name: load("name") || "Player", arms: load("arms", me.arms), day: n, rounds: results(d), on: d.rounds.findIndex((r) => r && !over(r)) + 1 });
export const connect = (changed) => duel.begin((opening) => {
  // A new connection also gets yesterday's finished card, in case its last round never went out.
  const last = opening && load(`day:${day - 1}`);
  return [...(last && done(last) ? [note(day - 1, last)] : []), note(day, load(`day:${day}`, card.record))];
}, changed);
