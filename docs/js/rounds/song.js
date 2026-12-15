// Split Second: name the song from a clip that starts at a tenth of a second.
import { h, list, picker, tryScore } from "../ui.js";

const STAGES = [0.1, 0.5, 1, 2, 4, 8, 15];
let audio;
// Called from a click, because browsers only let a click turn sound on. iPhones mute web audio with the
// silent switch unless the page says it is a player.
const wake = () => { if (navigator.audioSession) navigator.audioSession.type = "playback"; audio ||= new AudioContext(); audio.resume(); };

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
  name: "Split Second",
  rule: "Name the song in seven tries. The first clip lasts a tenth of a second, and every wrong guess or skip makes it longer: 0.5, 1, 2, 4, 8, then 15 seconds. Turn your sound on.",
  reveal: (p) => p.a,
  warm: (p) => [clip(p), list("songs")],
  start: wake,
  async play(root, p, ctx) {
    const names = await list("songs");
    let buffer, source, frame, over = false;
    const fill = h("i"), note = h("p.note", { role: "status" }), length = h("p.length", { role: "status" });
    const button = h("button.disc", { type: "button", disabled: true, onclick: () => buffer ? toggle() : ready() }, "Loading");
    const bar = h("div.bar", STAGES.slice(0, -1).map((s) => h("span", { style: `left:${s / 15 * 100}%` })), fill);
    const log = h("ul.guesses");
    const form = picker({ names, placeholder: "Type a song or artist", onpick: (n) => { ctx.move(n); step(); }, onskip: () => { ctx.move(null); step(); } });
    root.append(h("div.deck", button, h("div.grow", bar, length)), note, form, log);

    const limit = () => STAGES[Math.min(ctx.moves.length, STAGES.length - 1)];
    const stop = () => {
      cancelAnimationFrame(frame);
      if (source) { source.onended = null; source.stop(); source = null; }
      fill.style.transform = "scaleX(0)";
      button.textContent = "Play";
    };
    function toggle() {
      if (source) return stop();
      wake();
      // After the round the whole preview plays.
      const from = over ? 0 : p.start, len = Math.min(over ? 30 : limit(), buffer.duration - from), t = audio.currentTime + 0.03, gain = audio.createGain();
      gain.gain.setValueAtTime(1, t + Math.max(0, len - 0.01));
      gain.gain.linearRampToValueAtTime(0, t + len);
      source = audio.createBufferSource();
      source.buffer = buffer;
      source.connect(gain).connect(audio.destination);
      source.start(t, from, len);
      source.onended = stop;
      button.textContent = "Stop";
      const move = () => {
        if (!root.isConnected) return stop();
        fill.style.transform = `scaleX(${Math.min(1, Math.max(0, audio.currentTime - t) / (over ? len : 15))})`;
        frame = requestAnimationFrame(move);
      };
      move();
    }
    async function ready() {
      button.disabled = true;
      button.textContent = "Loading";
      note.textContent = "";
      try {
        audio ||= new AudioContext();
        buffer = await audio.decodeAudioData((await clip(p)).slice(0));
        button.textContent = "Play";
      } catch {
        button.textContent = "Retry";
        note.textContent = "The clip did not load. Check your connection, then retry.";
      }
      button.disabled = false;
    }
    let seen = 0;
    function step() {
      for (; seen < ctx.moves.length; seen++) {
        const g = ctx.moves[seen], close = g && g !== p.a && g.endsWith(` - ${p.by}`);
        if (g) form.use(g);
        log.prepend(h(`li${g === p.a ? ".good" : close ? ".near" : ".miss"}`, g || "Skipped", close && h("span", "right artist")));
      }
      if (source) stop();
      const won = ctx.moves.includes(p.a), now = ctx.moves.length;
      if (won || now >= STAGES.length) {
        over = true;
        form.remove();
        length.remove();
        bar.classList.add("open");
        bar.style.setProperty("--open", 1);
        log.before(h("div.credit", h("img", { src: p.art, alt: "", width: 64, height: 64 }), h("p", h("strong", p.a), h("a", { href: p.link, target: "_blank", rel: "noopener" }, "Listen on Apple Music"))));
        return ctx.finish(won ? tryScore(now, STAGES.length) : 0);
      }
      bar.style.setProperty("--open", limit() / 15);
      length.textContent = `${limit()} ${limit() === 1 ? "second" : "seconds"}. ${STAGES[now + 1] ? `Skip for ${STAGES[now + 1]}.` : "Last try."}`;
      form.focusInput();
    }
    step();
    ready();
  },
};
