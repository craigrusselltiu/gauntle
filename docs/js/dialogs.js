// The windows that open over the field: rules, record, your shield and your opponents.
import { copy, h, sendButton } from "./ui.js";
import { mine as myRecord, series } from "./history.js";
import { badge, COLOURS, EMBLEMS, HELMS, PATTERNS, random } from "./arms.js";
import { LADDER } from "./champions.js";
import { champion, day, face, foe, foes, link, me, setMe, settled, unwatched } from "./day.js";
import * as duel from "./duel.js";

export const button = (cls, label, onclick, more) => h(`button.${cls}`, { type: "button", onclick, ...more }, label);

export function dialog(title, kids, closed) {
  const d = h("dialog", { onclick: (e) => { if (e.target === d) d.close(); }, onclose: () => { d.remove(); closed?.(); } },
    h("div.sheet", h("header", h("h2", title), button("chip", "Close", () => d.close())), kids));
  document.body.append(d);
  d.showModal();
  return d;
}

export const rules = () => dialog("How it works", [
  h("p", "Five rounds a day, one attempt at each. Everyone plays the same card, and a new one starts at midnight where you are."),
  h("p", "After each round the knights clash. The better result wins, and the loser loses that piece of their shield. If you are level, the faster player wins. Most rounds won wins the day."),
  h("ol.plain", [["Five Letters", "The day's Wordle answer."], ["Krillion or Noillirk", "The day's game from Crowdict."], ["Video games", "A champion, a Pokemon, a recipe or a screenshot."], ["Song", "Name it from a tenth of a second."], ["Tiebreaker", "One of seven puzzles."]].map(([a, b]) => h("li", h("b", `${a}. `), b))),
  h("p", "Your clock starts when you press start, and leaving or refreshing does not stop it. Your opponent's result stays hidden until you have finished the same round."),
  h("p", "A different champion holds the field each day of the week. The computer plays them, and they get harder from Monday to Sunday."),
  h("p.note", "A fan-made game. Not affiliated with the games, shows, films or artists it features. ", h("a", { href: "https://github.com/craigrusselltiu/gauntle", target: "_blank", rel: "noopener" }, "Source and credits")),
]);

export function record() {
  const m = myRecord(day, unwatched(champion).length), fact = (label, v) => h("div", h("dt", label), h("dd", String(v)));
  dialog("Your record", [
    m.played ? h("dl.facts", fact("Day streak", m.streak), fact("Cards finished", m.played), fact("Champions beaten", m.fought ? `${m.beaten} of ${m.fought}` : 0)) : h("p", "Finish a card and your streak starts here. It is kept in this browser."),
    m.played ? h("ol.days", { "aria-label": "The last fourteen days" }, Array.from({ length: 14 }, (_, k) => {
      const n = Math.max(1, day - 13) + k, w = m.days[n], [cls, said] = w === undefined ? ["", "no card"] : w === null ? [".in", "played"] : w > 0 ? [".won", "won"] : w < 0 ? [".lost", "lost"] : [".in", "drawn"];
      return h(`li${cls}`, { title: `Day ${n}: ${said}` }, String(n));
    })) : "",
    h("ol.people", LADDER.map((c) => { const v = m.versus[c.weekday]; return h(`li${c.weekday === champion.weekday ? ".now" : ""}`, badge(c.arms, [], 42), h("div", h("strong", c.name), h("span", c.weekday === champion.weekday ? "Holds the field today" : c.on)), h("b", v ? `${v.won}–${v.lost}` : "")); })),
  ]);
}

