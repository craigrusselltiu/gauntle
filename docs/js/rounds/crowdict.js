// Round two is the day's Noillirk or Krillion Daily from Crowdict, as Noillirk is now called, played in a
// frame. The frame cannot tell us the score, so the player enters the points it shows at the end.
import { h, shake } from "../ui.js";
import { startOf } from "../schedule.js";

const MOST = 2500;
const said = (points) => h("p", `You scored ${points.toLocaleString("en")} of 2,500 points.`);

const daily = (name, src, rule) => ({
  name, official: true, ownClock: true,
  rule: `${rule} It cannot tell Gauntle your score, so enter the points it shows you at the end. If it will not load, enter 0. This round is not timed.`,
  reveal: (p) => `Crowdict daily ${p.day + 61}`,
  play(root, p, ctx) {
    const settle = (points) => { root.replaceChildren(said(points)); ctx.finish(Math.round(points / MOST * 100), 0); };
    const before = ctx.moves.find((m) => "points" in m);
    if (before) return settle(before.points);
    const box = h("input", { type: "text", inputmode: "numeric", "aria-label": "Your points", placeholder: "Your points out of 2,500", autocomplete: "off", enterkeyhint: "go" });
    const note = h("p.note", { role: "status" });
    const form = h("form.picker", { onsubmit: (e) => {
      e.preventDefault();
      const typed = box.value.replace(/[\s,.]/g, "");
      if (!/^\d+$/.test(typed) || +typed > MOST) { note.textContent = "Enter a number from 0 to 2,500."; return shake(form); }
      ctx.move({ points: +typed });
      settle(+typed);
    } }, h("div.field", box), h("button.solid", { type: "submit" }, "Enter points"));
    // The site moves on at midnight, even when this card is being finished late.
    root.append(Date.now() < startOf(p.day + 1) ? h("iframe", { src, title: name, allow: "clipboard-write; web-share" }) : h("p.note", "This one closed at midnight. Enter your points if you played it, or 0."), note, form);
  },
});

export const noillirk = daily("Noillirk", "https://crowdict.com/embed/sky-climb", "Ten prompts. The more people would say your answer, the more it scores.");
export const krillion = daily("Krillion Daily", "https://crowdict.com/krillion", "Ten prompts. Your answer has to be right, and the fewer people would say it, the more it scores. This is Crowdict's daily, not krillion.io's. If it asks, play today's Rare game, not Crowd.");
