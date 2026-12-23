// Rounds where you name something from clues, picking from a list.
import { h, heading, image, km, ladder, list, picker, tryScore } from "../ui.js";

// Runs the shared part: guesses, skips, the score and replaying saved moves. `view` holds the clues and `draw(moves,
// over)` keeps them up to date. `labels` say what each try gives, and `note(guess)` adds a remark to a wrong one.
function clues({ root, ctx, answer, tries, names, also, placeholder, view, draw, labels, note, skip = true, icon, log = ladder(tries, labels) }) {
  const go = (n) => { ctx.move(n, n || "Skipped", n === answer ? "g" : n ? "m" : "s"); step(); };
  const form = picker({ names, also, placeholder, icon, onpick: go, onskip: skip && (() => go(null)) });
  root.append(...(view ? [h("div.view", view)] : []), h("div.side", form, log));
  function step() {
    const moves = ctx.moves, won = moves.includes(answer), over = won || moves.length >= tries;
    for (const g of moves) if (g) form.use(g);
    log.show(moves.map((g) => [g || "Skipped", g === answer ? "g" : g ? "m" : "s", g && g !== answer && note?.(g)]), over);
    draw?.(moves, over);
    if (!over) return form.focusInput();
    form.remove();
    ctx.finish(won ? tryScore(moves.length, tries) : 0);
  }
  step();
}
// A picture that fails tries again by itself, because the clock is running.
const again = (e) => setTimeout((img) => { img.src = img.src; }, 2000, e.target);

const champIcon = (id) => `https://ddragon.leagueoflegends.com/cdn/16.24.1/img/champion/${id}.png`;
export const champ = {
  name: "Champion", tries: () => 8,
  rule: "Name the League of Legends champion in eight tries. Each guess is compared with the answer. Green matches, amber partly matches, and an arrow says the answer came out later (↑) or earlier (↓).",
  reveal: (p) => p.a,
  warm: () => list("champs"),
  async play(root, p, ctx) {
    const all = await list("champs"), by = Object.fromEntries(all.map((c) => [c.name, c])), goal = by[p.a];
    const cols = [["Gender", "gender"], ["Lane", "pos"], ["Species", "species"], ["Resource", "resource"], ["Range", "range"], ["Region", "region"], ["Year", "year"]];
    const cell = (c, [label, k], i) => {
      const a = [c[k]].flat(), b = [goal[k]].flat(), shared = a.filter((x) => b.includes(x)).length;
      const mark = shared === a.length && a.length === b.length ? "good" : shared || k === "range" && (c[k] === "Both" || goal[k] === "Both") ? "near" : "miss";
      const later = goal.year > c.year, arrow = k === "year" && mark === "miss" ? later ? " \u2191" : " \u2193" : "";
      const said = mark === "good" ? "match" : mark === "near" ? "part match" : arrow ? later ? "answer is later" : "answer is earlier" : "no match";
      return h(`li.${mark}`, { style: `--i:${i}`, "aria-label": `${label} ${a.join(", ")}: ${said}` }, h("small", label), h("span", a.join(", ") + arrow));
    };
    const log = h("ol.champs", { "aria-label": "Your guesses" }), left = h("p.note", { role: "status" });
    let seen = 0;
    log.show = (rows, over) => {
      for (; seen < rows.length; seen++) {
        const c = by[rows[seen][0]];
        log.prepend(h("li", h("p", h("img", { src: champIcon(c.id), alt: "", width: 44, height: 44 }), c.name), h("ul", cols.map((x, i) => cell(c, x, i)))));
      }
      left.textContent = over ? "" : `${8 - seen} ${seen === 7 ? "try" : "tries"} left`;
    };
    root.append(left);
    clues({ root, ctx, answer: p.a, tries: 8, names: all.map((c) => c.name), placeholder: "Type a champion", icon: (n) => champIcon(by[n].id), skip: false, log });
    root.querySelector(".side").insertBefore(left, log);
  },
};

