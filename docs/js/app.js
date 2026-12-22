import { clock, h, sayButton, sendButton } from "./ui.js";
import { load, save } from "./store.js";
import { unpack } from "./pack.js";
import { dateOf, dayFile, dayNumber, startOf } from "./schedule.js";
import { score as judge } from "./score.js";
import { count, done, mine as myRecord, over, results, series, total } from "./history.js";
import { sendPicture } from "./poster.js";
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
  ["Five Letters", "Today's Wordle answer"], ["Krillion or Noillirk", "Today's, from Crowdict"], ["Video games", "One of four"],
  ["Split Second", "Name the song"], ["Tiebreaker", "One of seven"],
];
const HOME = "https://craigrusselltiu.github.io/gauntle/";
const local = ["localhost", "127.0.0.1"].includes(location.hostname);
const ours = local || location.hostname.endsWith(".github.io");
const base = ours ? location.origin + location.pathname : HOME;

const app = document.getElementById("app");
let name = load("name", ""), active = load("active"), puzzles, paint = () => {};

// Someone caught mid-gauntlet by the reset has two hours to finish the old day.
const started = (n) => { const d = load(`day:${n}`); return d?.rounds.length && !done(d); };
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
const next = () => CARD.findIndex((_, i) => !over(record.rounds[i])); // -1 when the card is done

/* ---------- duel ---------- */

const room = () => duel.list().find((r) => r.code === active) || duel.list()[0];
const choose = (code) => { active = code; save("active", code); };
const link = (r) => `${base}#vs=${r.code}`;
const rivalName = () => room()?.rival?.name || "Rival";
const theirs = () => room()?.days[day];
const theirCard = () => theirs()?.rounds || [];
function rivalNow() {
  const on = theirs(), got = count(theirCard());
  return !on ? "Not here yet today" : got === 5 ? "Finished today's card" : on.on ? `On round ${on.on} now` : got ? `${got} of 5 rounds done` : "Here, not started yet";
}

/* ---------- the line ---------- */

// Every band is red on your side and blue on theirs. A side lights up when that player has finished the round. When
// both have, the loser's side goes dark and the line between them moves by the margin. Alone, it shows your score.
function standing(i) {
  const me = over(record.rounds[i]) ? record.rounds[i].score : null, them = theirCard()[i], duelling = !!room()?.rival;
  if (me == null) return { lead: 0, left: false, right: !!them };
  if (!duelling) return { lead: me / 50 - 1, left: true, right: false };
  if (!them) return { lead: 0, left: true, right: false };
  return { lead: (me - them[0]) / 100, left: me >= them[0], right: me <= them[0] };
}
function push(el, { lead, left, right }) {
  el.style.setProperty("--lead", lead);
  el.classList.toggle("left", left);
  el.classList.toggle("right", right);
}
// Settles a new band after it is on the page, so the line is seen to move.
const settle = (el, at) => { void el.offsetWidth; push(el, at); };
const verdictOf = () => done(record) && count(theirCard()) === 5 ? judge(results(record), theirCard()) : null;

/* ---------- home ---------- */

// Long names are set smaller so they stay on one line. They are measured, because not every script is this narrow.
const ruler = document.createElement("canvas").getContext("2d");
const fitted = (text) => {
  ruler.font = '900 100px "Sofia Sans Extra Condensed", "Arial Narrow", sans-serif';
  return `--em:${Math.max(3.4, ruler.measureText(text).width / 100 + 0.1)}`;
};

