// Mossbell Garden — all the numbers the game is tuned with.
// Nothing else in the game holds a balance number: if a value feels off,
// it changes here and only here.

export const CANVAS_W = 1280;
export const CANVAS_H = 800;

// Six crops on six different clocks. The whole game is the choice between
// a quick small payout now and a slow big one later.
export const CROPS = {
  radish: {
    id: 'radish', name: 'Radish', days: 2, sell: 6, seedPrice: 2,
    seasons: ['spring', 'autumn'], color: '#e2495c', leaf: '#3f9e4d',
    blurb: 'Quick coin, small purse',
  },
  lettuce: {
    id: 'lettuce', name: 'Lettuce', days: 3, sell: 9, seedPrice: 3,
    seasons: ['spring', 'summer'], color: '#7fc24a', leaf: '#5da83a',
    blurb: 'Steady leafy earner',
  },
  carrot: {
    id: 'carrot', name: 'Carrot', days: 4, sell: 14, seedPrice: 4,
    seasons: ['spring', 'autumn'], color: '#f08a1d', leaf: '#4c9a3f',
    blurb: 'Sweet roots, patient pay',
  },
  tomato: {
    id: 'tomato', name: 'Tomato', days: 5, sell: 22, seedPrice: 6,
    seasons: ['summer'], color: '#d9382b', leaf: '#3e8e41',
    blurb: 'Summer gold on the vine',
  },
  sunflower: {
    id: 'sunflower', name: 'Sunflower', days: 6, sell: 30, seedPrice: 8,
    seasons: ['summer'], color: '#f5b81e', leaf: '#4e8f3c',
    blurb: 'Tall beauty, cheers all',
  },
  pumpkin: {
    id: 'pumpkin', name: 'Pumpkin', days: 8, sell: 45, seedPrice: 10,
    seasons: ['autumn'], color: '#ef7d1a', leaf: '#4a7d33',
    blurb: 'Slow giant, big pay',
  },
};
export const CROP_ORDER = ['radish', 'lettuce', 'carrot', 'tomato', 'sunflower', 'pumpkin'];

// Four seasons of 28 days. The sky, the hills and the growth math all read
// their colours and rates from this one table.
export const SEASONS = [
  { id: 'spring', name: 'Spring', days: 28, sky: ['#aee3f5', '#e8f7d9'], hill: '#8fbf6f', accent: '#ff8fb3' },
  { id: 'summer', name: 'Summer', days: 28, sky: ['#7ecbf2', '#fdf3c0'], hill: '#6fae56', accent: '#f5b81e' },
  { id: 'autumn', name: 'Autumn', days: 28, sky: ['#f2c98a', '#f7e3c2'], hill: '#b98a4a', accent: '#ef7d1a' },
  { id: 'winter', name: 'Winter', days: 28, sky: ['#c3d4e8', '#eef3f8'], hill: '#9db3c4', accent: '#7fb3d9' },
];

// How the season treats a crop: in-season grows 40% faster, out of season
// at half speed. A tall sunflower cheers its bed-mates on by 20%.
export const SEASON_FAVORED_RATE = 1.4;
export const SEASON_UNFAVORED_RATE = 0.5;
export const SUNFLOWER_NEIGHBOUR_BONUS = 0.2;
// Thirsty soil (below this moisture) lets growth crawl at a quarter pace.
export const DRY_GROWTH_RATE = 0.25;
export const MOISTURE_THRESHOLD = 30;
export const WATER_AMOUNT = 60;
// Overnight drying: sunny days parch the beds, other days dry them gently.
export const MOISTURE_DECAY_SUNNY = 30;
export const MOISTURE_DECAY_OTHER = 15;
// A well-tended crop — rich soil and a moist bed — pays double as a prize crop.
export const PRIZE_FERTILITY = 70;
export const PRIZE_MOISTURE = 50;
export const WEED_SPAWN_CHANCE = 0.16;
export const RAIN_CHANCE = 0.2;
export const CLOUDY_CHANCE = 0.25;

// The goal: earn 200 coins before Summer ends (Day 56).
export const GOAL_COINS = 200;
export const GOAL_DEADLINE_DAY = 56;
export const STARTING_COINS = 40;
export const STARTING_SEEDS = { radish: 4, lettuce: 3, carrot: 3, tomato: 2, sunflower: 1, pumpkin: 1 };

// The garden: 6 beds in 2 rows x 3 columns, 4 plots (2x2) in each bed —
// 24 plots in all.
export const BEDS_ROWS = 2;
export const BEDS_COLS = 3;
export const BED_PLOTS = 4;
export const GARDEN = { x: 252, y: 318, bedW: 252, bedH: 196, gapX: 18, gapY: 16 };
export const PLOT = { w: 116, h: 88, gap: 8 };

// The four tools, in the order their keys and their panel rows run.
export const TOOLS = {
  plant: { id: 'plant', name: 'Trowel', key: '1', hint: 'Plant selected seed' },
  water: { id: 'water', name: 'Watering Can', key: '2', hint: 'Water a plot' },
  harvest: { id: 'harvest', name: 'Harvest Basket', key: '3', hint: 'Pick ripe crops' },
  shovel: { id: 'shovel', name: 'Compost Shovel', key: '4', hint: 'Feed tired soil' },
};
export const TOOL_ORDER = ['plant', 'water', 'harvest', 'shovel'];

export const WEATHERS = {
  sunny: { name: 'Sunny', icon: '☀' },
  cloudy: { name: 'Cloudy', icon: '☁' },
  rain: { name: 'Rain', icon: '🌧' },
};
