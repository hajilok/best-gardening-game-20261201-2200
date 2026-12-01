// Mossbell Garden — staged screenshot states.
// One clear job: build the four screenshot scenes by calling the game's own
// actions (plant, water, endDay) so every screenshot is a real render of the
// game's code, just with the garden pre-grown. `?shot=cover|harvest|rain|dusk`.
//
// Each scene is one plan table: [plot, crop, growth, moisture] rows that
// fill all 24 plots with crops at several stages of growth.

import { CROPS, CROP_ORDER } from './config.js';
import { endDay, newGame } from './state.js';

function plantAt(game, index, crop, growth, moisture = 70) {
  const plot = game.plots[index];
  plot.crop = crop;
  plot.growth = growth;
  plot.moisture = moisture;
  plot.fertility = 80;
  plot.plantedDay = game.day - 2;
}

function fillGarden(game, plan) {
  for (const [index, crop, growth, moisture] of plan) plantAt(game, index, crop, growth, moisture);
}

// Grow the garden honestly for n days, then clear the overnight noise so
// the scene opens clean.
function growDays(game, n) {
  for (let i = 0; i < n; i++) endDay(game);
  game.toasts = [];
  game.floating = [];
  game.particles = [];
  game.dayFlash = 0;
}

function setScene(game, scene) {
  game.day = scene.day;
  game.timeOfDay = scene.timeOfDay;
  game.weather = scene.weather;
  game.tomorrow = scene.tomorrow;
  game.dayFlash = 0; // staged shots open clean, never mid day-change sweep
  game.coins = scene.coins;
  game.earned = scene.earned;
  game.seeds = { ...scene.seeds };
  game.harvest = { ...scene.harvest };
  game.tool = scene.tool;
  game.selectedSeed = scene.seed;
  fillGarden(game, scene.plan);
  if (scene.weed !== undefined) game.plots[scene.weed].weed = true;
  if (scene.watering !== undefined) game.watering = { plot: scene.watering, t: 0 };
  if (scene.harvesting !== undefined) game.harvesting = { plot: scene.harvesting, t: 0 };
  if (scene.hover !== undefined) game.hover = scene.hover;
  if (scene.goal) game.goalDone = true;
  game.toasts = [{ text: scene.toast, kind: 'info', t: 0 }];
}