function resultText() {
  const mine = results(record), them = theirCard(), r = room(), j = verdictOf(), lines = [`Gauntle, day ${day}`];
  if (j) lines.push(`${name || "Me"} ${j.mine}, ${rivalName()} ${j.theirs}`, ...mine.map((m, i) => `${i + 1}. ${m[0]} v ${them[i][0]}`), `Total ${total(mine)} v ${total(them)}`, base);
  else lines.push(...mine.map((m, i) => `${i + 1}. ${m[0]}`), `Total ${total(mine)} of 500 in ${clock(total(mine, 1))}`, r && !r.rival && !r.full ? `Take me on: ${link(r)}` : base);
  return lines.join("\n");
}
const headline = (j) => { const score = `${Math.max(j.mine, j.theirs)}\u2013${Math.min(j.mine, j.theirs)}`; return [`${rivalName()} wins ${score}`, `Drawn ${score}`, `You win ${score}`][j.winner + 1]; };
function resultPicture() {
  const mine = results(record), them = theirCard(), j = verdictOf(), me = name || "Me";
  return {
    day, names: [me, j ? rivalName() : ""], foot: base.replace(/^https?:\/\/|\/$/g, ""),
    headline: !j ? `${total(mine)} of 500` : j.winner > 0 ? headline(j).replace("You win", () => `${me} wins`) : headline(j),
    rows: CARD.map(([label], i) => ({ label, mine: mine[i][0], theirs: j ? them[i][0] : "", ...j ? standing(i) : { lead: mine[i][0] / 50 - 1, left: true, right: false } })),
  };
}

function verdict() {
  const j = verdictOf(), sum = total(results(record));
  const [title, why] = !j ? [`${sum} of 500`, room()?.rival ? `${rivalName()}: ${rivalNow().toLowerCase()}. The result appears here.` : "Card done. Challenge someone to beat it before midnight."]
    : [headline(j), { rounds: j.drawn ? `${j.drawn} ${j.drawn === 1 ? "round" : "rounds"} drawn.` : "Decided on rounds won.", points: "Level on rounds, so total points decide it.", time: "Level on rounds and points, so the faster time wins.", level: "Level on rounds, points and time." }[j.by]];
  return h(`section.verdict${j ? [".blue", "", ".red"][j.winner + 1] : ""}`, h("h2", title), h("p", why),
    h("div.row", sendButton("Share result", resultText, "light"), sayButton("Share as picture", () => sendPicture(resultPicture()), "ghost")));
}

// One round's band: your score, the round, their score.
function rowOf(i) {
  const li = h("li.band"), [label, note] = CARD[i];
  return { li, set() {
    const r = record.rounds[i], mineIn = over(r), them = theirCard()[i], now = next() === i, round = ROUNDS[puzzles[i].m];
    const key = JSON.stringify([r?.score, !!r, them, now, !!room()?.rival]);
    if (key === li.dataset.key) return;
    li.dataset.key = key;
    const had = li.contains(document.activeElement);
    const side = (who, value, ms) => h(`span.side.${who}`, value, ms > 0 && h("small", clock(ms)));
    const known = mineIn || i < 2 || r;
    const middle = [h("strong", known ? round.name : label), h("span", mineIn && round.reveal(puzzles[i]) || note)];
    li.classList.toggle("now", now);
    li.replaceChildren(side("red", mineIn ? String(r.score) : "", mineIn && r.ms),
      mineIn ? h("button.what", { type: "button", title: "Look back at this round", onclick: () => play(i) }, middle)
        : h("div.what", middle, now && h("button.light.big", { type: "button", onclick: () => play(i) }, r ? `Resume round ${i + 1}` : `Start round ${i + 1}`)),
      side("blue", !them ? mineIn && room()?.rival && h("small", "to come") : mineIn ? String(them[0]) : "In", mineIn && them?.[1]));
    if (had) li.querySelector("button")?.focus({ preventScroll: true });
    settle(li, standing(i));
  } };
}

// The last fourteen days as a strip, oldest first. In the first two weeks it starts at day 1.
const strip = (label, cell) => h("ol.strip14", { "aria-label": label }, Array.from({ length: 14 }, (_, k) => cell(Math.max(1, day - 13) + k)));

