// VERDANT VALE — the garden rules.
// One job: the whole simulation — planting, watering, growth, pests,
// drought, crows, the day-end sale and the Harvest Festival — with no
// drawing and no input handling in it. Deterministic: every random choice
// draws from the world's seeded rng or from weatherForDay's day seed.

import {
  CROPS, cropById, GOAL_COINS, DAYS_TOTAL, DAYS_PER_SEASON, SEASONS,
  WEATHERS, START_SEEDS, START_COINS, START_ENERGY, CAN_MAX,
  SCARECROW_COST, LAYOUT, bedRect,
} from './config.js';
import { mulberry32, pick } from './random.js';

// Sidebar click geometry (render.js draws exactly these boxes).
export const SIDE = {
  x: LAYOUT.sideX,
  w: LAYOUT.sideW,
  seedRows: { x: 896, y0: 292, h: 30, buyX0: 1180, buyX1: 1240 },
  endDayBtn: { x: 896, y: 700, w: 194, h: 44 },
  scarecrowBtn: { x: 1100, y: 700, w: 148, h: 44 },
};

export function seasonOf(day) {
  return Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

// Weather is a pure function of (seed, day): replays are identical.
export function weatherForDay(seed, day) {
  const rng = mulberry32((seed * 7919 + day * 104729) >>> 0);
  return pick(rng, WEATHERS);
}

export function starCropOfSeason(season) {
  return CROPS.find((c) => c.starSeason === season) || null;
}

function emptyBed() {
  return { crop: null, progress: 0, water: 0, pest: false, wilted: false, dryDays: 0 };
}

export function createWorld(seed = 1) {
  const rng = mulberry32(seed);
  const beds = [];
  for (let i = 0; i < LAYOUT.cols * LAYOUT.rows; i++) beds.push(emptyBed());
  const world = {
    seed,
    rng,
    day: 1,
    weather: weatherForDay(seed, 1),
    coins: START_COINS,
    energy: START_ENERGY,
    can: 6,
    seeds: { ...START_SEEDS },
    basket: { lettuce: 0, carrot: 0, tomato: 0, pumpkin: 0, moonmelon: 0 },
    selected: 'lettuce',
    beds,
    player: { x: 440, y: 640, dir: 1, watering: 0, moving: false },
    scarecrow: false,
    log: ['Welcome to Verdant Vale! Plant seeds, water them, harvest at dusk.'],
    mode: 'title',
    summary: null,
    festival: null,
    stats: { planted: 0, watered: 0, harvested: 0, earned: 0 },
    time: 0,
  };
  return world;
}

export function bedIndexAt(x, y) {
  for (let row = 0; row < LAYOUT.rows; row++) {
    for (let col = 0; col < LAYOUT.cols; col++) {
      const r = bedRect(col, row);
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) {
        return row * LAYOUT.cols + col;
      }
    }
  }
  return -1;
}

function say(world, msg) {
  world.log.push(msg);
  if (world.log.length > 3) world.log.shift();
}

function spendEnergy(world, n) {
  if (world.energy < n) return false;
  world.energy -= n;
  return true;
}

// --- Bed actions (each costs energy; each answers at once) ---

export function plantBed(world, i) {
  const bed = world.beds[i];
  const crop = cropById(world.selected);
  if (!bed || bed.crop || bed.wilted) return false;
  if ((world.seeds[world.selected] || 0) < 1) { say(world, `No ${crop.name} seeds left — buy more (B).`); return false; }
  if (!spendEnergy(world, 1)) { say(world, 'Out of energy — end the day (N).'); return false; }
  world.seeds[world.selected] -= 1;
  bed.crop = world.selected;
  bed.progress = 0;
  bed.water = 0;
  bed.dryDays = 0;
  world.stats.planted += 1;
  say(world, `Planted ${crop.name} — water it so it grows tonight.`);
  return 'plant';
}

export function waterBed(world, i) {
  const bed = world.beds[i];
  if (!bed || !bed.crop || bed.wilted) return false;
  if (bed.water >= 2) { say(world, 'That bed is soaked already.'); return false; }
  if (world.can < 1) { say(world, 'Can is empty — refill at the pond (R).'); return false; }
  if (!spendEnergy(world, 1)) { say(world, 'Out of energy — end the day (N).'); return false; }
  world.can -= 1;
  bed.water = 2;
  bed.dryDays = 0;
  world.stats.watered += 1;
  world.player.watering = 0.4;
  say(world, `Watered the ${cropById(bed.crop).name} bed.`);
  return 'water';
}

