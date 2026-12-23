// What the saved cards add up to: your streak, your record against each champion, and how each duel has gone.
import { load } from "./store.js";
import { judge, TIMED } from "./score.js";
import { overEverywhere } from "./schedule.js";
import { championOf } from "./champions.js";

export const over = (r) => r?.score != null;
export const done = (card) => card.rounds.filter(over).length === 5;
// A card's five results as [score, ms, log], with null for a round still to come.
export const results = (card) => Array.from({ length: 5 }, (_, i) => over(card.rounds[i]) ? [card.rounds[i].score, card.rounds[i].ms, card.rounds[i].log || []] : null);

// `days` maps each finished day to 1, -1 or 0 against its champion, or null for a card from before there were champions.
// `hide` leaves out today's result, for a clash still to be watched.
export function mine(day, hide) {
  const days = {}, versus = {};
  for (let n = 1; n <= day; n++) {
    const card = load(`day:${n}`);
    if (!card || !done(card)) continue;
    const w = days[n] = hide && n === day ? null : card.bout ?? null;
    if (w === null) continue;
    const v = versus[championOf(n).weekday] ||= { won: 0, lost: 0 };
    if (w > 0) v.won++;
    if (w < 0) v.lost++;
  }
  // Today's card does not break a streak until the day is out.
  let streak = 0;
  for (let n = days[day] === undefined ? day - 1 : day; days[n] !== undefined; n--) streak++;
  const fought = Object.values(days).filter((w) => w !== null);
  return { days, versus, streak, played: Object.keys(days).length, fought: fought.length, beaten: fought.filter((w) => w > 0).length };
}

// Every day both players finished, and the tally.
export function series(room) {
  const out = { days: {}, won: 0, lost: 0, drawn: 0 };
  for (const [n, d] of Object.entries(room.days)) {
    const card = load(`day:${n}`);
    // A card finished before the duel began does not count.
    if (!card || !done(card) || d.rounds.filter(Boolean).length < 5 || overEverywhere(+n) < Math.max(room.joined, room.rival.joined)) continue;
    const j = judge(results(card), d.rounds, n >= TIMED);
    out.days[n] = j.winner;
    out[["lost", "drawn", "won"][j.winner + 1]]++;
  }
  return out;
}
