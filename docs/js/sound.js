// Every sound effect is made here from noise and tones, so there is nothing to download.
import { load, save } from "./store.js";

let ctx, on = load("sound", true), noise;
// Called from a click, because browsers only let a click turn sound on. iPhones mute web audio with the silent switch
// unless the page says it is a player.
export function wake() {
  if (navigator.audioSession) navigator.audioSession.type = "playback";
  ctx ||= new AudioContext();
  ctx.resume();
  return ctx;
}
export const audio = () => ctx ||= new AudioContext();
export const sounding = () => on;
export const toggle = () => { on = !on; save("sound", on); if (on) { wake(); play("good"); } return on; };

function tone(type, from, to, at, length, loud) {
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + length);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(loud, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + length + 0.02);
}
function hiss(type, freq, q, at, length, loud, rise = 0.004) {
  if (!noise) { noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime + at;
  s.buffer = noise;
  s.loop = true;
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(loud, t + rise);
  g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  s.connect(f).connect(g).connect(ctx.destination);
  s.start(t, Math.random());
  s.stop(t + length + 0.02);
}
const brass = (notes) => notes.forEach(([f, at, length]) => { tone("sawtooth", f, f, at, length, 0.05); tone("square", f * 1.003, f, at, length, 0.022); });
const SOUNDS = {
  key: () => hiss("bandpass", 1900, 2, 0, 0.03, 0.09),
  good: () => { tone("triangle", 523, 523, 0, 0.12, 0.14); tone("triangle", 784, 784, 0.09, 0.22, 0.14); },
  near: () => tone("triangle", 440, 440, 0, 0.14, 0.11),
  miss: () => tone("triangle", 196, 150, 0, 0.18, 0.15),
  step: () => tone("triangle", 330, 330, 0, 0.06, 0.06),
  horn: () => brass([[392, 0, 0.16], [392, 0.17, 0.1], [523, 0.28, 0.42]]),
  clash: () => { hiss("lowpass", 420, 0.7, 0, 0.32, 0.9); hiss("highpass", 2600, 0.6, 0, 0.09, 0.32); tone("sine", 130, 42, 0, 0.3, 0.6); for (const f of [1240, 1873, 2710]) tone("sine", f, f * 0.995, 0, 0.5, 0.045); },
  crack: () => { for (const at of [0, 0.03, 0.07, 0.12]) hiss("bandpass", 900 + at * 6000, 1.4, at, 0.07, 0.4); },
  cheer: () => { hiss("bandpass", 1050, 0.7, 0, 1.7, 0.17, 0.25); hiss("bandpass", 620, 0.9, 0.05, 1.5, 0.12, 0.3); },
  groan: () => hiss("bandpass", 330, 1.6, 0, 1.1, 0.2, 0.2),
  win: () => brass([[392, 0, 0.13], [523, 0.14, 0.13], [659, 0.28, 0.13], [784, 0.42, 0.3], [659, 0.74, 0.12], [784, 0.87, 0.7]]),
  lose: () => brass([[392, 0, 0.22], [370, 0.24, 0.22], [349, 0.48, 0.22], [330, 0.72, 0.7]]),
};
export function play(name) { if (on && ctx?.state === "running") SOUNDS[name](); }
