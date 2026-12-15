// Day files are lightly scrambled so a puzzle's answer is not readable in the network tab at a
// glance. This keeps honest players honest; it is not security.
const KEY = new TextEncoder().encode("no peeking, play fair");
const mix = (bytes) => bytes.map((b, i) => b ^ KEY[i % KEY.length] ^ (i * 31 & 255));

export const pack = (value) => btoa(Array.from(mix(new TextEncoder().encode(JSON.stringify(value))), (b) => String.fromCharCode(b)).join(""));
export const unpack = (text) => JSON.parse(new TextDecoder().decode(mix(Uint8Array.from(atob(text), (c) => c.charCodeAt(0)))));
