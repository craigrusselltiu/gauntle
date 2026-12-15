// Rounds where you name something from clues, picking from a list.
import { h, heading, image, km, list, picker, tryScore } from "../ui.js";

// Runs the shared part: guesses, skips, the score and replaying saved moves.
// `draw(moves, over)` shows the clues; `row(guess)` is how a guess is listed.
function clues({ root, ctx, answer, tries, names, also, placeholder, draw, row, skip = true, icon, below }) {
  const log = h("ul.guesses"), left = h("p.left", { role: "status" });
  const form = picker({ names, also, placeholder, icon, onpick: (n) => { ctx.move(n); step(); }, onskip: skip && (() => { ctx.move(null); step(); }) });
  root.append(...[form, left, below || log].filter(Boolean));
  let seen = 0;
  function step() {
    for (; seen < ctx.moves.length; seen++) {
      const g = ctx.moves[seen];
      if (g) form.use(g);
      log.prepend(row(g));
    }
    const won = ctx.moves.includes(answer), over = won || ctx.moves.length >= tries, n = tries - ctx.moves.length;
    draw(ctx.moves, over);
    left.textContent = `${n} ${n === 1 ? "try" : "tries"} left`;
    if (!over) return form.focusInput();
    form.remove();
    left.remove();
    ctx.finish(won ? tryScore(ctx.moves.length, tries) : 0);
  }
  step();
}
// A picture that fails tries again by itself, because the clock is running.
const again = (e) => setTimeout((img) => { img.src = img.src; }, 2000, e.target);
const plainRow = (answer) => (g) => h(`li${g === answer ? ".good" : ".miss"}`, g || "Skipped");

const champIcon = (id) => `https://ddragon.leagueoflegends.com/cdn/16.24.1/img/champion/${id}.png`;
export const champ = {
  name: "Champion",
  rule: "Name the League of Legends champion in eight tries. Each guess is compared with the answer. Green matches, amber partly matches, and an arrow says the answer came out later (↑) or earlier (↓).",
  reveal: (p) => p.a,
  warm: () => list("champs"),
  async play(root, p, ctx) {
    const all = await list("champs"), by = Object.fromEntries(all.map((c) => [c.name, c])), goal = by[p.a];
    const cols = [["Gender", "gender"], ["Lane", "pos"], ["Species", "species"], ["Resource", "resource"], ["Range", "range"], ["Region", "region"], ["Year", "year"]];
    const cell = (c, [label, k]) => {
      const a = [c[k]].flat(), b = [goal[k]].flat(), shared = a.filter((x) => b.includes(x)).length;
      const mark = shared === a.length && a.length === b.length ? "good" : shared || k === "range" && (c[k] === "Both" || goal[k] === "Both") ? "near" : "miss";
      const later = goal.year > c.year, arrow = k === "year" && mark === "miss" ? later ? " ↑" : " ↓" : "";
      const said = mark === "good" ? "match" : mark === "near" ? "part match" : arrow ? later ? "answer is later" : "answer is earlier" : "no match";
      return h(`td.${mark}`, { "data-label": label, "aria-label": `${label} ${a.join(", ")}: ${said}` }, a.join(", ") + arrow);
    };
    const body = h("tbody"), table = h("div.scroll", { hidden: true, tabindex: "0", role: "region", "aria-label": "Your guesses" }, h("table.champs", h("thead", h("tr", h("th", "Champion"), cols.map(([l]) => h("th", l)))), body));
    clues({
      root, ctx, answer: p.a, tries: 8, names: all.map((c) => c.name), placeholder: "Type a champion", icon: (n) => champIcon(by[n].id), skip: false, below: table,
      row(g) {
        table.hidden = false;
        body.prepend(h("tr", h("th", { scope: "row" }, h("img", { src: champIcon(by[g].id), alt: "", width: 40, height: 40 }), h("span", g)), cols.map((c) => cell(by[g], c))));
        return "";
      },
      draw() {},
    });
  },
};

const SPRITES = "https://cdn.jsdelivr.net/gh/PokeAPI/sprites@d7b009d97244ac1454f6ef44ed808ad5b9f8edab/sprites/pokemon/other/official-artwork";
const cap = (s) => s[0].toUpperCase() + s.slice(1);
export const poke = {
  name: "Silhouette",
  rule: "Name the Pokemon from its shadow in six tries. Each miss or skip gives a hint: generation, then type, then the first letter.",
  reveal: (p) => p.a,
  warm: (p) => [image(`${SPRITES}/${p.id}.png`), list("pokemon")],
  async play(root, p, ctx) {
    const all = await list("pokemon");
    const img = h("img", { src: `${SPRITES}/${p.id}.png`, alt: "A Pokemon in silhouette", draggable: "false", onerror: again }), hints = h("p.hints", { role: "status" });
    const open = [`Generation ${p.gen}`, `${p.types.map(cap).join(" and ")} type`, `Starts with ${p.a[0]}`];
    root.append(h("div.shadow", img), hints);
    clues({
      root, ctx, answer: p.a, tries: 6, names: all.map((x) => x[0]), placeholder: "Type a Pokemon", row: plainRow(p.a),
      draw(moves, over) {
        img.classList.toggle("lit", over);
        hints.replaceChildren(...(over ? [] : open.slice(0, moves.length).map((t) => h("span", t))));
      },
    });
  },
};

