// Rounds one and two are the real Wordle, Krillion and Noillirk, played on their own sites. The player
// pastes the result back, and the puzzle number has to be today's.
import { h, shake, tryScore } from "../ui.js";
import { dateOf } from "../schedule.js";

const plain = (n) => +n.replace(/\D/g, "");

// `before` is the official number of the puzzle on the day before day 1. `read` finds [number, points] in a result.
function official({ name, before, url, rule, example, read, opens, stray }) {
  const number = (p) => before + p.day;
  return {
    name, rule, opens, official: true, ownClock: true,
    reveal: (p) => `No. ${number(p)}`,
    play(root, p, ctx) {
      const said = ctx.moves.find((m) => m.paste), n = number(p);
      if (said) {
        root.append(h("pre.pasted", said.paste));
        return ctx.finish(read(said.paste)[1], 0);
      }
      if (ctx.moves.some((m) => m.skip)) return ctx.finish(0, 0);
      const note = h("p.note", { role: "status" });
      const settle = (move, points) => { ctx.move(move); root.replaceChildren(move.paste ? h("pre.pasted", move.paste) : ""); ctx.finish(points, 0); };
      const box = h("input", { type: "text", "aria-label": `Your ${name} result`, placeholder: "Paste your result", autocomplete: "off", autocapitalize: "off", spellcheck: "false", enterkeyhint: "go",
        onpaste: (e) => { const text = e.clipboardData.getData("text"); if (read(text)) { e.preventDefault(); use(text); } } });
      const use = (text) => {
        const got = read(text);
        if (got?.[0] === n) return settle({ paste: text.trim().slice(0, 400) }, got[1]);
        note.textContent = got ? `That is ${name} ${got[0]}. This card needs number ${n}.` : `${stray?.(text) || `That is not a ${name} result.`} It should look like this: ${example(n)}`;
        shake(form);
      };
      const form = h("form.picker", { onsubmit: (e) => { e.preventDefault(); use(box.value); } }, h("div.field", box), h("button.solid", { type: "submit" }, "Use result"));
      let sure = false;
      const skip = h("button.plain", { type: "button", onclick: () => {
        if (sure) return settle({ skip: 1 }, 0);
        sure = true;
        skip.textContent = "Press again to take 0 points";
      } }, "Skip this round");
      root.append(h("a.solid.big", { href: url(n, p.day), target: "_blank", rel: "noopener" }, `Play ${name} ${n}`), form, note, skip);
    },
  };
}

export const wordle = official({
  name: "Wordle", before: 2004,
  url: () => "https://www.nytimes.com/games/wordle/index.html",
  rule: "Today's Wordle, on the New York Times site. Press Share when you finish, then paste the result here. Already played? Paste that.",
  example: (n) => `Wordle ${n} 4/6`,
  read(text) {
    const m = text.match(/wordle\s+(\d[\d.,\s]*?)\s+([1-6x])\/6/i);
    return m && [plain(m[1]), +m[2] ? tryScore(+m[2], 6) : 0];
  },
});

// Krillion turns over at midnight in New York, which is 04:00 or 05:00 UTC.
const newYork = (day) => {
  const five = dateOf(day) + 5 * 36e5;
  return five - (new Intl.DateTimeFormat("en", { timeZone: "America/New_York", hour: "numeric", hourCycle: "h23" }).format(five)) * 36e5;
};
export const krillion = official({
  name: "Krillion", before: 152,
  opens: newYork,
  url: (n, day) => `https://krillion.io/${Date.now() < newYork(day + 1) ? "" : `archive/${n}`}`,
  rule: "Today's Krillion, on its own site. Seven prompts, and rarer answers score more. Copy your result when you finish, then paste it here.",
  example: (n) => `Krillion #${n} 455`,
  read(text) {
    const m = text.match(/krillion\s+(?:⟲\s*)?#([\d,]+)\D+(\d+)/i);
    return m && +m[2] <= 700 ? [plain(m[1]), Math.round(m[2] / 7)] : null;
  },
});

export const noillirk = official({
  name: "Noillirk", before: 61,
  url: () => "https://noillirk.com/?stage=table",
  rule: "Today's Noillirk, on its own site. Ten prompts, and the most popular answers score more. Play the Daily on the Tabletop stage, copy your result, then paste it here.",
  example: (n) => `Noillirk #${n} 38/100`,
  stray: (text) => /(noillirk|crowdict)\s+#/i.test(text) && "That copy has no score out of 100. Switch to the Tabletop stage in Crowd mode and copy it again.",
  read(text) {
    const m = text.match(/(?:noillirk|crowdict)\s+#([\d,]+)\D+(\d+)\/100\b/i);
    return m && +m[2] <= 100 ? [plain(m[1]), +m[2]] : null;
  },
});