export function harvestBed(world, i) {
  const bed = world.beds[i];
  if (!bed || !bed.crop || bed.progress < 1) return false;
  if (!spendEnergy(world, 1)) { say(world, 'Out of energy — end the day (N).'); return false; }
  const crop = cropById(bed.crop);
  world.basket[bed.crop] += 1;
  world.stats.harvested += 1;
  bed.crop = null;
  bed.progress = 0;
  bed.water = 0;
  bed.dryDays = 0;
  say(world, `Harvested a ${crop.name} — sold at dusk${crop.starSeason === seasonOf(world.day) ? ' for DOUBLE (star crop!)' : ''}.`);
  return 'harvest';
}

export function shooBed(world, i) {
  const bed = world.beds[i];
  if (!bed || !bed.pest) return false;
  if (!spendEnergy(world, 1)) return false;
  bed.pest = false;
  say(world, 'Shooed the aphids off before they ate a growth stage.');
  return 'shoo';
}

export function clearBed(world, i) {
  const bed = world.beds[i];
  if (!bed || !bed.wilted) return false;
  if (!spendEnergy(world, 1)) return false;
  world.beds[i] = emptyBed();
  say(world, 'Cleared the wilted bed — it can be planted again.');
  return 'clear';
}

export function refillCan(world) {
  if (world.can >= CAN_MAX) { say(world, 'The can is already full.'); return false; }
  world.can = CAN_MAX;
  say(world, 'Refilled the watering can at the pond.');
  return 'water';
}

export function buySeed(world, id) {
  const crop = cropById(id);
  if (!crop) return false;
  if (world.coins < crop.seedCost) { say(world, `Not enough coins for ${crop.name} seeds (${crop.seedCost}c).`); return false; }
  world.coins -= crop.seedCost;
  world.seeds[id] = (world.seeds[id] || 0) + 1;
  say(world, `Bought 1 ${crop.name} seed for ${crop.seedCost}c.`);
  return 'coin';
}

export function buildScarecrow(world) {
  if (world.scarecrow) return false;
  if (world.coins < SCARECROW_COST) { say(world, `Scarecrow costs ${SCARECROW_COST}c — save up.`); return false; }
  world.coins -= SCARECROW_COST;
  world.scarecrow = true;
  say(world, 'Scarecrow built! Crows will not steal your ripe crops now.');
  return 'coin';
}

// The bed nearest the player (for Space / E), within reach.
export function nearestBed(world) {
  let best = -1;
  let bestD = 150;
  for (let row = 0; row < LAYOUT.rows; row++) {
    for (let col = 0; col < LAYOUT.cols; col++) {
      const r = bedRect(col, row);
      const cx = r.x + r.w / 2;
      const cy = r.y + r.h / 2;
      const d = Math.hypot(world.player.x - cx, world.player.y - cy);
      if (d < bestD) { bestD = d; best = row * LAYOUT.cols + col; }
    }
  }
  return best;
}

export function nearPond(world) {
  const p = LAYOUT.pond;
  const cx = p.x + p.w / 2;
  const cy = p.y + p.h / 2;
  return Math.hypot(world.player.x - cx, world.player.y - cy) < 170;
}

// --- The day ends: growth, sale, pests, crows, weather ---

export function endDay(world) {
  const season = seasonOf(world.day);
  const summary = { grew: 0, sold: 0, wilted: 0, pests: 0, stolen: null, weather: world.weather };
  const rain = world.weather === 'rain';
  const drought = world.weather === 'drought';

  // Sell the basket: star crop of the season pays double.
  for (const crop of CROPS) {
    const n = world.basket[crop.id] || 0;
    if (n > 0) {
      const value = n * crop.sell * (crop.starSeason === season ? 2 : 1);
      world.coins += value;
      summary.sold += value;
      world.stats.earned += value;
      world.basket[crop.id] = 0;
    }
  }

  // Overnight growth: a crop grows only if its bed was watered.
  for (const bed of world.beds) {
    if (!bed.crop) continue;
    if (bed.wilted) continue;
    const crop = cropById(bed.crop);
    if (rain) bed.water = 2;
    if (bed.pest) {
      bed.progress = Math.max(0, bed.progress - 1 / crop.days);
      summary.pests += 1;
    } else if (bed.water > 0) {
      const before = bed.progress;
      bed.progress = Math.min(1, bed.progress + 1 / crop.days);
      if (bed.progress > before) summary.grew += 1;
    }
    bed.water = Math.max(0, bed.water - (drought ? 2 : 1));
    if (bed.water === 0) {
      bed.dryDays += 1;
      if (bed.dryDays >= 2) { bed.wilted = true; summary.wilted += 1; }
    } else {
      bed.dryDays = 0;
    }
  }

  // A crow steals one ripe crop unless the scarecrow stands guard.
  const ripe = world.beds.map((b, i) => ({ b, i })).filter(({ b }) => b.crop && b.progress >= 1 && !b.wilted);
  if (ripe.length > 0 && !world.scarecrow && world.rng() < 0.35) {
    const victim = ripe[Math.floor(world.rng() * ripe.length)];
    summary.stolen = cropById(victim.b.crop).name;
    victim.b.crop = null;
    victim.b.progress = 0;
    victim.b.water = 0;
  }

  // Aphids find a new bed overnight.
  const planted = world.beds.map((b, i) => ({ b, i })).filter(({ b }) => b.crop && !b.pest && !b.wilted);
  if (planted.length > 0 && world.rng() < 0.4) {
    const target = planted[Math.floor(world.rng() * planted.length)];
    target.b.pest = true;
  }

  world.day += 1;
  world.energy = START_ENERGY;
  if (world.day > DAYS_TOTAL) {
    world.festival = { won: world.coins >= GOAL_COINS, coins: world.coins };
    world.mode = 'festival';
    world.summary = summary;
    return summary;
  }
  world.weather = weatherForDay(world.seed, world.day);
  summary.tomorrow = world.weather;
  world.summary = summary;
  world.mode = 'summary';
  const bits = [];
  if (summary.grew) bits.push(`${summary.grew} crop${summary.grew > 1 ? 's' : ''} grew`);
  if (summary.sold) bits.push(`sold ${summary.sold}c at dusk`);
  if (summary.stolen) bits.push(`a crow stole a ${summary.stolen}`);
  if (summary.wilted) bits.push(`${summary.wilted} bed${summary.wilted > 1 ? 's' : ''} wilted`);
  say(world, bits.length ? `Night falls: ${bits.join(' · ')}.` : 'Night falls: a quiet night in the vale.');
  return summary;
}

