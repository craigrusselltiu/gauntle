// What the saved cards add up to: your own record, and how each duel has gone.
import { load } from "./store.js";
import { score as judge } from "./score.js";
import { overEverywhere } from "./schedule.js";

export const over = (r) => r?.score != null;
export const done = (d) => d.rounds.filter(over).length === 5;
// A card is five [score, ms] results, with null for a round still to come.
export const results = (d) => Array.from({ length: 5 }, (_, i) => over(d.rounds[i]) ? [d.rounds[i].score, d.rounds[i].ms] : null);
export const count = (card) => card.filter(Boolean).length;
export const total = (card, k = 0) => card.reduce((s, r) => s + (r?.[k] || 0), 0);

// Your finished cards up to `day`: { [day]: total }, plus the headline numbers.
export function mine(day) {
  const days = {};
  for (let n = 1; n <= day; n++) { const d = load(`day:${n}`); if (d && done(d)) days[n] = total(results(d)); }
  const all = Object.values(days);
  // Today's card does not break a streak until the day is out.
  let streak = 0;
  for (let n = days[day] == null ? day - 1 : day; days[n] != null; n--) streak++;
  return { days, played: all.length, streak, best: Math.max(0, ...all), average: Math.round(all.reduce((s, x) => s + x, 0) / (all.length || 1)) };
}

// Every day both players finished: { [day]: { winner, mine, theirs } }, plus the tally.
export function series(r) {
  const out = { days: {}, won: 0, lost: 0, drawn: 0 };
  for (const [n, d] of Object.entries(r.days)) {
    const card = load(`day:${n}`);
    // A card finished before the duel began does not count.
    if (!card || !done(card) || count(d.rounds) < 5 || overEverywhere(+n) < Math.max(r.joined, r.rival.joined)) continue;
    const j = out.days[n] = judge(results(card), d.rounds);
    out[["lost", "drawn", "won"][j.winner + 1]]++;
  }
  return out;
}
