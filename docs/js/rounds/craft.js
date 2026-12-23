// Crafting Grid: work out the Minecraft recipe by crafting valid ones.
import { h, list, shake, tryScore } from "../ui.js";
import { marks } from "./tiles.js";

const TRIES = 8;
// Moves a recipe to the top left, so where you place it does not matter.
function settle(grid) {
  const on = grid.flatMap((v, i) => v >= 0 ? [[i % 3, Math.floor(i / 3)]] : []);
  const x = Math.min(...on.map((p) => p[0])), y = Math.min(...on.map((p) => p[1])), out = Array(9).fill(-1);
  for (const [a, b] of on) out[(b - y) * 3 + a - x] = grid[b * 3 + a];
  return out;
}
const flip = (g) => settle(g.map((_, i) => g[Math.floor(i / 3) * 3 + 2 - i % 3]));
const same = (a, b) => a.every((v, i) => v === b[i]);
const alike = (a, b) => same(a, b) || same(flip(a), b);
const code = (g) => g.map((v) => String.fromCharCode(66 + v)).join("");

export const craft = {
  name: "Crafting Grid",
  rule: "Find the secret Minecraft recipe in eight tries. Pick an ingredient, fill the grid, then craft. Only real recipes use up a try. Green is the right item in the right slot. Amber is in the recipe but elsewhere. Recipes are pushed to the top left before they are compared.",
  reveal: (p) => p.a, tries: () => TRIES,
  warm: () => list("recipes"),
  async play(root, p, ctx) {
    const { palette, recipes } = await list("recipes");
    const sprite = (v) => v >= 0 ? h("span.item", { role: "img", "aria-label": palette[v], title: palette[v], style: `--x:${v % 9};--y:${Math.floor(v / 9)}` }) : "";
    const find = (g) => recipes.find(([, r]) => alike(r, g));
    const right = (g) => alike(g, p.g);
    let grid = Array(9).fill(-1), held = 0, seen = 0;

    const slots = grid.map((_, i) => h("button.slot", { type: "button", onclick: () => { grid[i] = grid[i] === held ? -1 : held; draw(); } }));
    const items = palette.map((n, v) => h("button.slot", { type: "button", "aria-label": n, onclick: () => { held = v; draw(); } }, sprite(v)));
    const makes = h("p.makes", { role: "status" }), name = h("p.held"), past = h("div.past"), left = h("p.left");
    const make = h("button.gold", { type: "button", onclick: () => {
      const g = settle(grid);
      if (ctx.moves.some((m) => alike(m, g))) { makes.textContent = "You have tried that one"; return shake(bench); }
      ctx.move(g, find(g)[0], right(g) ? "g" : "m");
      grid = Array(9).fill(-1);
      draw();
      step();
    } }, "Craft");
    const clear = h("button.quiet", { type: "button", onclick: () => { grid = Array(9).fill(-1); draw(); } }, "Clear");
    const bench = h("div.bench", h("div.table", h("div.grid3", slots), makes, h("div.row", make, clear)), h("div.chest", h("div.palette", items), name));
    root.append(bench, left, past);

    function draw() {
      slots.forEach((b, i) => { b.replaceChildren(sprite(grid[i])); b.setAttribute("aria-label", `Slot ${i + 1}: ${palette[grid[i]] || "empty"}`); });
      items.forEach((b, v) => b.setAttribute("aria-pressed", String(v === held)));
      name.textContent = `Holding: ${palette[held]}`;
      const hit = grid.some((v) => v >= 0) && find(settle(grid));
      makes.textContent = hit ? `Makes: ${hit[0]}` : "Not a recipe yet";
      make.disabled = !hit;
    }
    const card = (g, mark, label) => h("figure", h("div.grid3.small", g.map((v, i) => h(`div.slot${v < 0 ? "" : `.${mark(i)}`}`, sprite(v)))), h("figcaption", label));
    function step() {
      for (; seen < ctx.moves.length; seen++) {
        const g = ctx.moves[seen], won = right(g), m = marks(code(g), code(p.g));
        past.prepend(card(g, (i) => won ? "good" : m[i], find(g)[0]));
      }
      const won = ctx.moves.some(right), n = TRIES - ctx.moves.length;
      left.textContent = `${n} ${n === 1 ? "try" : "tries"} left`;
      if (!won && n) return;
      bench.remove();
      left.remove();
      if (!won) past.prepend(card(p.g, () => "good", `Answer: ${p.a}`));
      ctx.finish(won ? tryScore(ctx.moves.length, TRIES) : 0);
    }
    draw();
    step();
  },
};
