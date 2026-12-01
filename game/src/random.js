// Mossbell Garden — seeded randomness.
// One job: every die roll in the game (weather, weeds, prize crops) comes
// from here, so a fixed seed replays the exact same garden.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Rng {
  constructor(seed) {
    this.seed = seed >>> 0;
    this.next = mulberry32(this.seed);
  }

  // Float in [0, 1).
  float() {
    return this.next();
  }

  // Integer in [min, max] inclusive.
  int(min, max) {
    return min + Math.floor(this.next() * (max - min + 1));
  }

  // True with probability p (0..1).
  chance(p) {
    return this.next() < p;
  }

  // One element of a non-empty array.
  pick(array) {
    return array[Math.floor(this.next() * array.length)];
  }

  // Weighted pick from [{value, weight}] entries.
  weighted(entries) {
    let total = 0;
    for (const e of entries) total += e.weight;
    let roll = this.next() * total;
    for (const e of entries) {
      roll -= e.weight;
      if (roll <= 0) return e.value;
    }
    return entries[entries.length - 1].value;
  }
}

// Tomorrow's weather, rolled from the configured weights.
export function rollWeather(rng) {
  return rng.weighted([
    { value: 'sunny', weight: 50 },
    { value: 'cloudy', weight: 30 },
    { value: 'rainy', weight: 20 },
  ]);
}

// Overnight weed roll for one plot.
export function rollWeed(rng, chance) {
  return rng.chance(chance);
}

// Prize-crop roll at planting time.
export function rollPrize(rng, chance) {
  return rng.chance(chance);
}
