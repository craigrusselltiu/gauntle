// Four by Four (find the groups) and In Order (put events in date order).
import { h, shake } from "../ui.js";

export const grid = {
  name: "Four by Four",
  rule: "Sort sixteen tiles into four groups of four. Each mistake costs ten points, and the fourth one ends the round. If that happens, each group you found is worth 15.",
  reveal: (p) => p.g.map((g) => g.t).join(", "),
  tell: (score) => score < 60 ? `${score / 15} of 4 groups` : score === 100 ? "No mistakes" : `${(100 - score) / 10} ${score === 90 ? "mistake" : "mistakes"}`,
  play(root, p, ctx) {
    const group = (w) => p.g.findIndex((g) => g.w.includes(w));
    const solved = h("div.solved"), tiles = h("div.words"), note = h("p.note", { role: "status" }), lives = h("p.left");
    const send = h("button.gold", { type: "button", onclick: submit }, "Submit"), clear = h("button.quiet", { type: "button", onclick: () => { picked = []; draw(); } }, "Clear");
    const row = h("div.row", send, clear);
    let picked = [];
    root.append(solved, tiles, note, row, lives);
    const band = (g, missed) => h(`div.group${missed ? ".missed" : ""}`, h("strong", p.g[g].t), h("span", p.g[g].w.join(", ")));
    const buttons = p.w.map((w) => h("button", { type: "button", style: `--fit:${Math.min(1, 8 / Math.max(...w.split(" ").map((x) => x.length)))}`, onclick: () => {
      note.textContent = "";
      if (picked.includes(w)) picked = picked.filter((x) => x !== w);
      else if (picked.length < 4) picked.push(w);
      draw();
    } }, w));
    tiles.append(...buttons);
    function draw() {
      const found = ctx.moves.filter((m) => m.every((w) => group(w) === group(m[0]))).map((m) => group(m[0])), wrong = ctx.moves.length - found.length;
      const over = wrong >= 4 || found.length === 4;
      solved.replaceChildren(...found.map((g) => band(g)), ...(over ? [0, 1, 2, 3].filter((g) => !found.includes(g)).map((g) => band(g, true)) : []));
      if (over) {
        for (const el of [tiles, note, row, lives]) el.remove();
        return ctx.finish(found.length === 4 ? 100 - wrong * 10 : found.length * 15);
      }
      p.w.forEach((w, i) => found.includes(group(w)) ? buttons[i].remove() : buttons[i].setAttribute("aria-pressed", String(picked.includes(w))));
      send.disabled = picked.length < 4;
      clear.disabled = !picked.length;
      lives.textContent = `${4 - wrong} ${wrong === 3 ? "mistake" : "mistakes"} left`;
    }
    function submit() {
      const key = [...picked].sort().join();
      if (ctx.moves.some((m) => [...m].sort().join() === key)) { note.textContent = "Already tried"; return shake(tiles); }
      const best = Math.max(...[0, 1, 2, 3].map((g) => picked.filter((w) => group(w) === g).length));
      ctx.move([...picked], best === 4 ? p.g[group(picked[0])].t : "Not a group", best === 4 ? "g" : best === 3 ? "n" : "m");
      if (best === 4) picked = [];
      else { note.textContent = best === 3 ? "One away" : "Not a group"; shake(tiles); }
      draw();
    }
    draw();
  },
};

const span = (y) => y < 0 ? `${-y} BC` : String(y);
export const order = {
  name: "In Order",
  rule: "Put seven events in order, with the earliest at the top. Drag them or use the arrows. You submit once, and score for every pair that is the right way round.",
  reveal: () => "",
  tell: (score, log) => log?.[0]?.[1] || `${Math.round((score / 200 + 0.5) * 21)} of 21 pairs in order`,
  play(root, p, ctx) {
    let now = p.e.map((_, i) => i);
    const pairs = (list) => list.reduce((n, a, i) => n + list.slice(i + 1).filter((b) => p.e[a][0] < p.e[b][0]).length, 0);
    const ol = h("ol.events");
    const send = h("button.gold", { type: "button", onclick: () => { const n = pairs(now); ctx.move(now, `${n} of 21 pairs in order`, n > 17 ? "g" : n > 13 ? "n" : "m"); end(); } }, "Lock it in");
    root.append(ol, send);
    const swap = (i, j) => {
      [now[i], now[j]] = [now[j], now[i]];
      draw();
      const [up, down] = ol.children[j].querySelectorAll("button");
      (j < i && !up.disabled || down.disabled ? up : down).focus();
    };
    function draw() {
      ol.replaceChildren(...now.map((e, i) => h("li", { onpointerdown: drag },
        h("span", p.e[e][1]),
        h("button", { type: "button", "aria-label": `Move earlier: ${p.e[e][1]}`, disabled: i === 0, onclick: () => swap(i, i - 1) }, "↑"),
        h("button", { type: "button", "aria-label": `Move later: ${p.e[e][1]}`, disabled: i === now.length - 1, onclick: () => swap(i, i + 1) }, "↓"))));
    }
    function drag(e) {
      if (e.target.tagName === "BUTTON" || e.button) return;
      e.preventDefault();
      const el = e.currentTarget;
      el.classList.add("held");
      const move = (m) => {
        const rows = [...ol.children], i = rows.indexOf(el), box = (li) => li.getBoundingClientRect();
        const y = Math.max(box(rows[0]).top, Math.min(m.clientY, box(rows.at(-1)).bottom - 1));
        const to = rows.findIndex((li) => y >= box(li).top && y < box(li).bottom);
        if (to < 0 || to === i) return;
        now.splice(to, 0, now.splice(i, 1)[0]);
        ol.insertBefore(el, to > i ? rows[to].nextSibling : rows[to]);
      };
      const drop = () => {
        removeEventListener("pointermove", move);
        removeEventListener("pointerup", drop);
        removeEventListener("pointercancel", drop);
        draw();
      };
      addEventListener("pointermove", move);
      addEventListener("pointerup", drop);
      addEventListener("pointercancel", drop);
    }
    function end() {
      const mine = ctx.moves[0], right = [...mine].sort((a, b) => p.e[a][0] - p.e[b][0]);
      send.remove();
      ol.className = "events done";
      ol.replaceChildren(...right.map((e, i) => h(`li.${mine[i] === e ? "good" : "miss"}`, h("b", span(p.e[e][0])), h("span", p.e[e][1]), mine[i] === e ? "" : h("i", `you had it ${mine.indexOf(e) + 1}`))));
      ctx.finish(Math.round(Math.max(0, pairs(mine) / 21 - 0.5) * 200));
    }
    if (ctx.moves.length) end(); else draw();
  },
};