// Screenshot rounds: five pictures, hardest first, then a written hint.
const shots = (file, placeholder) => async function play(root, p, ctx) {
  const names = await list(file);
  const img = h("img", { alt: "Picture to identify", onerror: again }), strip = h("div.strip"), hint = h("p.hints", { role: "status" });
  root.append(h("div.screen", img), strip, hint);
  const credit = p.url && h("p.credit", h("a", { href: p.url, target: "_blank", rel: "noopener" }, "Stills from TVmaze"));
  const look = (i) => { img.src = p.shots[i]; [...strip.children].forEach((b, j) => b.setAttribute("aria-pressed", String(i === j))); };
  clues({
    root, ctx, answer: p.a, tries: p.shots.length + 1, names, placeholder, row: plainRow(p.a),
    draw(moves, over) {
      const open = over ? p.shots.length : moves.length + 1;
      strip.replaceChildren(...p.shots.map((src, i) => h("button", { type: "button", disabled: i >= open, onclick: () => look(i), "aria-label": `Picture ${i + 1}` }, String(i + 1))));
      look(Math.min(moves.length, p.shots.length - 1));
      hint.replaceChildren(...(over || moves.length >= p.shots.length ? [h("span", p.hint)] : []));
      if (over && credit) root.append(credit);
    },
  });
};
export const game = {
  name: "Screenshot",
  rule: "Name the video game. Five screenshots, from tricky to telling, then a written hint. Every wrong guess or skip opens the next one.",
  reveal: (p) => p.a, warm: (p) => [...p.shots.map((s) => image(s)), list("games")], play: shots("games", "Type a game"),
};
export const show = {
  name: "Episode Still",
  rule: "Name the TV show. Five stills, from tricky to telling, then a written hint. Every wrong guess or skip opens the next one.",
  reveal: (p) => p.a, warm: (p) => [...p.shots.map((s) => image(s)), list("shows")], play: shots("shows", "Type a show"),
};

export const cast = {
  name: "Cast List",
  rule: "Name the film from its cast. The smaller names come first. Every wrong guess or skip adds the next one, and the director comes last.",
  reveal: (p) => p.a,
  warm: () => list("films"),
  async play(root, p, ctx) {
    const names = await list("films"), bill = h("ol.bill", { role: "status" }), hint = h("p.hints", { role: "status" });
    root.append(bill, hint);
    clues({
      root, ctx, answer: p.a, tries: p.cast.length + 1, names, placeholder: "Type a film", row: plainRow(p.a),
      draw(moves, over) {
        bill.replaceChildren(...p.cast.map((c, i) => over || i <= moves.length ? h("li", c) : h("li.shut", { "aria-hidden": "true" }, " ")));
        hint.replaceChildren(...(over || moves.length >= p.cast.length ? [h("span", p.hint)] : []));
      },
    });
  },
};

const SVG = "http://www.w3.org/2000/svg";
const WAYS = { N: "north", NE: "north-east", E: "east", SE: "south-east", S: "south", SW: "south-west", W: "west", NW: "north-west" };
export const shape = {
  name: "Borders",
  rule: "Name the country from its outline in six tries. North is up. Each miss tells you how far away the answer is, and which way.",
  reveal: (p) => p.a,
  warm: () => list("countries"),
  async play(root, p, ctx) {
    const all = await list("countries"), at = Object.fromEntries(all.map(([n, ...xy]) => [n, xy])), goal = at[p.a];
    const svg = document.createElementNS(SVG, "svg"), path = document.createElementNS(SVG, "path");
    svg.setAttribute("viewBox", "0 0 320 320");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", "Outline of a country");
    path.setAttribute("d", p.d);
    svg.append(path);
    root.append(h("div.outline", svg));
    clues({
      root, ctx, answer: p.a, tries: 6, names: all.map((c) => c[0]), also: Object.fromEntries(all.map((c) => [c[0], c[3]])), placeholder: "Type a country", skip: false, draw() {},
      row: (g) => g === p.a ? h("li.good", g)
        : h("li.miss", g, h("span", `${(Math.round(km(at[g], goal) / 10) * 10).toLocaleString("en")} km ${WAYS[heading(at[g], goal)]}`)),
    });
  },
};
