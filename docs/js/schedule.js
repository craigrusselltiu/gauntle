// Which day it is. A new card starts at midnight where the player is, as Wordle and Noillirk do.
const EPOCH = Date.UTC(2026, 11, 15), DAY = 864e5;
export const BAKED = 365;

export const dateOf = (n) => EPOCH + (n - 1) * DAY; // the card's date, as midnight UTC
export const dayNumber = (d = new Date()) => (Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - EPOCH) / DAY + 1;
export const dayFile = (n) => `days/${((n - 1) % BAKED + BAKED) % BAKED + 1}.txt`;
export const startOf = (n) => +new Date(2026, 11, 14 + n);
// When the day has ended everywhere on Earth.
export const overEverywhere = (n) => dateOf(n + 1) + DAY / 2;
