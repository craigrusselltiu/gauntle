// Split Second: name the song from a clip that starts at a tenth of a second.
import { h, ladder, list, picker, tryScore } from "../ui.js";
import { audio, wake } from "../sound.js";

const STAGES = [0.1, 0.5, 1, 2, 4, 8, 15];
const clips = {};
async function fetchClip(p) {
  const get = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error(`clip: ${r.status}`); return r.arrayBuffer(); };
  try { return await get(p.url); } catch {
    // Apple moves its clips now and then; the song id still finds the current one.
    const found = await (await fetch(`https://itunes.apple.com/lookup?id=${p.id}`)).json();
    return get(found.results[0].previewUrl);
  }
}
const clip = (p) => clips[p.id] ||= fetchClip(p).catch((e) => { delete clips[p.id]; throw e; });

export const song = {
  name: "Split Second", tries: () => STAGES.length,
  rule: "Name the song in seven tries. The first clip lasts a tenth of a second, and every miss or skip makes it longer. Turn your sound on.",
  reveal: (p) => p.a,
  warm: (p) => [clip(p), list("songs")],
  start: wake,
  async play(root, p, ctx) {
    const names = await list("songs");
    let buffer, source, frame, over = false;
    const fill = h("i"), note = h("p.note", { role: "status" });
    const button = h("button.disc", { type: "button", disabled: true, onclick: () => buffer ? toggle() : ready() }, "Loading");
    const bar = h("div.reel", { "aria-hidden": "true" }, STAGES.map((s, i) => h("span", { style: `flex:${s - (STAGES[i - 1] || 0) + 0.9}` })), fill), after = h("div.sleeve", { hidden: true });
    const log = ladder(STAGES.length, STAGES.map((s) => `${s} ${s === 1 ? "second" : "seconds"}`));
    const go = (n) => { ctx.move(n, n || "Skipped", mark(n)); step(); };
    const close = (g) => g !== p.a && g.endsWith(` - ${p.by}`), mark = (g) => !g ? "s" : g === p.a ? "g" : close(g) ? "n" : "m";
    const form = picker({ names, placeholder: "Type a song or artist", onpick: go, onskip: () => go(null) });
    root.append(h("div.view", h("div.deck", button, bar, note, after)), h("div.side", form, log));

    const limit = () => STAGES[Math.min(ctx.moves.length, STAGES.length - 1)];
    // How far along the reel a time falls. Its short steps are drawn wider than they last, or they could not be seen.
    const whole = 15 + 0.9 * STAGES.length, along = (s) => { const i = STAGES.findIndex((x) => s <= x), from = STAGES[i - 1] || 0; return i < 0 ? 1 : (from + 0.9 * i + (s - from) * (STAGES[i] - from + 0.9) / (STAGES[i] - from)) / whole; };
    const stop = () => {
      cancelAnimationFrame(frame);
      if (source) { source.onended = null; source.stop(); source = null; }
      fill.style.transform = "scaleX(0)";
      button.textContent = "Play";
      button.classList.remove("on");
    };
    function toggle() {
      if (source) return stop();
      const sound = wake();
      // After the round the whole preview plays.
      const from = over ? 0 : p.start, len = Math.min(over ? 30 : limit(), buffer.duration - from), t = sound.currentTime + 0.03, gain = sound.createGain();
      gain.gain.setValueAtTime(1, t + Math.max(0, len - 0.01));
      gain.gain.linearRampToValueAtTime(0, t + len);
      source = sound.createBufferSource();
      source.buffer = buffer;
      source.connect(gain).connect(sound.destination);
      source.start(t, from, len);
      source.onended = stop;
      button.textContent = "Stop";
      button.classList.add("on");
      const move = () => {
        if (!root.isConnected) return stop();
        const s = Math.max(0, sound.currentTime - t);
        fill.style.transform = `scaleX(${over ? Math.min(1, s / len) : along(Math.min(s, len))})`;
        frame = requestAnimationFrame(move);
      };
      move();
    }
    async function ready() {
      button.disabled = true;
      button.textContent = "Loading";
      note.textContent = "";
      try {
        buffer = await audio().decodeAudioData((await clip(p)).slice(0));
        button.textContent = "Play";
      } catch {
        button.textContent = "Retry";
        note.textContent = "The clip did not load. Check your connection, then retry.";
      }
      button.disabled = false;
    }
    function step() {
      const moves = ctx.moves, won = moves.includes(p.a), now = moves.length;
      for (const g of moves) if (g) form.use(g);
      if (source) stop();
      over = won || now >= STAGES.length;
      log.show(moves.map((g) => [g || "Skipped", mark(g), g && close(g) && "Right artist"]), over);
      [...bar.children].forEach((s, i) => s.classList.toggle("open", over || i <= now));
      if (!over) return form.focusInput();
      form.remove();
      after.hidden = false;
      after.replaceChildren(h("img", { src: p.art, alt: "", width: 72, height: 72 }), h("p", h("strong", p.a), h("a", { href: p.link, target: "_blank", rel: "noopener" }, "Listen on Apple Music")));
      ctx.finish(won ? tryScore(now, STAGES.length) : 0);
    }
    step();
    ready();
  },
};