const SPRITES = "https://cdn.jsdelivr.net/gh/PokeAPI/sprites@d7b009d97244ac1454f6ef44ed808ad5b9f8edab/sprites/pokemon/other/official-artwork";
const cap = (s) => s[0].toUpperCase() + s.slice(1);
export const poke = {
  name: "Silhouette", tries: () => 6,
  rule: "Name the Pokemon from its shadow in six tries. Each miss or skip gives a hint: generation, then type, then the first letter.",
  reveal: (p) => p.a,
  warm: (p) => [image(`${SPRITES}/${p.id}.png`), list("pokemon")],
  async play(root, p, ctx) {
    const all = await list("pokemon");
    const img = h("img", { src: `${SPRITES}/${p.id}.png`, alt: "A Pokemon in silhouette", draggable: "false", onerror: again }), hints = h("p.hints", { role: "status" });
    const open = [`Generation ${p.gen}`, `${p.types.map(cap).join(" and ")} type`, `Starts with ${p.a[0]}`];
    clues({
      root, ctx, answer: p.a, tries: 6, names: all.map((x) => x[0]), placeholder: "Type a Pokemon", view: [h("div.shadow", img), hints], labels: ["Shadow only", "Adds the generation", "Adds the type", "Adds the first letter"],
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
  const img = h("img", { alt: "Picture to identify", onerror: again }), strip = h("div.strip"), hint = h("p.hints", { role: "status" }), view = h("div.screen", img, strip);
  const credit = p.url && h("p.credit", h("a", { href: p.url, target: "_blank", rel: "noopener" }, "Stills from TVmaze"));
  const look = (i) => { img.src = p.shots[i]; [...strip.children].forEach((b, j) => b.setAttribute("aria-pressed", String(i === j))); };
  clues({
    root, ctx, answer: p.a, tries: p.shots.length + 1, names, placeholder, view: [view, hint], labels: [...p.shots.map((_, i) => `Picture ${i + 1}`), "A written hint"],
    draw(moves, over) {
      const open = over ? p.shots.length : moves.length + 1;
      strip.replaceChildren(...p.shots.map((src, i) => h("button", { type: "button", disabled: i >= open, onclick: () => look(i), "aria-label": `Picture ${i + 1}` }, String(i + 1))));
      look(Math.min(moves.length, p.shots.length - 1));
      hint.replaceChildren(...(over || moves.length >= p.shots.length ? [h("span", p.hint)] : []));
      if (over && credit) hint.after(credit);
    },
  });
};
export const game = {
  name: "Screenshot", tries: (p) => p.shots.length + 1,
  rule: "Name the video game. Five screenshots, from tricky to telling, then a written hint. Every miss or skip opens the next one.",
  reveal: (p) => p.a, warm: (p) => [...p.shots.map((s) => image(s)), list("games")], play: shots("games", "Type a game"),
};
export const show = {
  name: "Episode Still", tries: (p) => p.shots.length + 1,
  rule: "Name the TV show. Five stills, from tricky to telling, then a written hint. Every miss or skip opens the next one.",
  reveal: (p) => p.a, warm: (p) => [...p.shots.map((s) => image(s)), list("shows")], play: shots("shows", "Type a show"),
};

export const cast = {
  name: "Cast List", tries: (p) => p.cast.length + 1,
  rule: "Name the film from its cast. The smaller names come first. Every wrong guess or skip adds the next one, and the director comes last.",
  reveal: (p) => p.a,
  warm: () => list("films"),
  async play(root, p, ctx) {
    const names = await list("films"), bill = h("ol.bill", { role: "status" }), hint = h("p.hints", { role: "status" });
    clues({
      root, ctx, answer: p.a, tries: p.cast.length + 1, names, placeholder: "Type a film", view: [bill, hint], labels: [...p.cast.map((_, i) => i ? "One more name" : "One name"), "The director"],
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
  name: "Borders", tries: () => 6,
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
    clues({
      root, ctx, answer: p.a, tries: 6, names: all.map((c) => c[0]), also: Object.fromEntries(all.map((c) => [c[0], c[3]])), placeholder: "Type a country", skip: false, view: h("div.outline", svg),
      note: (g) => `${(Math.round(km(at[g], goal) / 10) * 10).toLocaleString("en")} km ${WAYS[heading(at[g], goal)]}`,
    });
  },
};
