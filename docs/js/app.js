import { clock, copyButton, h } from "./ui.js";
import { load, save } from "./store.js";
import { unpack } from "./pack.js";
import { dateOf, dayFile, dayNumber, overEverywhere, startOf } from "./schedule.js";
import { score as judge } from "./score.js";
import * as duel from "./duel.js";
import { krillion, noillirk } from "./rounds/crowdict.js";
import { sum, word } from "./rounds/tiles.js";
import { cast, champ, game, poke, shape, show } from "./rounds/guess.js";
import { craft } from "./rounds/craft.js";
import { song } from "./rounds/song.js";
import { pin } from "./rounds/pin.js";
import { grid, order } from "./rounds/sort.js";

const ROUNDS = { wordle: word, krillion, noillirk, champ, poke, craft, game, song, show, cast, pin, shape, grid, sum, order };
const CARD = [
  ["Five Letters", "Today's Wordle answer"], ["Krillion or Noillirk", "One of two, on a coin toss"], ["Video games", "One of four"],
  ["Split Second", "Name the song"], ["Tiebreaker", "One of seven"],
];
const HOME = "https://craigrusselltiu.github.io/gauntle/";
const local = ["localhost", "127.0.0.1"].includes(location.hostname);
const ours = local || location.hostname.endsWith(".github.io");
const base = ours ? location.origin + location.pathname : HOME;

const app = document.getElementById("app");
let name = load("name", ""), active = load("active"), puzzles, paint = () => {};

const over = (r) => r?.score != null;
// Someone caught mid-gauntlet by the reset has two hours to finish the old day.
const started = (n) => { const d = load(`day:${n}`); return d?.rounds.length && !done(d); };
const done = (d) => d.rounds.filter(over).length === 5;
function pickDay() {
  const asked = local && +new URLSearchParams(location.search).get("day");
  if (asked) return asked;
  const n = dayNumber();
  return Date.now() - startOf(n) < 72e5 && started(n - 1) ? n - 1 : n;
}
let day = pickDay(), record = load(`day:${day}`, { rounds: [] });
const keep = () => save(`day:${day}`, record);
// Another tab may have played on. The saved card is the truth.
const sync = () => { const d = load(`day:${day}`, { rounds: [] }); if (puzzles && JSON.stringify(d) !== JSON.stringify(record)) { record = d; home(); } };
addEventListener("storage", sync);
const finished = () => record.rounds.filter(over);
// A card is five [score, ms] results, with null for a round still to come.
const results = (d) => CARD.map((_, i) => over(d.rounds[i]) ? [d.rounds[i].score, d.rounds[i].ms] : null);
const count = (card) => card.filter(Boolean).length;
const next = () => CARD.findIndex((_, i) => !over(record.rounds[i])); // -1 when the card is done

/* ---------- duel ---------- */

const room = () => duel.list().find((r) => r.code === active) || duel.list()[0];
const choose = (code) => { active = code; save("active", code); };
const link = (r) => `${base}#vs=${r.code}`;
const rivalName = () => room()?.rival?.name || "Rival";
const theirs = () => room()?.days[day];
const theirCard = () => theirs()?.rounds || [];

function series(r) {
  const out = { won: 0, lost: 0, drawn: 0 };
  for (const [n, d] of Object.entries(r.days)) {
    const mine = load(`day:${n}`);
    // A card finished before the duel began does not count.
    if (!mine || !done(mine) || count(d.rounds) < 5 || overEverywhere(+n) < Math.max(r.joined, r.rival.joined)) continue;
    out[["lost", "drawn", "won"][judge(results(mine), d.rounds).winner + 1]]++;
  }
  return out;
}

// How yesterday ended, for whoever finished first and left.
function yesterday(r) {
  const mine = load(`day:${day - 1}`), them = r.days[day - 1]?.rounds || [];
  if (!mine || !done(mine) || count(them) < 5) return "";
  const j = judge(results(mine), them);
  return ` Yesterday: ${j.winner > 0 ? "you won" : j.winner < 0 ? `${r.rival.name} won` : "drawn"}, ${Math.max(j.mine, j.theirs)}\u2013${Math.min(j.mine, j.theirs)} on rounds.`;
}

