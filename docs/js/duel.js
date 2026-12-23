// The 1v1 link between two players. There is no server of ours: each player publishes one small
// encrypted note per day to public Nostr relays, and reads the other's. The duel code in the link is
// the key, so a relay only ever sees noise.
import { schnorr, etc } from "../vendor/secp256k1.js";
import { load, save } from "./store.js";
import { clean } from "./arms.js";
import { dayNumber } from "./schedule.js";

const RELAYS = ["wss://relay.damus.io", "wss://nos.lol", "wss://relay.primal.net", "wss://nostr.mom"];
const KIND = 30078;
const LETTERS = "abcdefghjkmnpqrstvwxyz23456789";
const utf = new TextEncoder(), hex = etc.bytesToHex;
const sha = async (s) => new Uint8Array(await crypto.subtle.digest("SHA-256", utf.encode(s)));
const b64 = (bytes) => btoa(String.fromCharCode(...bytes));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

let me = load("key");
if (!me) { me = hex(crypto.getRandomValues(new Uint8Array(32))); save("key", me); }
const secret = etc.hexToBytes(me), pubkey = hex(schnorr.getPublicKey(secret));

// Each room: { code, joined, rival: { pk, name, arms, joined }, days: { [day]: { rounds, on } }, full }.
let rooms = load("rooms", []);
const live = {}; // code -> { id, key, people: { pk: { name, joined } } }
const sockets = new Map();
let changed = () => {}, current = () => [];

const keep = () => save("rooms", rooms);
async function open(room) {
  if (live[room.code]) return live[room.code];
  const [id, key] = await Promise.all([sha(`gauntle room ${room.code}`), sha(`gauntle key ${room.code}`)]);
  return live[room.code] ||= { id: hex(id), people: {}, key: await crypto.subtle.importKey("raw", key, "AES-GCM", false, ["encrypt", "decrypt"]) };
}

export const cleanCode = (text) => {
  const s = text.trim().toLowerCase(), m = s.match(/vs=([a-z0-9]+)/);
  const code = m ? m[1] : s.replace(/[^a-z0-9]/g, "");
  return code.length === 10 && [...code].every((c) => LETTERS.includes(c)) ? code : null;
};
export const list = () => rooms;
export const online = () => [...sockets.values()].some((s) => s.readyState === 1);

export function create() {
  return join(Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) => LETTERS[b % LETTERS.length]).join(""));
}
export function join(code) {
  let room = rooms.find((r) => r.code === code);
  // Coming back after leaving takes the same seat again.
  if (!room) { room = { code, joined: load(`joined:${code}`, Date.now()), rival: null, days: {} }; save(`joined:${code}`, room.joined); rooms = [room, ...rooms]; keep(); }
  start();
  return room;
}
export function leave(code) {
  rooms = rooms.filter((r) => r.code !== code);
  keep();
  subscribe();
}

// `state` lists what to tell the rival, one { name, arms, day, rounds: [[score, ms, log] or null], on } per day. It is passed
// true when a connection has just opened.
export function begin(state, onchange) {
  current = state; changed = onchange;
  start();
}
function start() {
  if (!rooms.length) return;
  for (const url of RELAYS) if (!sockets.has(url)) connect(url, 1000);
  subscribe();
  publish();
}

let was = false;
const flip = () => { if (online() !== was) { was = !was; changed(); } };
function connect(url, wait) {
  const ws = new WebSocket(url);
  sockets.set(url, ws);
  ws.onopen = () => { wait = 1000; subscribe(ws); publish(ws); flip(); };
  ws.onmessage = (m) => { let d; try { d = JSON.parse(m.data); } catch { return; } if (d[0] === "EVENT") receive(d[2]); };
  ws.onclose = () => { flip(); setTimeout(() => connect(url, Math.min(wait * 2, 60000)), wait); };
}
// A phone that was asleep may hold dead sockets, so ask again when the page comes back.
document.addEventListener("visibilitychange", () => { if (!document.hidden && rooms.length) { subscribe(); publish(); } });

