// Text matching shared by the rounds and the build tools.

export const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .replace(/&/g, " and ").replace(/\+\+/g, "pp").replace(/\b([a-z])#/g, "$1 sharp").replace(/['\u2019.]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