/* ---------- shared pieces ---------- */

// Long names are set smaller so they stay on one line.
const fitted = (text) => Math.max(7, text.length);
const corner = (who, ...kids) => h(`section.corner.${who}`, kids);

// The tape: you on the left, the rival on the right, a row per round.
function tape() {
  const mine = record.rounds, them = theirCard(), isDuel = !!room() && !room().full;
  const rows = CARD.map(([label, note], i) => {
    const me = mine[i], mineIn = over(me), you = mineIn ? me.score : null, rival = mineIn ? them[i]?.[0] : null;
    const round = ROUNDS[puzzles[i].m], lead = rival == null ? 0 : Math.sign(you - rival);
    const side = (who, value, ms, win) => h(`span.side.${who}${win ? ".win" : ""}`, value, ms > 0 && h("small", clock(ms)));
    const middle = mineIn || i < 2 || me ? [h("strong", round.name), h("span", mineIn ? round.reveal(puzzles[i]) : note)] : [h("strong", label), h("span", note)];
    return h("li", side("red", mineIn ? String(you) : "–", mineIn ? me.ms : null, lead > 0),
      mineIn ? h("button.what", { type: "button", title: "Look back at this round", onclick: () => play(i) }, middle) : h("div.what", middle),
      isDuel && side("blue", rival != null ? String(rival) : them[i] ? "In" : "–", rival != null ? them[i][1] : null, lead < 0));
  });
  const sum = (list) => list.reduce((s, r) => s + r, 0), n = finished().length;
  const total = n > 0 && h("li.total", h("span.side.red", String(sum(finished().map((r) => r.score)))), h("div.what", h("strong", n === 5 ? "Total" : "So far")),
    isDuel && h("span.side.blue", mine.every((r, i) => !over(r) || them[i]) ? String(sum(them.filter((_, i) => over(mine[i])).map((r) => r[0]))) : "–"));
  return h(`ol.tape${isDuel ? "" : ".solo"}`, rows, total);
}

function resultText() {
  const mine = results(record), them = theirCard(), r = room(), total = (l) => l.reduce((s, x) => s + x[0], 0);
  const lines = [`Gauntle, day ${day}`];
  if (count(them) === 5) {
    const j = judge(mine, them);
    lines.push(`${name || "Me"} ${j.mine}, ${rivalName()} ${j.theirs}`, ...mine.map((m, i) => `${i + 1}. ${m[0]} v ${them[i][0]}`), `Total ${total(mine)} v ${total(them)}`, base);
  } else {
    lines.push(...mine.map((m, i) => `${i + 1}. ${m[0]}`), `Total ${total(mine)} of 500 in ${clock(mine.reduce((s, x) => s + x[1], 0))}`, r && !r.rival ? `Take me on: ${link(r)}` : base);
  }
  return lines.join("\n");
}

function verdict() {
  if (!done(record)) return "";
  const mine = results(record), total = mine.reduce((s, x) => s + x[0], 0), them = theirCard();
  const share = copyButton("Copy result", resultText);
  if (count(them) < 5) {
    const r = room();
    return h("section.verdict", h("h2", `${total} of 500`), h("p", r?.rival ? `${rivalName()} ${count(them) ? `has finished ${count(them)} of 5 rounds` : "has not started yet"}. The result appears here.` : "All five rounds done. Send a duel link and see if anyone can beat it today."), h("div.row", share));
  }
  const j = judge(mine, them), score = `${Math.max(j.mine, j.theirs)}–${Math.min(j.mine, j.theirs)}`;
  const why = { rounds: j.drawn ? `${j.drawn} ${j.drawn === 1 ? "round" : "rounds"} drawn.` : "Decided on rounds won.", points: "Level on rounds, so total points decide it.", time: "Level on rounds and points, so the faster time wins.", level: "Level on rounds, points and time." }[j.by];
  return h(`section.verdict.${j.winner > 0 ? "red" : j.winner < 0 ? "blue" : "level"}`,
    h("h2", j.winner > 0 ? `You win ${score}` : j.winner < 0 ? `${rivalName()} wins ${score}` : `Drawn ${score}`), h("p", why), h("div.row", share));
}

