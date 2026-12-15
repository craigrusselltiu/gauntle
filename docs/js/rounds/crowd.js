// Round two. Both versions use seven prompts with ranked answers: Rare Catch pays for the answer
// nobody thinks of, Crowd Pleaser for the one everybody does.
import { h, shake } from "../ui.js";
import { match } from "../text.js";

const SECONDS = 25;
const ZONES = [[0.15, "Sunlight", 10], [0.4, "Twilight", 30], [0.65, "Midnight", 60], [0.88, "Abyss", 85], [2, "Trench", 100]];
const zone = (i, n) => ZONES.find(([to]) => (i + 0.5) / n < to);
const top = (i) => i < 5 ? [100, 85, 70, 55, 45][i] : i < 8 ? 30 : i < 12 ? 20 : 10;
const title = (s) => s.replace(/(^|[ (-])([a-z])(?!(f|he|nd|n|o)?( |$))/g, (_, a, b) => a + b.toUpperCase()).replace(/^./, (c) => c.toUpperCase());

function round(rare) {
  const worth = (i, n) => i < 0 ? 0 : rare ? zone(i, n)[2] : top(i);
  // Moves: { t } when a prompt is shown, then { i, ms } when it is settled (i is -1 for a miss).
  return function play(root, p, ctx) {
    const panel = h("div.crowd"), track = h("ol.track");
    root.append(track, panel);
    let tick = 0;
    const settled = () => ctx.moves.filter((m) => "i" in m);
    const drawTrack = (now) => track.replaceChildren(...p.p.map((q, k) => {
      const m = settled()[k];
      return h(`li${m ? m.i < 0 ? ".zero" : ".done" : k === now ? ".now" : ""}`, m ? String(worth(m.i, q.a.length)) : String(k + 1));
    }));

    function ask(k) {
      const q = p.p[k], last = ctx.moves.at(-1);
      let shown = last?.t;
      if (!shown) { shown = Date.now(); ctx.move({ t: shown }); }
      drawTrack(k);
      const input = h("input", { type: "text", autocomplete: "off", autocapitalize: "off", spellcheck: "false", "aria-label": q.q, enterkeyhint: "go" });
      const note = h("p.note", { role: "status" }), bar = h("i"), left = h("b");
      const settle = (i, late) => {
        clearInterval(tick);
        ctx.move({ i, ms: Math.min(SECONDS * 1000, Date.now() - shown) });
        show(k, late);
      };
      const form = h("form.picker", { onsubmit: (e) => {
        e.preventDefault();
        const typed = input.value.trim();
        if (!typed) return;
        const i = match(typed, q.a);
        if (i >= 0) return settle(i);
        note.textContent = `"${typed}" is not on the list. Try another.`;
        input.value = "";
        input.focus({ preventScroll: true });
        shake(form);
      } }, h("div.field", input), h("button.solid", { type: "submit" }, "Answer"), h("button.plain", { type: "button", onclick: () => settle(-1) }, "Pass"));
      panel.replaceChildren(h("h3.prompt", q.q), h("div.fuse", h("span", bar), left), form, note);
      input.focus({ preventScroll: true });
      const step = () => {
        const ms = SECONDS * 1000 - (Date.now() - shown);
        if (!panel.isConnected) return clearInterval(tick);
        if (ms <= 0) return settle(-1, true);
        bar.style.transform = `scaleX(${ms / SECONDS / 1000})`;
        left.parentNode.classList.toggle("low", ms < 6000);
        left.textContent = Math.ceil(ms / 1000);
      };
      tick = setInterval(step, 200);
      step();
    }

    function show(k, late) {
      const q = p.p[k], n = q.a.length, { i } = settled()[k], end = k === p.p.length - 1;
      drawTrack(k);
      const best = rare ? q.a.slice(-4).reverse() : q.a.slice(0, 5);
      const next = h("button.solid", { type: "button", onclick: () => end ? done() : ask(k + 1) }, end ? "Finish round" : "Next prompt");
      panel.replaceChildren(
        h("h3.prompt", q.q),
        h("p.catch", h("strong", i < 0 ? "0" : `+${worth(i, n)}`), h("span", i < 0 ? "No answer" : `${title(q.a[i][0])}: ${rare ? `${zone(i, n)[1]}, ` : ""}number ${i + 1} of ${n}`)),
        rare ? h("div.depth", ZONES.map(([, name, pts]) => h(`div${i >= 0 && zone(i, n)[1] === name ? ".here" : ""}`, h("span", name), h("b", String(pts))))) : "",
        h("p.best", h("strong", rare ? "Deepest: " : "Top answers: "), best.map((a) => title(a[0])).join(", ")),
        next);
      // Someone still typing at the buzzer should not press the button by accident.
      setTimeout(() => next.focus({ preventScroll: true }), late ? 800 : 0);
    }

    function done() {
      const all = settled();
      drawTrack(-1);
      panel.replaceChildren(h("ul.recap", all.map((m, k) => h("li", h("b", String(worth(m.i, p.p[k].a.length))), h("span", p.p[k].q), h("i", m.i < 0 ? "No answer" : title(p.p[k].a[m.i][0]))))));
      ctx.finish(Math.round(all.reduce((s, m, k) => s + worth(m.i, p.p[k].a.length), 0) / p.p.length), all.reduce((s, m) => s + m.ms, 0));
    }

    const n = settled().length;
    if (n === p.p.length) done();
    else if (n && "i" in ctx.moves.at(-1)) show(n - 1);
    else ask(n);
  };
}

export const rare = {
  name: "Rare Catch",
  rule: `Seven prompts, ${SECONDS} seconds each, one answer per prompt. It has to be right, and the more obscure it is, the deeper it goes: Sunlight 10, Twilight 30, Midnight 60, Abyss 85, Trench 100. Wrong answers cost only time.`,
  reveal: () => "", ownClock: true, play: round(true),
};
export const common = {
  name: "Crowd Pleaser",
  rule: `Seven prompts, ${SECONDS} seconds each, one answer per prompt. Say what everyone else would say. The most obvious answer is worth 100, the second 85, and it falls from there. Wrong answers cost only time.`,
  reveal: () => "", ownClock: true, play: round(false),
};
