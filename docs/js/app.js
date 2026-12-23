// The flow of the game: the field, a round, the clash, and the end of the day.
import { clock, copyImage, h, sayButton, sendButton, touch } from "./ui.js";
import { dateOf, dayNumber, startOf } from "./schedule.js";
import { done, over } from "./history.js";
import { load } from "./store.js";
import { badge } from "./arms.js";
import { championOf } from "./champions.js";
import { base, bothIn, card, champion, connect, day, face, foe, foes, keep, many, me, meet, mine, nameOf, next, open, pickDay, puzzles, rivals, roundOf, settled, sync, tell, unwatched, versus, watch, watched } from "./day.js";
import { button, dialog, opponents, record, rules, shield } from "./dialogs.js";
import * as duel from "./duel.js";
import * as sound from "./sound.js";

const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, mouse = matchMedia("(hover: hover)").matches;
const app = document.getElementById("app"), live = document.getElementById("live");
const wait = (ms) => new Promise((r) => setTimeout(r, calm ? 0 : ms));
const busy = () => document.querySelector("dialog[open]");
// A held Enter key must not also press whatever takes the focus next.
addEventListener("keydown", (e) => { if (e.repeat && e.key === "Enter") e.preventDefault(); }, true);

/* ---------- the field ---------- */

// Until the 3D field loads, or where it cannot, its place is taken by something that does nothing and two flat shields.
const FLAT = { dress() {}, score() {}, hour() {}, room() {}, start() {}, stop() {}, cheer() {}, finale() {}, async clash(i, w, hit) { hit(); } };
// `turn` counts screens, so that something slow can tell that its screen has gone.
let field = FLAT, turn = 0, drawn = "", paint = () => {};

