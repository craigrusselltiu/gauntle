// Round two is the day's Noillirk or Krillion Daily from Crowdict, as Noillirk is now called, played in a
// frame. The frame cannot tell us the score, so the player enters the points it shows at the end.
import { h, shake } from "../ui.js";
import { startOf } from "../schedule.js";

const MOST = 2500, words = (points) => `${points.toLocaleString("en")} points`;

const daily = (name, src, rule) => ({
  name, framed: true,
  rule: `${rule} When it ends, type the points it shows you into the box underneath. This round has no clock.`,
  tell: (score, log) => log?.[0]?.[1] || words(Math.round(score * 25)),
  play(root, p, ctx) {
    const settle = (points) => { root.replaceChildren(h("p.big", words(points)), h("p", "out of 2,500")); ctx.finish(points / 25, 0); };
    const before = ctx.moves.find((m) => "points" in m);
    if (before) return settle(before.points);
    const box = h("input", { type: "text", inputmode: "numeric", "aria-label": "Your points", placeholder: "Your points out of 2,500", autocomplete: "off", enterkeyhint: "go" });
    const note = h("p.note", { role: "status" }, "Finished? Enter the points it gave you. If it will not load, enter 0.");
    const form = h("form.picker", { onsubmit: (e) => {
      e.preventDefault();
      const typed = box.value.replace(/[\s,.]/g, "");
      if (!/^\d+$/.test(typed) || +typed > MOST) { note.textContent = "Enter a number from 0 to 2,500."; return shake(form); }
      ctx.move({ points: +typed }, words(+typed), "g");
      settle(+typed);
    } }, h("div.field", box), h("button.gold", { type: "submit" }, "Enter points"));
    // The site moves on at midnight, even when this card is being finished late.
    root.append(Date.now() < startOf(p.day + 1) ? h("iframe", { src, title: name, allow: "clipboard-write; web-share" }) : h("p.note", "This one closed at midnight. Enter your points if you played it, or 0."), h("div.points", note, form));
  },
});

export const noillirk = daily("Noillirk", "https://crowdict.com/embed/sky-climb", "Ten prompts from Crowdict. The more people would say your answer, the more it scores.");
export const krillion = daily("Krillion Daily", "https://crowdict.com/krillion", "Ten prompts from Crowdict. Your answer has to be right, and the fewer people would say it, the more it scores. Press Play today's 10, and pick Rare rather than Crowd if it asks.");
