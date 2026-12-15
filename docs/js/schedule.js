// Which day it is. Everyone shares one clock: a new gauntlet starts at 00:00 UTC.
export const EPOCH = Date.UTC(2026, 11, 15);
export const DAY = 864e5;
export const BAKED = 365;

export const dayNumber = (now = Date.now()) => Math.floor((now - EPOCH) / DAY) + 1;
export const dayFile = (n) => `days/${((n - 1) % BAKED + BAKED) % BAKED + 1}.txt`;
export const nextReset = (now = Date.now()) => EPOCH + dayNumber(now) * DAY;