/* ---------- home ---------- */

function home(message) {
  const red = h("input.name", { type: "text", maxlength: "16", placeholder: "Your name", "aria-label": "Your name", autocomplete: "nickname", spellcheck: "false", oninput: () => { name = red.value.trim(); save("name", name); fit(); }, onchange: () => duel.publish() });
  const fit = () => red.style.setProperty("--len", fitted(red.value || red.placeholder));
  red.value = name;
  fit();
  const blue = h("div"), tapeBox = h("div"), top = h("div"), action = h("div.action"), reset = h("b"), talk = h("p.talk", { role: "status" }, message);
  const codeBox = h("input", { type: "text", placeholder: "Duel link or code", "aria-label": "Duel link or code", autocomplete: "off", autocapitalize: "off", spellcheck: "false" });
  const codeForm = h("form.join", { onsubmit: (e) => {
    e.preventDefault();
    const code = duel.cleanCode(codeBox.value);
    if (!code) { talk.textContent = "That is not a duel code. It has ten letters and numbers."; return; }
    codeBox.value = "";
    enter(code);
  } }, codeBox, h("button.plain", { type: "submit" }, "Join"));
  const many = h("div.rivals"), duelNote = h("p"), copies = {};

  app.replaceChildren(
    h("header.top", h("h1", "Gauntle"), h("p", h("b", `Day ${day}`), new Date(dateOf(day)).toLocaleDateString("en", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })), h("p.reset", "Next card in ", reset)),
    h("div.bout", corner("red", h("label", h("span", "Red corner"), red), h("p", "Five rounds. One attempt. Everyone gets the same card.")), h("div.vs", { "aria-hidden": "true" }, "v"), blue),
    talk, top, tapeBox, action,
    h("section.about",
      h("div", h("h2", "How it is settled"), h("p", "Each round scores 0 to 100. The higher score takes the round, and the most rounds takes the day. If that is level, total points decide it, then total time."), h("p", "Round 1 uses the day's Wordle answer. Round 2 is the day's Noillirk or Krillion Daily from Crowdict. It is not timed, and you enter your own points."), h("p", "In the other rounds your clock starts when you press start, and refreshing does not stop it. Your rival's score for a round stays hidden until you have finished that round.")),
      h("div", h("h2", "Duels"), duelNote, many, codeForm)));

  paint = () => {
    const r = room(), on = theirs(), got = count(theirCard()), n = next();
    top.replaceChildren(verdict());
    tapeBox.replaceChildren(tape());
    blue.replaceChildren(corner("blue", !r ? [h("label", h("span", "Blue corner"), h("strong.name", "Open")), h("button.light", { type: "button", onclick: () => { choose(duel.create().code); paint(); } }, "Challenge a rival")]
      : r.full ? [h("label", h("span", "Blue corner"), h("strong.name", "Taken")), h("p", "Two players already hold this duel. If you opened this link before in another app or browser, carry on there."), h("button.light", { type: "button", onclick: () => { duel.leave(r.code); choose(duel.create().code); paint(); } }, "Start your own")]
      : r.rival ? [h("label", h("span", "Blue corner"), h("strong.name", { style: `--len:${fitted(rivalName())}` }, rivalName())), h("p", !on ? "Not here yet today." : got === 5 ? "Finished today's card." : on.on ? `On round ${on.on}.` : got ? `${got} of 5 rounds done.` : "Here, not started yet.")]
      : [h("label", h("span", "Blue corner"), h("strong.name", "Waiting")), h("p", "Send this link to one person. They join when they open it."), copies[r.code] ||= copyButton("Copy duel link", () => link(r), "light")]));
    const had = action.contains(document.activeElement);
    action.replaceChildren(n < 0 ? pickDay() === day ? "" : h("button.solid.big", { type: "button", onclick: () => location.reload() }, `Play day ${pickDay()}`) : h("button.solid.big", { type: "button", onclick: () => play(n) }, record.rounds[n] ? `Resume round ${n + 1}` : `Start round ${n + 1}`));
    if (had) action.querySelector("button")?.focus({ preventScroll: true });
    const s = r?.rival && series(r);
    if (r?.full) talk.textContent = "";
    duelNote.textContent = !r ? "A duel link pairs you with one person. It keeps working every day, and it keeps the running score."
      : r.full ? "That duel already has two players. Start your own, or ask for a new link."
      : !duel.online() ? "Connecting to your duel. Scores sync when the connection is back."
      : s ? `Series against ${rivalName()}: ${s.won} won, ${s.lost} lost${s.drawn ? `, ${s.drawn} drawn` : ""}.${yesterday(r)}` : "Your duel link is ready. It works every day, so you only send it once.";
    many.replaceChildren(...duel.list().map((x) => h("span", h("button.plain", { type: "button", "aria-pressed": String(x === r), onclick: () => { choose(x.code); paint(); } }, x.rival?.name || (x.full ? "Full duel" : "Waiting")),
      x === r && copyButton("Copy link", () => link(x), "plain"), x === r && h("button.plain", { type: "button", onclick: () => { duel.leave(x.code); paint(); } }, "Leave"))),
      r ? h("button.plain", { type: "button", onclick: () => { choose(duel.create().code); paint(); } }, "New duel") : "");
  };
  paint();
  const tick = () => { if (!reset.isConnected) return clearInterval(timer); if (pickDay() !== day) { if (!record.rounds.length) return location.reload(); if (done(record) && !action.querySelector("button")) paint(); } const s = Math.max(0, startOf(dayNumber() + 1) - Date.now()); reset.textContent = `${Math.floor(s / 36e5)}:${clock(s % 36e5).padStart(5, "0")}`; };
  const timer = setInterval(tick, 1000);
  tick();
  scrollTo(0, 0);
}

