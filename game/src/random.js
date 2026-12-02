// Seeded random numbers (mulberry32). The game seeds from the clock in normal play and
// from a fixed seed in screenshot mode, so a staged scene always renders the same frame.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A random integer in [min, max] from `rng`. */
export function randInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** A random float in [min, max) from `rng`. */
export function randRange(rng, min, max) {
  return min + rng() * (max - min);
}

/** One element of `items`, picked by `rng`. */
export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}