const mePlate = h("button.plate.me", { type: "button", onclick: () => shield(() => stand(foe()), () => paint()) }), foePlate = h("button.plate.foe", { type: "button", onclick: () => pickFoe() });
const tally = h("p.tally"), plates = h("div.plates", mePlate, tally, foePlate), panel = h("section.panel"), shields = h("div.flat"), reset = h("b");
const mute = button("chip", "", () => { sound.toggle(); muted(); });
const muted = () => { mute.textContent = sound.sounding() ? "Sound on" : "Sound off"; };
muted();
const top = h("header.top", h("h1", "Gauntle"),
  h("p.date", h("b", `Day ${day}`), h("span", new Date(dateOf(day)).toLocaleDateString("en", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" })), h("span.reset", "Next card in ", reset)),
  h("nav", button("chip", "Record", record), button("chip", "Rules", rules), mute));
const page = h("main.field", top, shields, plates, panel);

const count = (f) => { const w = versus(f).filter((_, i) => watched(f).includes(i)); return [w.filter((x) => x > 0).length, w.filter((x) => x < 0).length]; };
const showTally = (f) => {
  const [a, b] = count(f);
  tally.replaceChildren(h("b", String(a)), h("i", "to"), h("b", String(b)));
  tally.hidden = !watched(f).length;
};
// Draws the names, the score and the shields as they stand after the clashes you have watched.
function stand(f, afresh) {
  const w = versus(f), seen = watched(f), lost = [-1, 1].map((s) => w.flatMap((x, i) => x === s && seen.includes(i) ? [i] : []));
  mePlate.replaceChildren(h("strong", me.name || "You"), h("small", me.name ? "Change your shield" : "Choose your name and shield"));
  foePlate.replaceChildren(h("strong", f.name), h("small", f.title));
  showTally(f);
  const key = JSON.stringify([f.key, me.arms, f.arms, lost]);
  if (key === drawn && !afresh) return;
  drawn = key;
  field.dress(0, me.arms);
  field.dress(1, f.arms);
  field.score(lost);
  if (field === FLAT) shields.replaceChildren(badge(me.arms, lost[0], 150), badge(f.arms, lost[1], 150));
}
function enter(hour) {
  turn++;
  if (!page.isConnected) { app.replaceChildren(page); field.start(); }
  document.body.dataset.hour = hour;
  field.hour(hour);
  return turn;
}
const measure = () => { if (page.isConnected) field.room(top.offsetHeight, panel.offsetHeight + plates.offsetHeight); };
new ResizeObserver(measure).observe(panel);
const focusMain = (el = panel) => { if (!busy()) el.querySelector(".gold:not(:disabled)")?.focus({ preventScroll: true }); };
function fill(...kids) {
  const had = panel.contains(document.activeElement);
  panel.replaceChildren(...kids.flat().filter(Boolean));
  panel.scrollTop = 0;
  measure();
  if (had || mouse) focusMain();
}
const row = (...kids) => h("div.row", ...kids);
const act = (cls, label, run) => button(cls, label, () => { sound.wake(); run(); });
function pickFoe() { opponents((f, j) => headline(f, j).replace(`You beat ${f.name}`, "You won").replace(`${f.name} beats you`, "You lost").replace(`You and ${f.name} draw`, "Drawn"), (f) => unwatched(f).length ? replay(f) : home(), () => paint()); }
const others = () => button("quiet", rivals().length ? "Change opponent" : "Challenge a friend", pickFoe);

// The five rounds with what each player did. A round whose clash you have not watched keeps your opponent's result back.
function steps(f) {
  const now = next(), seen = watched(f), w = versus(f), results = mine();
  return h("ol.steps", results.map((r, i) => {
    const show = seen.includes(i) && w[i] !== null, state = !show ? "" : w[i] > 0 ? ".won" : w[i] < 0 ? ".lost" : ".level";
    const kids = [h("b", String(i + 1)), h("strong", nameOf(i)), h("span.mine", r && [badge(me.arms, [], 15), tell(i, r)]), h("span.theirs", show ? [badge(f.arms, [], 15), tell(i, f.card[i])] : f.room && f.card[i] ? [badge(f.arms, [], 15), "In"] : "")];
    return h(`li${state}${i === now ? ".now" : ""}`, r ? h("button", { type: "button", title: "Look back at this round", onclick: () => desk(i) }, kids) : h("div", kids));
  }));
}

function home(message) {
  const now = next();
  enter(now < 0 ? 4 : now);
  let was;
  paint = () => {
    const f = foe(), i = next(), un = unwatched(f), j = settled(f), again = !!card.record.rounds[i];
    // Redrawn only when something changes, so a message from a rival cannot take a button from under a finger.
    const key = JSON.stringify([f.key, f.name, f.arms, f.title, f.card, un, me, pickDay(), foes().map((x) => unwatched(x).length)]);
    if (key === was) return;
    was = key;
    if (j && !un.length) return verdict(f, j, message);
    stand(f);
    const play = (cls) => i < 0 ? pickDay() !== day && button(cls, `Play day ${pickDay()}`, () => location.reload()) : act(cls, `${again ? "Resume" : "Start"} round ${i + 1}`, () => again ? desk(i) : intro(i));
    const [title, words] = un.length ? [un.length > 1 ? `${un.length} clashes to watch` : `Round ${un[0] + 1} is ready to watch`, `You and ${f.name} have both played ${un.length > 1 ? "these rounds" : "this round"}.`]
      : i < 0 ? ["Your card is done", `${f.name} has not finished. The rest of the fight appears here when they do.`]
      : card.record.rounds.length ? [`Next: ${nameOf(i)}`, f.room ? `${f.name}: ${f.title.toLowerCase()}.` : f.line]
      : f.room ? [`You face ${f.name}`, `${f.title}.`] : [`${f.name} holds the field`, f.line];
    fill(h("div.lead", message && h("p.word", message), h("h2", title), h("p", words), row(un.length ? act("gold", "Watch", () => replay(f)) : play("gold"), un.length > 0 && play("quiet"), others())), steps(f));
  };
  paint();
  sync().then(() => paint(), console.error);
}

/* ---------- before a round ---------- */

// Says what the round is while its pictures and sound load, so a slow connection costs nobody time.
function intro(i) {
  const p = puzzles[i], round = roundOf(i), my = enter(i);
  field.cheer(0.5);
  sound.play("horn");
  const go = act("gold", "Loading", () => { round.start?.(); desk(i); }), note = h("p.note", { role: "status" }), rival = h("p.note");
  go.disabled = true;
  fill(h("div.lead", h("p.word", `Round ${i + 1} of 5`), h("h2", round.name), h("p", round.rule), row(go, button("quiet", "Not yet", () => home())), note, rival));
  paint = () => { const f = foe(); stand(f); rival.textContent = f.room && f.card[i] ? `${f.name} has finished this round.` : ""; };
  paint();
  const ready = (label) => { go.disabled = false; go.textContent = label; if (my === turn) focusMain(); };
  const warm = () => {
    note.textContent = "";
    const slow = setTimeout(ready, 10000, "Start anyway");
    // The short wait keeps a double press on the button before from starting the clock too.
    Promise.all([new Promise((r) => setTimeout(r, 500)), round.warm?.(p)].flat())
      .then(() => ready(round.framed ? "Open the game" : "Start the clock"), () => { ready("Start anyway"); note.replaceChildren("Part of this round did not load. ", button("quiet", "Retry", warm)); })
      .finally(() => clearTimeout(slow));
  };
  warm();
}

/* ---------- playing a round ---------- */

function desk(i) {
  if (!card.record.rounds.length && pickDay() !== day) return location.reload();
  turn++;
  const p = puzzles[i], round = roundOf(i), before = over(card.record.rounds[i]), r = card.record.rounds[i] ||= { t0: Date.now(), moves: [], log: [] };
  const time = h("b.time", { role: "timer" }), them = h("span.them"), arena = h(`div.arena.${p.m}`), dock = h("footer.dock", { hidden: true });
  const el = h(`main.desk${round.framed && !before ? ".framed" : ""}`,
    h("header.bar", button("chip", "Leave", () => home(), { title: "Your clock keeps running" }), h("p.title", h("strong", round.name), h("span", `Round ${i + 1} of 5`)), time, them, button("chip", "Rule", () => dialog(round.name, [h("p", round.rule)]))), arena, dock);
  document.body.dataset.hour = i;
  app.replaceChildren(el);
  field.stop();
  scrollTo(0, 0);
  keep();
  if (!before) duel.publish();
  const tick = () => {
    if (!time.isConnected) return clearInterval(timer);
    time.textContent = round.framed ? "" : clock(r.ms ?? Date.now() - r.t0);
  };
  const timer = setInterval(tick, 500);
  tick();
  paint = () => { const f = foe(); them.replaceChildren(badge(f.arms, [], 26), h("span", !f.room ? f.name : f.card[i] ? `${f.name} has finished` : `${f.name}: ${f.title.toLowerCase()}`)); };
  paint();

  const ctx = {
    moves: r.moves,
    // `text` and `mark` are what your rival sees of this try once you have both finished.
    move(m, text, mark) {
      r.moves.push(m);
      (r.log ||= []).push([Date.now() - r.t0, text, mark]);
      keep();
      sound.play(/^g+$/.test(mark) ? "good" : /[gn]/.test(mark) ? "near" : mark === "s" ? "step" : "miss");
    },
    finish(score, ms) {
      const fresh = !over(r);
      if (fresh) {
        r.score = score;
        r.ms = Math.round(ms ?? Date.now() - r.t0);
        keep();
        duel.publish();
        meet(i).catch(console.error);
      }
      if (!arena.isConnected) return;
      el.classList.remove("framed");
      el.classList.add("over");
      tick();
      const said = tell(i, [score, r.ms, r.log]), answer = !score && !round.tell && `The answer was ${round.reveal(p)}.`;
      const on = act("gold", "To the clash", async () => {
        await sync().catch(console.error);
        const f = foe();
        if (!on.isConnected) return;
        if (f.room || f.card[i]) clash(f, i); else on.textContent = "No connection. Try again";
      });
      dock.hidden = false;
      dock.replaceChildren(h("p", h("strong", said), answer && h("span", answer)),
        before ? button("gold", "Back to the field", () => home()) : on);
      live.textContent = `Round over. ${said}. ${answer || ""}`;
      if (fresh) dock.querySelector("button").focus({ preventScroll: true });
    },
  };
  const start = async () => {
    arena.replaceChildren();
    try { await round.play(arena, p, ctx); } catch (e) {
      console.error(e);
      arena.replaceChildren(h("p.note", "This round did not load. Check your connection."), button("gold", "Retry", start));
    }
  };
  start();
}

/* ---------- the clash ---------- */

// Both players' tries, side by side. `show` brings them in as they happened, sped up to a couple of seconds.
function plays(f, i) {
  const sides = [[me.name || "You", me.arms, mine()[i]], [f.name, f.arms, f.card[i]]], end = Math.max(1, ...sides.flatMap(([, , r]) => r[2].map((l) => l[0]))), late = [];
  const line = ([ms, text, marks]) => {
    const li = marks.length > 1 ? h("li.word", [...marks].map((m, k) => h(`i.${m}`, [...text][k] || ""))) : h(`li.${marks || "m"}`, h("span", text));
    late.push([ms / end * 1900 + 250, li]);
    return li;
  };
  const totals = [], el = h("div.plays", sides.map(([who, arms, r], k) => h(`div.${k ? "theirs" : "mine"}`, h("h3", badge(arms, [], 28), h("span", who)), h("ol", r[2].filter((l) => l[1] !== tell(i, r)).map(line)),
    totals[k] = h("p.total", h("strong", tell(i, r)), r[1] > 0 && h("span", clock(r[1]))))));
  return { el, async show(alive) {
    if (calm) return;
    el.classList.add("coming");
    for (const [ms, li] of late) setTimeout(() => { if (alive()) { li.classList.add("in"); sound.play("step"); } }, ms);
    await wait(2300);
    if (alive()) for (const t of totals) t.classList.add("in");
    await wait(350);
  } };
}
function verdictOn(f, i, w) {
  const a = mine()[i], b = f.card[i], level = a[0] === b[0];
  if (w > 0) return level ? "Level, but you were faster" : "You take the round";
  if (w < 0) return level ? `Level, but ${f.name} was faster` : `${f.name} takes the round`;
  return a[0] ? "Nothing between you" : "You both missed";
}

// Shows one round's clash. In a replay, `then` goes on to the next one.
async function clash(f, i, then) {
  const my = enter(i), alive = () => my === turn;
  stand(f);
  if (!bothIn(f, i)) return early(f, i);
  const w = versus(f)[i], p = plays(f, i), title = h("h2", nameOf(i)), buttons = row(), el = h("div.bout", title, p.el, buttons);
  // Says who won and moves on. Skipping comes here at once; otherwise it waits for the shields to meet.
  const settle = () => {
    watch(f, i);
    showTally(f);
    p.el.classList.remove("coming");
    title.textContent = verdictOn(f, i, w);
    el.classList.add(w > 0 ? "won" : w < 0 ? "lost" : "level");
    live.textContent = `${title.textContent}. ${tell(i, mine()[i])} to ${tell(i, f.card[i])}.`;
    const n = next(), un = unwatched(f);
    buttons.replaceChildren(...then ? [button("quiet", un.length ? "Next" : "Result", then)] : [
      un.length ? act("gold", `Watch round ${un[0] + 1}`, () => replay(f)) : n < 0 ? act("gold", settled(f) ? "See the result" : "Back to the field", () => home()) : act("gold", `Round ${n + 1}`, () => intro(n)),
      n >= 0 && button("quiet", "Rest", () => home())].filter(Boolean));
    measure();
    panel.scrollTop = panel.scrollHeight;
    if (!busy()) buttons.firstChild.focus({ preventScroll: true });
  };
  paint = () => {};
  buttons.append(button("quiet", "Skip", () => { turn++; settle(); stand(f, true); if (then) then(); }));
  panel.replaceChildren(el);
  measure();
  await p.show(alive);
  if (!alive()) return;
  await field.clash(i, w, () => {
    if (!alive()) return;
    settle();
    drawn = "";
    if (field === FLAT) stand(f);
    sound.play("clash");
    if (w) sound.play("crack");
    setTimeout(() => { if (alive()) sound.play(w > 0 ? "cheer" : w < 0 ? "groan" : "step"); }, 260);
  });
  await wait(1200);
  // With reduced motion, or a window open over it, the next one waits for a press.
  if (then && alive() && !calm && !busy()) then();
}
function replay(f) { const [first] = unwatched(f); if (first === undefined) home(); else clash(f, first, () => replay(foe())); }

// You have finished a round that your rival has not.
function early(f, i) {
  const n = next();
  field.cheer(1);
  sound.play("cheer");
  paint = () => { if (bothIn(foe(), i)) clash(foe(), i); };
  fill(h("div.lead", h("p.word", `Round ${i + 1}: ${nameOf(i)}`), h("h2", tell(i, mine()[i])), h("p", `${f.name} has not finished this round yet. You will see the clash when they have.`),
    row(n < 0 ? act("gold", "Back to the field", () => home()) : act("gold", `Round ${n + 1}`, () => intro(n)), act("quiet", `Fight ${champion.name} meanwhile`, () => { face("champion"); replay(champion); }))));
}

/* ---------- the end of the day ---------- */

const headline = (f, j) => `${j.winner > 0 ? `You beat ${f.name}` : j.winner < 0 ? `${f.name} beats you` : `You and ${f.name} draw`} ${Math.max(j.won, j.lost)}–${Math.min(j.won, j.lost)}`;
const REASON = { points: "Level on rounds, so total points decide it.", time: "Level on rounds and points, so the faster time wins.", level: "Level on rounds, points and time." };

function verdict(f, j, message) {
  const fresh = !watched(f).includes("end"), other = foes().find((x) => x.key !== f.key && unwatched(x).length), late = pickDay() !== day;
  enter(4);
  stand(f, true);
  const text = () => { const own = mine(); return [`Gauntle, day ${day}`, headline(f, j).replace("You", "I").replace("beats you", "beat me"), ...own.map((r, i) => `Round ${i + 1}: ${tell(i, r)} to ${tell(i, f.card[i])}`), base].join("\n"); };
  const first = late ? button("gold", `Play day ${pickDay()}`, () => location.reload()) : other && act("gold", `Watch your fight with ${other.name}`, () => { face(other.key); replay(other); });
  fill(h(`div.lead.${j.winner > 0 ? "won" : j.winner < 0 ? "lost" : "level"}`, message && h("p.word", message), h("h2", headline(f, j)), h("p", REASON[j.by] || `${championOf(day + 1).name} holds the field tomorrow.`),
    row(first, sendButton("Share result", text, first ? "quiet" : "gold"), field !== FLAT && sayButton("Share picture", () => sendPicture(f, j)), others())), steps(f));
  if (fresh) {
    watch(f, "end");
    sound.play(j.winner > 0 ? "win" : j.winner < 0 ? "lose" : "horn");
    if (j.winner > 0) sound.play("cheer");
    live.textContent = headline(f, j);
  }
  field.finale(j.winner, !fresh);
  const key = () => JSON.stringify([foe().key, foe().name, foe().arms, me, foes().map((x) => unwatched(x).length), rivals().length, pickDay()]), was = key();
  paint = () => { if (key() !== was) home(); };
}

async function sendPicture(f, j) {
  const W = 1200, H = 1000, canvas = field.picture(W, H, { top: 150, bottom: 250 }), g = canvas.getContext("2d");
  const say = (text, x, y, size, align, color, most = 1110) => { g.font = `700 ${size}px "Grenze Gotisch", serif`; g.textAlign = align; g.fillStyle = color; g.fillText(text, x, y, most); };
  const [a, b] = [me.name || "You", f.name];
  g.shadowColor = "rgba(8,10,40,.6)";
  g.shadowBlur = 16;
  say(j.winner > 0 ? `${a} beat${me.name ? "s" : ""} ${b}` : j.winner < 0 ? `${b} beats ${me.name || "me"}` : `${a} and ${b} draw`, W / 2, 104, 92, "center", "#fff");
  say(`Gauntle, day ${day}`, W / 2, 162, 44, "center", "#fff");
  g.shadowBlur = 0;
  g.fillStyle = "#1b1d3f";
  g.fillRect(0, H - 150, W, 150);
  say(a, 44, H - 62, 68, "left", "#fff", 440);
  say(b, W - 44, H - 62, 68, "right", "#fff", 440);
  say(`${j.won}–${j.lost}`, W / 2, H - 56, 100, "center", "#f6bb16");
  say(base.replace(/^https?:\/\/|\/$/g, ""), W / 2, H - 18, 26, "center", "#c9d0ff");
  const blob = new Promise((ok) => canvas.toBlob(ok, "image/png")), file = `gauntle-day-${day}.png`;
  if (touch) {
    const files = [new File([await blob], file, { type: "image/png" })];
    if (navigator.canShare?.({ files })) try { await navigator.share({ files }); return "Sent"; } catch (e) { if (e.name === "AbortError") return ""; }
  }
  if (await copyImage(blob)) return "Picture copied";
  const save = h("a", { href: URL.createObjectURL(await blob), download: file });
  save.click();
  setTimeout(() => URL.revokeObjectURL(save.href), 10000);
  return "Picture saved";
}

/* ---------- start ---------- */

function invited() {
  const code = location.hash && duel.cleanCode(location.hash);
  if (!code) return false;
  history.replaceState(null, "", location.pathname + location.search);
  duel.join(code);
  face(code);
  home("You have picked up the gauntlet. Your rival appears in a moment.");
  if (!me.name) mePlate.click();
  return true;
}
// Another tab may have played on. The saved card is the truth.
async function refresh() {
  const saved = load(`day:${day}`, { rounds: [] });
  if (!puzzles || JSON.stringify(saved.rounds) === JSON.stringify(card.record.rounds)) return;
  card.record = saved;
  home();
}

async function boot() {
  try { await open(); } catch (e) {
    console.error(e);
    return app.replaceChildren(h("main.lost", h("h1", "Gauntle"), h("p", "Today's card did not load. Check your connection, then try again."), button("gold", "Retry", boot)));
  }
  connect(() => { paint(); busy()?.refresh?.(); });
  invited() || home();
  // The field is the heaviest part, so the page can be used before it arrives.
  try {
    const { world } = await import("./world.js"), made = world(document.getElementById("field"));
    made.onsky = ([high, low]) => { document.body.style.setProperty("--sky", high); document.body.style.setProperty("--low", low); };
    field = made;
    drawn = "";
    field.hour(+document.body.dataset.hour, true);
    document.body.classList.add("lit");
    shields.replaceChildren();
    measure();
    if (page.isConnected) { field.start(); stand(foe(), true); const j = settled(foe()); if (j && !unwatched(foe()).length && !panel.querySelector(".bout")) verdict(foe(), j); }
  } catch (e) { console.error(e); }
}
const tick = () => {
  if (puzzles && page.isConnected && pickDay() !== day) { if (!card.record.rounds.length) return location.reload(); if (done(card.record)) paint(); }
  const s = Math.max(0, startOf(dayNumber() + 1) - Date.now());
  reset.textContent = `${Math.floor(s / 36e5)}:${clock(s % 36e5).padStart(5, "0")}`;
};
setInterval(tick, 1000);
tick();
addEventListener("storage", (e) => { if (e.key === `gauntle:day:${day}`) refresh(); });
addEventListener("resize", measure);
addEventListener("hashchange", () => puzzles && invited());
// A page left open overnight moves on to the new day, unless a card is half played.
document.addEventListener("visibilitychange", () => {
  if (document.hidden || !puzzles) return;
  refresh();
  if (pickDay() !== day && !(card.record.rounds.length && !done(card.record))) location.reload();
});
boot();