// --- Clicks: beds, pond, seed rows, buttons ---

export function handleClick(world, x, y) {
  if (world.mode !== 'play') return null;
  // Pond: refill the can.
  const pond = LAYOUT.pond;
  if (x >= pond.x && x < pond.x + pond.w && y >= pond.y && y < pond.y + pond.h) {
    return refillCan(world);
  }
  // Seed rows: name selects, "+" buys.
  const sr = SIDE.seedRows;
  if (x >= sr.x && x < sr.x + 344 && y >= sr.y0 && y < sr.y0 + CROPS.length * sr.h) {
    const idx = Math.floor((y - sr.y0) / sr.h);
    const crop = CROPS[idx];
    if (!crop) return null;
    if (x >= sr.buyX0 && x < sr.buyX1) return buySeed(world, crop.id);
    world.selected = crop.id;
    say(world, `${crop.name} selected — click an empty bed to plant.`);
    return 'plant';
  }
  // End Day button.
  const eb = SIDE.endDayBtn;
  if (x >= eb.x && x < eb.x + eb.w && y >= eb.y && y < eb.y + eb.h) {
    endDay(world);
    return 'dayEnd';
  }
  // Scarecrow button.
  const sb = SIDE.scarecrowBtn;
  if (x >= sb.x && x < sb.x + sb.w && y >= sb.y && y < sb.y + sb.h) {
    return buildScarecrow(world);
  }
  // Beds: wilted → clear, pest → shoo, ripe → harvest, growing → water,
  // empty → plant the selected seed.
  const i = bedIndexAt(x, y);
  if (i >= 0) {
    const bed = world.beds[i];
    if (bed.wilted) return clearBed(world, i);
    if (bed.pest) return shooBed(world, i);
    if (bed.crop && bed.progress >= 1) return harvestBed(world, i);
    if (bed.crop) return waterBed(world, i);
    return plantBed(world, i);
  }
  return null;
}

// --- Per-frame update: movement, animation timers, auto day-end ---

export function update(world, dt, input) {
  world.time += dt;
  if (world.player.watering > 0) world.player.watering -= dt;
  if (world.mode !== 'play') return;
  const speed = 260;
  let dx = 0;
  let dy = 0;
  if (input.held('w') || input.held('ArrowUp')) dy -= 1;
  if (input.held('s') || input.held('ArrowDown')) dy += 1;
  if (input.held('a') || input.held('ArrowLeft')) dx -= 1;
  if (input.held('d') || input.held('ArrowRight')) dx += 1;
  world.player.moving = dx !== 0 || dy !== 0;
  if (dx !== 0) world.player.dir = dx > 0 ? 1 : -1;
  if (dx !== 0 || dy !== 0) {
    const len = Math.hypot(dx, dy);
    world.player.x += (dx / len) * speed * dt;
    world.player.y += (dy / len) * speed * dt;
  }
  // Keep the gardener inside the garden board.
  world.player.x = Math.max(30, Math.min(858, world.player.x));
  world.player.y = Math.max(70, Math.min(700, world.player.y));
  // Out of energy: the day ends by itself.
  if (world.energy <= 0) {
    say(world, 'Out of energy — the day ends.');
    endDay(world);
  }
}
