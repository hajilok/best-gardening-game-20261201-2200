// Mossbell Garden — tuning, crops, seasons and layout.
// One job: every number the game balances on lives here, so a balance
// change never has to touch game logic or drawing code.

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 800;

export const GOAL_COINS = 200;
export const GOAL_DAY = 56;
export const START_COINS = 40;
export const SEASON_LENGTH_DAYS = 14;
export const PLOT_COLS = 6;
export const PLOT_ROWS = 4;
export const PLOT_COUNT = PLOT_COLS * PLOT_ROWS;

export const SEASONS = [
  { id: 'spring', name: 'Spring', skyTop: '#aee3f5', skyBottom: '#eaf7e2', accent: '#7bc96f', leaf: '#5da24f' },
  { id: 'summer', name: 'Summer', skyTop: '#8ed0f7', skyBottom: '#fdf3c4', accent: '#f2b705', leaf: '#3f9142' },
  { id: 'autumn', name: 'Autumn', skyTop: '#f7c98b', skyBottom: '#fbeed3', accent: '#d97b29', leaf: '#b85c1e' },
  { id: 'winter', name: 'Winter', skyTop: '#b9cfe8', skyBottom: '#f2f5f9', accent: '#7fa8d0', leaf: '#5d7d99' },
];

export const WEATHER = {
  sunny: { id: 'sunny', name: 'Sunny', moistureDelta: -0.25, weight: 50 },
  cloudy: { id: 'cloudy', name: 'Cloudy', moistureDelta: -0.1, weight: 30 },
  rainy: { id: 'rainy', name: 'Rainy', moistureDelta: 1.0, weight: 20 },
};

// Six crops, each on its own schedule: fast cheap starters, a mid-game
// earner, and two slow giants that pay off only when the season is right.
export const CROPS = [
  {
    id: 'radish', name: 'Radish', key: '1', days: 2, cost: 4, sell: 5,
    season: 'spring', blurb: 'Quick and crunchy',
    sprout: '#6fbf5a', leaf: '#4d9c3f', fruit: '#d94f5c', fruitDark: '#b03a46',
  },
  {
    id: 'lettuce', name: 'Lettuce', key: '2', days: 3, cost: 5, sell: 7,
    season: 'spring', blurb: 'Leafy and light',
    sprout: '#8fd07a', leaf: '#5fae4a', fruit: '#7cc46a', fruitDark: '#4d9c3f',
  },
  {
    id: 'carrot', name: 'Carrot', key: '3', days: 3, cost: 6, sell: 8,
    season: 'autumn', blurb: 'Sweet autumn roots',
    sprout: '#6fbf5a', leaf: '#3f8f3a', fruit: '#ef8b2c', fruitDark: '#c96a17',
  },
  {
    id: 'tomato', name: 'Tomato', key: '4', days: 5, cost: 10, sell: 13,
    season: 'summer', blurb: 'Sun-loving vine fruit',
    sprout: '#6fbf5a', leaf: '#3f8f3a', fruit: '#e23b2e', fruitDark: '#a8271e',
  },
  {
    id: 'sunflower', name: 'Sunflower', key: '5', days: 6, cost: 12, sell: 16,
    season: 'summer', blurb: 'Tall, cheers neighbours',
    sprout: '#6fbf5a', leaf: '#4d9c3f', fruit: '#f7c948', fruitDark: '#8a5a1d',
  },
  {
    id: 'pumpkin', name: 'Pumpkin', key: '6', days: 8, cost: 16, sell: 22,
    season: 'autumn', blurb: 'Slow giant, big pay',
    sprout: '#6fbf5a', leaf: '#3f8f3a', fruit: '#ef7d1a', fruitDark: '#b85c1e',
  },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));
export const CROP_BY_KEY = Object.fromEntries(CROPS.map((c) => [c.key, c]));

export const TUNING = {
  seasonPreferredFactor: 1.4,
  seasonOffFactor: 0.5,
  moistureWaterAmount: 0.5,
  compostAmount: 0.5,
  compostCost: 2,
  fertilityDrainPerDay: 0.06,
  weedSpawnChance: 0.08,
  weedGrowthFactor: 0.6,
  prizeChance: 0.06,
  prizeMultiplier: 3,
  sunflowerBonus: 0.25,
  rainMoisture: 1.0,
};

export const TOOLS = [
  { id: 'plant', name: 'Seeds', key: 'Q', hint: 'Click a plot to plant the selected seed' },
  { id: 'water', name: 'Water Can', key: 'W', hint: 'Click a plot to water it' },
  { id: 'compost', name: 'Compost', key: 'E', hint: 'Click a plot to feed the soil (2 coins)' },
  { id: 'weed', name: 'Weeder', key: 'R', hint: 'Click a weed to pull it out' },
];

// Layout: every rectangle the renderer and the click handler agree on.
// The garden and side panels run to y=776 so the 800px canvas has no
// dead lawn band at the bottom; plots are 150px tall so mature crops
// read at a glance even when the sheet is shrunk to 768x480.
export const LAYOUT = {
  hud: { x: 0, y: 0, w: 1280, h: 56 },
  goal: { x: 24, y: 62, w: 1232, h: 30 },
  calendar: { x: 24, y: 98, w: 1232, h: 28 },
  garden: { x: 24, y: 140, w: 768, h: 636 },
  plot: { w: 118, h: 150, gapX: 12, gapY: 12 },
  panel: { x: 816, y: 140, w: 440, h: 636 },
  seeds: { x: 816, y: 140, w: 440, h: 292 },
  tools: { x: 816, y: 440, w: 440, h: 56 },
  basket: { x: 816, y: 504, w: 440, h: 130 },
  controls: { x: 816, y: 642, w: 440, h: 134 },
};

export function plotRect(col, row) {
  const g = LAYOUT.garden;
  const p = LAYOUT.plot;
  return {
    x: g.x + col * (p.w + p.gapX),
    y: g.y + row * (p.h + p.gapY),
    w: p.w,
    h: p.h,
  };
}

export function plotIndex(col, row) {
  return row * PLOT_COLS + col;
}

export function plotColRow(index) {
  return { col: index % PLOT_COLS, row: Math.floor(index / PLOT_COLS) };
}