// `changed` redraws the knights as you choose.
export function shield(changed, closed) {
  const big = h("div.preview"), groups = h("div.choices");
  const input = h("input", { type: "text", maxlength: "16", placeholder: "Your name", "aria-label": "Your name", autocomplete: "nickname", spellcheck: "false", oninput: () => { setMe("name", input.value.trim()); changed(); } });
  input.value = me.name;
  const draw = () => {
    big.replaceChildren(badge(me.arms, [], 104));
    changed();
    const [, a, b, e] = me.arms;
    const choice = (k, label, kid) => (v) => h("button", { type: "button", "data-at": `${k}-${v}`, "aria-pressed": String(me.arms[k] === v), "aria-label": label[v], title: label[v], onclick: () => {
      setMe("arms", me.arms.map((x, i) => i === k ? v : x));
      draw();
      groups.querySelector(`[data-at="${k}-${v}"]`).focus();
    } }, kid(v));
    const swatch = (v) => h("i.swatch", { style: `background:${COLOURS[v][1]}` }), names = COLOURS.map((c) => c[0]);
    const group = (label, count, one) => h("fieldset", h("legend", label), h("div", Array.from({ length: count }, (_, v) => one(v))));
    groups.replaceChildren(
      group("Colour", 8, choice(1, names, swatch)), group("Second colour", 8, choice(2, names, swatch)),
      group("Pattern", PATTERNS.length, choice(0, PATTERNS, (v) => badge([v, a, b, e, 0], [], 36))),
      group("Emblem", EMBLEMS.length - 6, choice(3, EMBLEMS, (v) => badge([9, a, a, v, 0], [], 36))),
      group("Helmet", HELMS.length - 1, choice(4, HELMS, (v) => h("span", HELMS[v]))));
  };
  draw();
  const d = dialog("Your shield", [h("div.who", big, h("div", input, h("div.row", button("gold", "Done", () => d.close()), button("quiet", "Surprise me", () => { setMe("arms", random()); draw(); })))), groups], () => { duel.publish(); closed(); });
  d.classList.add("side");
}

// `go(f)` faces an opponent. `changed` is called when the list of duels changes.
export function opponents(headline, go, changed) {
  const people = h("ol.people"), note = h("p.note", { role: "status" });
  const box = h("input", { type: "text", placeholder: "Paste a link or code", "aria-label": "Duel link or code", autocomplete: "off", autocapitalize: "off", spellcheck: "false" });
  const form = h("form.picker", { onsubmit: (e) => {
    e.preventDefault();
    const code = duel.cleanCode(box.value);
    if (!code) { note.textContent = "That is not a duel code. It has ten letters and numbers."; return; }
    box.value = "";
    duel.join(code);
    face(code);
    note.textContent = "Joined. Your rival appears here in a moment.";
    draw();
  } }, h("div.field", box), h("button.quiet", { type: "submit" }, "Accept"));
  // Leaving takes two presses, because the link is the only way back.
  const leave = (r) => { const b = button("quiet", r.full ? "Remove" : "Leave", () => {
    if (!r.full && !b.dataset.sure) { b.dataset.sure = "1"; b.textContent = "Press again to leave"; return; }
    duel.leave(r.code);
    draw();
    changed();
  }); return b; };
  const draw = () => {
    const now = foe().key, vs = myRecord(day).versus[champion.weekday];
    people.replaceChildren(...foes().map((f) => {
      const v = f.room ? series(f.room) : vs, un = unwatched(f).length, j = settled(f);
      return h(`li${f.key === now ? ".now" : ""}`, badge(f.arms, j && !un ? j.each.flatMap((w, i) => w > 0 ? [i] : []) : [], 46),
        h("div", h("strong", f.name), h("span", un ? "Ready to watch" : j ? headline(f, j) : f.title)),
        h("b", { title: "Days won and lost" }, !un && v && v.won + v.lost ? `${v.won}–${v.lost}` : ""),
        h("div.row", (f.key !== now || un) && button(un ? "gold" : "quiet", un ? "Watch" : "Face them", () => { face(f.key); d.close(); go(f); }), f.room && leave(f.room)));
    }), ...duel.list().filter((r) => !r.rival || r.full).map((r) => h("li.open", h("div", h("strong", r.full ? "That duel is full" : "Waiting for someone"),
      h("span", r.full ? "Two players already hold it. If one of them is you, carry on in the browser you used before." : "Send the link to one person. It works every day from then on.")),
      h("div.row", !r.full && sendButton("Send link", () => link(r), "gold"), leave(r)))));
  };
  const d = dialog("Opponents", [people, h("section.throw", h("h3", "Challenge a friend"), h("p", "Send a link to one person. You then meet on every new card, and it keeps the score."),
    h("div.row", button("gold", "Throw down the gauntlet", async () => { const r = duel.create(); draw(); changed(); note.textContent = await copy(link(r)) ? "Link copied. Send it to one person." : "Your link is ready. Press Send link above."; })), note, form)]);
  draw();
  let was = "";
  // Redrawn only when something changed, so a message cannot take a button from under a finger.
  d.refresh = () => { const key = JSON.stringify(duel.list().map((r) => [r.code, r.rival, r.full, r.days[day]])); if (key !== was) { was = key; draw(); } };
}