function duelPanel() {
  const r = room(), s = r?.rival && series(r), had = s && s.won + s.lost + s.drawn;
  const say = !r ? "A duel link pairs you with one person. You send it once. After that you meet on every new card, and it keeps the score."
    : r.full ? "That duel already has two players. Start your own, or ask for a new link."
    : !duel.online() ? "Connecting to your duel. Scores sync when the connection is back."
    : !s ? "Your link is ready. Send it to one person, and it keeps working every day."
    : !had ? `No finished days against ${rivalName()} yet.` : "";
  return [
    had ? h("p.tally", h("b", `${s.won}\u2013${s.lost}`), h("span", `${s.won > s.lost ? "You lead" : s.won < s.lost ? "You trail" : "Level with"} ${rivalName()}${s.drawn ? `, ${s.drawn} drawn` : ""}`)) : "",
    had ? strip(`Recent days against ${rivalName()}`, (n) => { const j = s.days[n]; return h(`li.day${j ? [".lost", ".drawn", ".won"][j.winner + 1] : ""}`, { title: `Day ${n}: ${j ? headline(j) : "not counted"}` }, String(n)); }) : "",
    say && h("p", say),
    duel.list().length > 1 && h("div.rivals", duel.list().map((x) => h("button.plain", { type: "button", "aria-pressed": String(x === r), onclick: () => { choose(x.code); paint(); } }, x.rival?.name || (x.full ? "Full duel" : "Waiting")))),
    r && h("div.row", !r.full && !r.rival && sendButton("Send duel link", () => link(r), "plain"), h("button.plain", { type: "button", onclick: () => { choose(duel.create().code); paint(); } }, "New duel"), leaveButton(r)),
  ].filter(Boolean);
}
// Leaving takes two presses, because the link is the only way back.
const leaveButton = (r) => {
  const b = h("button.plain", { type: "button", onclick: () => {
    if (b.dataset.sure) { duel.leave(r.code); return paint(); }
    b.dataset.sure = "1";
    b.textContent = "Press again to leave";
  } }, "Leave");
  return b;
};

function recordPanel() {
  const m = myRecord(day);
  if (!m.played) return [h("p", "Finish a card and your streak and scores start here. They are kept in this browser.")];
  const fact = (value, label) => h("div", h("dt", label), h("dd", String(value)));
  return [h("dl.facts", fact(m.streak, "Day streak"), fact(m.played, "Cards"), fact(m.average, "Average"), fact(m.best, "Best")),
    strip("Your recent totals out of 500", (n) => h(`li.tall${m.days[n] == null ? "" : ".in"}`, { title: `Day ${n}: ${m.days[n] ?? "no score"}` }, h("i", { style: `height:${(m.days[n] || 0) / 5}%` }), h("span", String(n))))];
}