function enter(code) {
  choose(duel.join(code).code);
  home("You are in the duel. Put your name in the red corner, then start when you are ready.");
}

/* ---------- a round ---------- */

function play(i) {
  const p = puzzles[i], round = ROUNDS[p.m], mine = record.rounds[i];
  const time = h("b.time", { role: "timer" }), arena = h(`div.arena.${p.m}`), out = h("div.out"), rule = h("p.rule", round.rule);
  app.replaceChildren(
    h("header.strip-top", h("button.mark", { type: "button", onclick: () => home() }, "Gauntle"),
      h("ol.pips", CARD.map((_, k) => h(`li${k === i ? ".now" : over(record.rounds[k]) ? ".done" : ""}`, String(k + 1)))), time),
    h("main.play", h("p.count", `Round ${i + 1} of 5`), h("h2", round.name), rule, out, arena));
  scrollTo(0, 0);

  const outcome = () => {
    const r = record.rounds[i], them = theirCard()[i], n = next(), lead = them && Math.sign(r.score - them[0]);
    const isDuel = room()?.rival, had = out.contains(document.activeElement), onward = n === i + 1;
    out.replaceChildren(h(`section.outcome${lead > 0 ? ".red" : lead < 0 ? ".blue" : ""}`,
      h("strong", String(r.score)), h("div", h("p", r.score === 100 ? "Perfect round." : r.score ? "points out of 100" : `No points.${!round.official && round.reveal(p) ? ` It was ${round.reveal(p)}.` : ""}`),
        isDuel && h("p", them ? `${rivalName()} scored ${them[0]}. ${lead > 0 ? "Round to you." : lead < 0 ? `Round to ${rivalName()}.` : "Round drawn."}` : `${rivalName()} has not finished this round yet.`)),
      h("button.solid", { type: "button", onclick: () => onward ? play(n) : home() }, n < 0 ? "See the result" : onward ? `Round ${n + 1}` : "Back to the card")));
    if (had) out.querySelector("button").focus({ preventScroll: true });
  };
  const begin = () => {
    if (!record.rounds.length && pickDay() !== day) return location.reload();
    // Rounds 1 and 2 were different games before v1.2, so those moves cannot be replayed.
    const old = i < 2 && mine?.t0 < Date.UTC(2026, 11, 16, 0, 19);
    if (old && !over(mine)) record.rounds[i] = null;
    const r = record.rounds[i] ||= { t0: Date.now(), moves: [] };
    keep();
    if (r.score == null) duel.publish();
    if (!round.official) rule.classList.add("brief");
    const tick = () => {
      if (!time.isConnected) return clearInterval(timer);
      time.textContent = round.ownClock ? "" : clock(r.ms ?? Date.now() - r.t0);
    };
    const timer = setInterval(tick, 500);
    tick();
    const ctx = {
      moves: r.moves,
      move(m) { r.moves.push(m); keep(); },
      finish(score, ms) {
        const fresh = r.score == null;
        if (fresh) {
          r.score = score;
          r.ms = Math.round(ms ?? Date.now() - r.t0);
          keep();
          duel.publish();
        }
        if (!arena.isConnected) return;
        tick();
        paint = outcome;
        outcome();
        if (fresh) { out.querySelector("button").focus({ preventScroll: true }); out.scrollIntoView({ block: "center", behavior: "smooth" }); }
      },
    };
    if (old && over(r)) { tick(); paint = outcome; return outcome(); }
    const start = async () => {
      arena.replaceChildren();
      try { await round.play(arena, p, ctx); } catch (e) {
        console.error(e);
        arena.replaceChildren(h("p.note", "This round did not load. Check your connection."), h("button.solid", { type: "button", onclick: start }, "Retry"));
      }
    };
    start();
  };

  paint = () => {};
  if (mine || round.official) return begin();
  // Pictures and sound load before the clock starts, so a slow connection costs nobody time.
  const go = h("button.solid.big", { type: "button", disabled: true, onclick: () => { round.start?.(); go.remove(); begin(); } }, "Loading");
  const note = h("p.note", { role: "status" });
  const ready = (label) => { go.disabled = false; go.textContent = label; };
  const warm = () => {
    note.textContent = "";
    const slow = setTimeout(ready, 10000, "Start anyway");
    Promise.all([round.warm?.(p)].flat())
      .then(() => { ready("Start the clock"); go.focus({ preventScroll: true }); },
        () => { ready("Start anyway"); note.replaceChildren("Part of this round did not load. ", h("button.plain", { type: "button", onclick: warm }, "Retry")); })
      .finally(() => clearTimeout(slow));
  };
  arena.append(go, note);
  warm();
}