// Another tab can join or leave a duel.
addEventListener("storage", (e) => {
  if (e.key !== "gauntle:rooms") return;
  const codes = () => rooms.map((r) => r.code).join(), old = codes();
  rooms = load("rooms", []);
  if (codes() !== old) { start(); changed(); }
});

const send = (message, only) => { for (const ws of only ? [only] : sockets.values()) if (ws.readyState === 1) ws.send(JSON.stringify(message)); };

async function subscribe(only) {
  const ids = (await Promise.all(rooms.map(open))).map((r) => r.id);
  if (ids.length) send(["REQ", "duels", { kinds: [KIND], "#t": ids, limit: 500 }], only);
}

let stamp = 0;
export async function publish(only) {
  for (const now of current(!!only)) for (const room of rooms) {
    if (room.full) continue;
    const { id, key } = await open(room);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const body = utf.encode(JSON.stringify({ n: now.name, a: now.arms, j: room.joined, d: now.day, r: now.rounds, on: now.on }));
    const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, body));
    // Relays keep only the newest note, so a later one must carry a later second.
    stamp = Math.max(stamp + 1, Math.floor(Date.now() / 1000));
    const event = { pubkey, created_at: stamp, kind: KIND, tags: [["d", `gauntle:${id}:${now.day}`], ["t", id]], content: b64(iv) + "." + b64(sealed) };
    const hash = await sha(JSON.stringify([0, pubkey, event.created_at, KIND, event.tags, event.content]));
    event.id = hex(hash);
    event.sig = hex(await schnorr.signAsync(hash, secret));
    send(["EVENT", event], only);
  }
}

// What the rival played, one [ms, text, marks] per try. It comes from outside, so it is cut to size.
const play = (log) => (Array.isArray(log) ? log : []).slice(0, 12).map((l) => [whole(l?.[0], 864e5), String(l?.[1] ?? "").slice(0, 80), String(l?.[2] ?? "").replace(/[^gnms]/g, "").slice(0, 8)]);
const whole = (v, max) => Math.max(0, Math.min(max, Math.round(+v) || 0));
async function receive(event) {
  if (!event || event.pubkey === pubkey) return;
  const tag = event.tags?.find((t) => t[0] === "t")?.[1];
  const room = rooms.find((r) => live[r.code]?.id === tag);
  if (!room) return;
  const { key, people } = live[room.code];
  let note;
  try {
    const [iv, sealed] = event.content.split(".").map(unb64);
    note = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, sealed)));
  } catch { return; }
  const day = whole(note.d, 1e6);
  if (day > dayNumber() + 2) return;
  const who = people[event.pubkey] ||= { joined: +note.j, days: {}, at: 0 };
  if (event.created_at >= who.at) { who.at = event.created_at; who.name = String(note.n).slice(0, 16); who.arms = clean(note.a, who.name); }
  const old = who.days[day];
  if (!old || event.created_at >= old.at) {
    who.days[day] = { at: event.created_at, on: whole(note.on, 5), rounds: (Array.isArray(note.r) ? note.r : []).slice(0, 5).map((r) => r && [Math.round(100 * Math.max(0, Math.min(100, +r[0] || 0))) / 100, whole(r[1], 864e5), day > dayNumber() - 3 ? play(r[2]) : []]) };
  }
  // The first two to arrive hold the seats. Notes come in any order, so this is worked out afresh.
  const others = Object.entries(people).sort((a, b) => a[1].joined - b[1].joined), [pk, first] = others[0];
  room.full = others.filter(([, p]) => p.joined < room.joined).length >= 2;
  if (room.full) { room.rival = null; room.days = {}; }
  else if (room.rival?.pk !== pk && !(room.rival?.joined <= first.joined)) { room.rival = { pk, joined: first.joined }; room.days = {}; }
  const seat = people[room.rival?.pk];
  if (seat) { room.rival.name = seat.name; room.rival.arms = seat.arms; Object.assign(room.days, seat.days); }
  for (const d in room.days) if (d < dayNumber() - 3) for (const r of room.days[d].rounds) r?.splice(2);
  keep();
  changed();
}