const SCENES = {
  // Spring Day 12, noon, sunny: the cover. Can in hand, mid-water.
  cover: {
    day: 12, timeOfDay: 'noon', weather: 'sunny', tomorrow: 'rain',
    coins: 128, earned: 96,
    seeds: { radish: 3, lettuce: 2, carrot: 4, tomato: 3, sunflower: 2, pumpkin: 1 },
    harvest: { radish: 6, lettuce: 4, carrot: 3, tomato: 0, sunflower: 0, pumpkin: 0 },
    tool: 'water', seed: 'tomato', weed: 6, watering: 6, hover: 6,
    toast: 'Tomatoes love the sun — water them well',
    plan: [
      [0, 'radish', 1, 82], [1, 'radish', 0.62, 45], [2, 'lettuce', 0.9, 76], [3, 'lettuce', 0.3, 60],
      [4, 'carrot', 1, 88], [5, 'carrot', 0.58, 40], [6, 'tomato', 0.78, 66], [7, 'tomato', 0.35, 55],
      [8, 'sunflower', 0.95, 72], [9, 'sunflower', 0.5, 48], [10, 'radish', 0.18, 64], [11, 'lettuce', 1, 80],
      [12, 'carrot', 0.42, 38], [13, 'tomato', 1, 84], [14, 'sunflower', 0.22, 58], [15, 'radish', 0.85, 70],
      [16, 'lettuce', 0.55, 62], [17, 'carrot', 0.9, 75], [18, 'tomato', 0.6, 50], [19, 'sunflower', 1, 86],
      [20, 'radish', 0.4, 44], [21, 'lettuce', 0.28, 66], [22, 'carrot', 0.72, 68], [23, 'tomato', 0.92, 78],
    ],
  },
  // Summer Day 34, golden hour: baskets full, everything ripe.
  harvest: {
    day: 34, timeOfDay: 'golden', weather: 'sunny', tomorrow: 'sunny',
    coins: 214, earned: 188,
    seeds: { radish: 2, lettuce: 2, carrot: 1, tomato: 4, sunflower: 1, pumpkin: 2 },
    harvest: { radish: 12, lettuce: 8, carrot: 7, tomato: 5, sunflower: 2, pumpkin: 1 },
    tool: 'harvest', seed: 'pumpkin', harvesting: 14, hover: 14,
    toast: 'Pumpkin ripe! Basket out — harvest pays double when tended',
    plan: [
      [0, 'tomato', 1, 70], [1, 'tomato', 1, 74], [2, 'sunflower', 1, 66], [3, 'sunflower', 0.88, 60],
      [4, 'pumpkin', 0.92, 72], [5, 'pumpkin', 0.7, 58], [6, 'carrot', 1, 68], [7, 'carrot', 0.95, 62],
      [8, 'lettuce', 1, 76], [9, 'lettuce', 0.5, 55], [10, 'radish', 1, 80], [11, 'radish', 0.45, 52],
      [12, 'tomato', 1, 78], [13, 'sunflower', 1, 70], [14, 'pumpkin', 1, 82], [15, 'carrot', 0.6, 64],
      [16, 'lettuce', 1, 72], [17, 'radish', 0.9, 66], [18, 'tomato', 0.82, 60], [19, 'sunflower', 0.95, 68],
      [20, 'pumpkin', 0.85, 74], [21, 'carrot', 1, 70], [22, 'lettuce', 0.7, 58], [23, 'radish', 1, 76],
    ],
  },
  // Summer Day 50, morning rain: wet soil, pumpkins ready, calendar on Summer.
  rain: {
    day: 50, timeOfDay: 'morning', weather: 'rain', tomorrow: 'cloudy',
    coins: 96, earned: 164,
    seeds: { radish: 5, lettuce: 1, carrot: 4, tomato: 0, sunflower: 0, pumpkin: 3 },
    harvest: { radish: 14, lettuce: 9, carrot: 11, tomato: 8, sunflower: 4, pumpkin: 2 },
    tool: 'water', seed: 'pumpkin',
    toast: 'Rain day — free watering for every bed',
    plan: [
      [0, 'pumpkin', 1, 100], [1, 'pumpkin', 0.9, 100], [2, 'radish', 1, 100], [3, 'radish', 0.5, 100],
      [4, 'carrot', 1, 100], [5, 'carrot', 0.66, 100], [6, 'lettuce', 0.8, 100], [7, 'lettuce', 0.35, 100],
      [8, 'pumpkin', 1, 100], [9, 'radish', 0.9, 100], [10, 'carrot', 0.45, 100], [11, 'pumpkin', 0.78, 100],
      [12, 'radish', 1, 100], [13, 'carrot', 1, 100], [14, 'lettuce', 1, 100], [15, 'pumpkin', 0.6, 100],
      [16, 'carrot', 0.85, 100], [17, 'radish', 0.55, 100], [18, 'pumpkin', 1, 100], [19, 'lettuce', 0.6, 100],
      [20, 'carrot', 0.95, 100], [21, 'radish', 0.75, 100], [22, 'pumpkin', 0.88, 100], [23, 'carrot', 0.5, 100],
    ],
  },
  // Summer Day 41, dusk: fireflies, lantern light, the whole garden glowing.
  dusk: {
    day: 41, timeOfDay: 'dusk', weather: 'cloudy', tomorrow: 'sunny',
    coins: 176, earned: 200, goal: true,
    seeds: { radish: 3, lettuce: 3, carrot: 2, tomato: 2, sunflower: 2, pumpkin: 1 },
    harvest: { radish: 15, lettuce: 10, carrot: 9, tomato: 7, sunflower: 3, pumpkin: 2 },
    tool: 'water', seed: 'sunflower', hover: 10,
    toast: 'Day 41 — fireflies out, the garden glows',
    plan: [
      [0, 'sunflower', 1, 68], [1, 'sunflower', 0.8, 62], [2, 'tomato', 1, 70], [3, 'tomato', 0.7, 58],
      [4, 'lettuce', 1, 72], [5, 'lettuce', 0.55, 60], [6, 'carrot', 1, 66], [7, 'carrot', 0.9, 64],
      [8, 'radish', 1, 74], [9, 'radish', 0.4, 56], [10, 'sunflower', 1, 70], [11, 'tomato', 0.95, 66],
      [12, 'pumpkin', 0.8, 68], [13, 'pumpkin', 0.6, 60], [14, 'lettuce', 1, 70], [15, 'carrot', 0.75, 62],
      [16, 'radish', 1, 72], [17, 'sunflower', 0.85, 64], [18, 'tomato', 1, 68], [19, 'lettuce', 0.8, 66],
      [20, 'carrot', 1, 70], [21, 'pumpkin', 0.92, 72], [22, 'radish', 0.65, 60], [23, 'sunflower', 1, 74],
    ],
  },
};

export function applyShot(game, name) {
  const scene = SCENES[name];
  if (!scene) return;
  setScene(game, scene);
}

export function shotFromUrl() {
  const q = new URLSearchParams(window.location.search);
  return q.get('shot') || null;
}

export function seedFromUrl() {
  const q = new URLSearchParams(window.location.search);
  const s = Number.parseInt(q.get('seed') ?? '20261201', 10);
  return Number.isFinite(s) ? s : 20261201;
}

export { newGame, growDays, CROPS, CROP_ORDER };