/* ---------- start ---------- */

async function boot() {
  try {
    const r = await fetch(dayFile(day));
    if (!r.ok) throw new Error(`day file: ${r.status}`);
    const card = unpack(await r.text()).map((p) => ({ ...p, day }));
    // The day's word is fetched daily from the live site, so copies of the game elsewhere stay up to date.
    const words = await fetch(`${ours ? "" : HOME}lists/wordle.txt`, { cache: "no-cache" });
    card[0].a = words.ok && unpack(await words.text())[day] || local && "crane"; // lets ?day=N open days with no word yet
    if (!card[0].a) throw new Error(`no word for day ${day}`);
    puzzles = card;
  } catch (e) {
    console.error(e);
    return app.replaceChildren(h("main.play", h("h2", "Today's card did not load"), h("p", "Check your connection, then try again."), h("button.solid", { type: "button", onclick: boot }, "Retry")));
  }
  const note = (n, d) => { return { name: name || "Player", day: n, rounds: results(d), on: d.rounds.findIndex((r) => r && !over(r)) + 1 }; };
  // A new connection also gets yesterday's finished card, in case its last round never went out.
  duel.begin((opening) => {
    const last = opening && load(`day:${day - 1}`);
    return [...(last && done(last) ? [note(day - 1, last)] : []), note(day, load(`day:${day}`, record))];
  }, () => paint());
  invited() || home();
}
function invited() {
  const code = location.hash && duel.cleanCode(location.hash);
  if (!code) return false;
  history.replaceState(null, "", location.pathname + location.search);
  enter(code);
  return true;
}
addEventListener("hashchange", () => puzzles && invited());
// A page left open overnight moves on to the new day, unless a gauntlet is half played.
document.addEventListener("visibilitychange", () => {
  if (document.hidden || !puzzles) return;
  sync();
  if (pickDay() !== day && !(record.rounds.length && !done(record))) location.reload();
});
boot();
