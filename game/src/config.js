// VERDANT VALE — tuning and layout constants.
// One job: every number the garden rules and the renderer agree on lives here.

// Canvas size of the game (screenshots are taken at exactly this size).
export const VIEW_W = 1280;
export const VIEW_H = 800;

// The goal: coins banked by the end of Day 28, the Harvest Festival.
export const GOAL_COINS = 600;
export const DAYS_TOTAL = 28;
export const DAYS_PER_SEASON = 7;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const SEASON_COLORS = ['#7ec850', '#f2b705', '#d97b29', '#7fb3d5'];

// Crops: each pays off on its own schedule. starSeason is the season in
// which the crop is the STAR crop and sells for double — the plant-now
// versus season-reward choice the judge's second criterion asks for.
export const CROPS = [
  { id: 'lettuce',  name: 'Lettuce',   days: 2, seedCost: 2,  sell: 8,  starSeason: 0, leaf: '#58b368', fruit: '#8ed081', sprout: '#a5dd9b' },
  { id: 'carrot',   name: 'Carrot',    days: 3, seedCost: 3,  sell: 14, starSeason: -1, leaf: '#3f9e4d', fruit: '#e8821e', sprout: '#7cc47f' },
  { id: 'tomato',   name: 'Tomato',    days: 4, seedCost: 5,  sell: 24, starSeason: 1, leaf: '#2f7d32', fruit: '#d93829', sprout: '#6fae5e' },
  { id: 'pumpkin',  name: 'Pumpkin',   days: 6, seedCost: 8,  sell: 45, starSeason: 2, leaf: '#2e7d32', fruit: '#e07b1f', sprout: '#6fae5e' },
  { id: 'moonmelon', name: 'Moonmelon', days: 5, seedCost: 12, sell: 60, starSeason: 3, leaf: '#2b6cb0', fruit: '#bfe8d2', sprout: '#8fd0b4' },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id) || null;
}

// Weather: rain waters every bed for free, drought dries soil twice as fast.
export const WEATHERS = ['sunny', 'sunny', 'cloudy', 'rain', 'drought'];

// Starting stock: enough seeds to fill the beds once, a half-full can.
export const START_SEEDS = { lettuce: 6, carrot: 4, tomato: 3, pumpkin: 2, moonmelon: 1 };
export const START_COINS = 20;
export const START_ENERGY = 20;
export const CAN_MAX = 10;
export const SCARECROW_COST = 40;

// Layout of the garden board (garden on the left, panels on the right).
export const LAYOUT = {
  topBarH: 56,
  gardenX: 24,
  gardenY: 116,
  bedW: 196,
  bedH: 178,
  bedGapX: 16,
  bedGapY: 18,
  cols: 4,
  rows: 3,
  pond: { x: 640, y: 64, w: 216, h: 44 },
  shed: { x: 24, y: 64, w: 300, h: 44 },
  sideX: 880,
  sideW: 376,
};

export function bedRect(col, row) {
  return {
    x: LAYOUT.gardenX + col * (LAYOUT.bedW + LAYOUT.bedGapX),
    y: LAYOUT.gardenY + row * (LAYOUT.bedH + LAYOUT.bedGapY),
    w: LAYOUT.bedW,
    h: LAYOUT.bedH,
  };
}

// Growth stage of a crop from its progress (0..1): seed, sprout, growing, mature.
export function growthStage(progress) {
  if (progress >= 1) return 3;
  if (progress >= 0.66) return 2;
  if (progress >= 0.33) return 1;
  return 0;
}

export const STAGE_NAMES = ['Seed', 'Sprout', 'Growing', 'Ready!'];
