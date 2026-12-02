// VERDANT VALE — deterministic seeded randomness.
// One job: the mulberry32 generator every random choice in the game draws from,
// so a seeded run (and every staged screenshot) is exactly reproducible.

// mulberry32: small, fast, deterministic for a 32-bit seed.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick one element of an array with the given rng.
export function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

// Integer in [min, max] inclusive, from the given rng.
export function intBetween(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}