function home(message) {
  const red = h("input.name", { type: "text", maxlength: "16", placeholder: "Your name", "aria-label": "Your name", autocomplete: "nickname", spellcheck: "false", oninput: () => { name = red.value.trim(); save("name", name); fit(); }, onchange: () => duel.publish() });
  const fit = () => { red.style = fitted(red.value || red.placeholder); };
  red.value = name;
  fit();
  const reset = h("b"), talk = h("p.talk", { role: "status" }, message), top = h("div"), blue = h("div.corner.blue"), rows = CARD.map((_, i) => rowOf(i));
  const names = h("section.band.names.left.right",
    h("header.top", h("h1", "Gauntle"), h("p", h("b", `Day ${day}`), h("span", new Date(dateOf(day)).toLocaleDateString("en", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" })), h("span.reset", "Next card in ", reset))),
    h("div.corner.red", h("label", h("span", "Red corner"), red), h("p", "Five rounds. One attempt.")), blue);
  const mySum = h("span.side.red"), theirSum = h("span.side.blue"), sumName = h("strong"), sums = h("div.totals", mySum, h("div.what", sumName), theirSum);
  const codeBox = h("input", { type: "text", placeholder: "Duel link or code", "aria-label": "Duel link or code", autocomplete: "off", autocapitalize: "off", spellcheck: "false" });
  const codeForm = h("form.join", { onsubmit: (e) => {
    e.preventDefault();
    const code = duel.cleanCode(codeBox.value);
    if (!code) { codeNote.textContent = "That is not a duel code. It has ten letters and numbers."; return; }
    codeBox.value = "";
    enter(code);
  } }, codeBox, h("button.plain", { type: "submit" }, "Join")), codeNote = h("p.note", { role: "status" });
  const duels = h("div"), mineBox = h("div");

  app.replaceChildren(
    h("main.poster", names, talk, top, h("ol.rounds", rows.map((r) => r.li)), sums),
    h("div.below",
      h("section", h("h2", "Duel"), duels, codeForm, codeNote),
      h("section", h("h2", "Your record"), mineBox),
      h("section", h("h2", "How it is settled"), h("p", "Each round scores 0 to 100. The higher score takes the round, and the most rounds takes the day. If that is level, total points decide it, then total time."), h("p", "Your clock starts when you press start, and refreshing does not stop it. Your rival's score for a round stays hidden until you have finished it too."))));

  const corner = (...kids) => blue.replaceChildren(h("label", h("span", "Blue corner"), h("strong.name", { style: fitted(kids[0]) }, kids[0])), ...kids.slice(1));
  const fresh = () => { choose(duel.create().code); paint(); };
  let was;
  paint = () => {
    const r = room(), j = verdictOf(), mine = results(record), them = theirCard(), n = count(mine);
    if (r?.full) talk.textContent = "";
    // Redrawn only when it changes, so a message from the relays cannot take a button from under a finger.
    const key = JSON.stringify([r?.code, r?.days, mine, duel.online(), duel.list().map((x) => [x.full, x.rival?.name]), pickDay()]);
    if (key === was) return;
    was = key;
    if (!r) corner("Open", h("button.light", { type: "button", onclick: fresh }, "Challenge a rival"));
    else if (r.full) corner("Taken", h("p", "Two players already hold this duel. If you opened this link before in another browser, carry on there."), h("button.light", { type: "button", onclick: () => { duel.leave(r.code); fresh(); } }, "Start your own"));
    else if (r.rival) corner(rivalName(), h("p", rivalNow()));
    else corner("Waiting", h("p", "Send this link to one person."), sendButton("Send duel link", () => link(r), "light"));
    top.replaceChildren(...n === 5 ? [verdict()] : []);
    if (n === 5 && pickDay() !== day) top.querySelector(".row").prepend(h("button.light", { type: "button", onclick: () => location.reload() }, `Play day ${pickDay()}`));
    settle(names, { lead: j ? (j.mine - j.theirs) / 10 : 0, left: true, right: true });
    for (const row of rows) row.set();
    sums.hidden = !n;
    mySum.textContent = String(total(mine));
    sumName.textContent = n === 5 ? "Total" : "So far";
    theirSum.textContent = r?.rival && mine.every((x, i) => !x || them[i]) ? String(total(them.map((x, i) => mine[i] && x))) : "";
    const held = duels.contains(document.activeElement) && document.activeElement.textContent;
    duels.replaceChildren(...duelPanel());
    if (held) [...duels.querySelectorAll("button")].find((b) => b.textContent === held)?.focus({ preventScroll: true });
    mineBox.replaceChildren(...recordPanel());
  };
  paint();
  const tick = () => {
    if (!reset.isConnected) return clearInterval(timer);
    if (pickDay() !== day) { if (!record.rounds.length) return location.reload(); if (done(record)) paint(); }
    const s = Math.max(0, startOf(dayNumber() + 1) - Date.now());
    reset.textContent = `${Math.floor(s / 36e5)}:${clock(s % 36e5).padStart(5, "0")}`;
  };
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
  const p = puzzles[i], round = ROUNDS[p.m];
  const time = h("b.time", { role: "timer" }), pips = h("ol.pips"), body = h("main"), out = h("section.band.outcome", { hidden: true, "aria-live": "polite" }), lone = h("span.rival");
  app.replaceChildren(h("header.band.hud.left.right", h("button.mark", { type: "button", onclick: () => home() }, "Gauntle"), pips, h("div.end", lone, time)), body);
  scrollTo(0, 0);

  const hud = () => {
    pips.replaceChildren(...CARD.map((_, k) => { const at = standing(k), both = over(record.rounds[k]) && theirCard()[k]; return h(`li${k === i ? ".now" : ""}${over(record.rounds[k]) ? both ? at.left && at.right ? ".level" : at.left ? ".won" : ".lost" : ".done" : ""}`, String(k + 1)); }));
    lone.textContent = room()?.rival ? `${rivalName()}: ${rivalNow().toLowerCase()}` : "";
  };
  const outcome = () => {
    const r = record.rounds[i], them = theirCard()[i], n = next(), rival = room()?.rival, onward = n === i + 1;
    const key = JSON.stringify([them, n, rival?.name]);
    if (key === out.dataset.key) return;
    out.dataset.key = key;
    const had = out.contains(document.activeElement), answer = !r.score && !round.official && round.reveal(p);
    const said = them ? r.score > them[0] ? "Round to you" : r.score < them[0] ? `Round to ${rivalName()}` : "Round drawn" : r.score === 100 ? "Perfect round" : r.score ? "Round done" : "No points";
    out.hidden = false;
    out.replaceChildren(h("strong.side.red", { id: "points" }, String(r.score)),
      h("div", h("h3", { id: "said" }, said), answer && h("p", `It was ${answer}.`), rival && !them && h("p", `${rivalName()} has not finished this round yet.`),
        h("button.light", { type: "button", "aria-describedby": "points said", onclick: () => onward ? play(n) : home() }, n < 0 ? "See the result" : onward ? `Round ${n + 1}` : "Back to the card")),
      h("strong.side.blue", them ? String(them[0]) : ""));
    if (had) out.querySelector("button").focus({ preventScroll: true });
    settle(out, standing(i));
  };
  const show = (extra) => { paint = () => { hud(); extra?.(); }; paint(); };

  const begin = () => {
    if (!record.rounds.length && pickDay() !== day) return location.reload();
    const r = record.rounds[i] ||= { t0: Date.now(), moves: [] };
    keep();
    if (!over(r)) duel.publish();
    const arena = h(`div.arena.${p.m}`), rule = h("p.rule", round.rule);
    body.className = `play${round.official && !over(r) ? " framed" : ""}`;
    body.replaceChildren(out, h("div.desk", h("h2", round.name), rule, arena));
    show();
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
        const fresh = !over(r);
        if (fresh) {
          r.score = score;
          r.ms = Math.round(ms ?? Date.now() - r.t0);
          keep();
          duel.publish();
        }
        if (!arena.isConnected) return;
        tick();
        body.className = "play over";
        show(outcome);
        if (fresh) { out.querySelector("button").focus({ preventScroll: true }); scrollTo({ top: 0, behavior: "smooth" }); }
      },
    };
    const start = async () => {
      arena.replaceChildren();
      try { await round.play(arena, p, ctx); } catch (e) {
        console.error(e);
        arena.replaceChildren(h("p.note", "This round did not load. Check your connection."), h("button.solid", { type: "button", onclick: start }, "Retry"));
      }
    };
    start();
  };
  if (record.rounds[i]) return begin();

  // The slate: what the round is, while its pictures and sound load, so a slow connection costs nobody time.
  const go = h("button.light.big", { type: "button", disabled: true, onclick: () => { round.start?.(); scrollTo(0, 0); begin(); } }, "Loading");
  const note = h("p.note", { role: "status" }), waiting = h("p.waiting");
  body.className = "band slate";
  body.replaceChildren(h("p.count", `Round ${i + 1} of 5`), h("h2", round.name), h("p.rule", round.rule), go, note, waiting);
  show(() => { push(body, standing(i)); waiting.textContent = theirCard()[i] ? `${rivalName()} has finished this round.` : ""; });
  const ready = (label) => { go.disabled = false; go.textContent = label; };
  const warm = () => {
    note.textContent = "";
    const slow = setTimeout(ready, 10000, "Start anyway");
    Promise.all([round.warm?.(p)].flat())
      .then(() => { ready(round.official ? "Open the game" : "Start the clock"); go.focus({ preventScroll: true }); },
        () => { ready("Start anyway"); note.replaceChildren("Part of this round did not load. ", h("button.ghost", { type: "button", onclick: warm }, "Retry")); })
      .finally(() => clearTimeout(slow));
  };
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
    await document.fonts.load('900 100px "Sofia Sans Extra Condensed"').catch(() => {}); // names are measured in it
    puzzles = card;
  } catch (e) {
    console.error(e);
    return app.replaceChildren(h("main.band.slate", h("h2", "No card"), h("p.rule", "Today's card did not load. Check your connection, then try again."), h("button.light.big", { type: "button", onclick: boot }, "Retry")));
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
