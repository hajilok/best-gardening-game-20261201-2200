// Mossbell Garden — deterministic screenshot scenes.
// One job: stage the garden for each screenshot (cover, harvest, rain,
// dusk) from a fixed seed, so the same scene renders byte-identically
// every time. The game itself never calls this; main.js applies a scene
// only when the page is opened with ?shot=<name>.

import { CROP_BY_ID, plotRect, plotIndex } from './config.js';

export const SCENES = ['cover', 'harvest', 'rain', 'dusk'];

function setPlot(state, col, row, cropId, growth, opts = {}) {
  const plot = state.plots[plotIndex(col, row)];
  plot.cropId = cropId;
  plot.growth = growth;
  plot.moisture = opts.moisture ?? 0.65;
  plot.fertility = opts.fertility ?? 0.8;
  plot.weed = opts.weed ?? false;
  plot.prize = opts.prize ?? false;
  return plot;
}

function emptyPlot(state, col, row, opts = {}) {
  const plot = state.plots[plotIndex(col, row)];
  plot.cropId = null;
  plot.growth = 0;
  plot.moisture = opts.moisture ?? 0.6;
  plot.fertility = opts.fertility ?? 0.8;
  plot.weed = opts.weed ?? false;
  plot.prize = false;
  return plot;
}

function setDay(state, day, weather, forecast, coins) {
  state.day = day;
  state.weather = weather;
  state.forecast = forecast;
  state.coins = coins;
}

function setBasket(state, items, earned) {
  state.basket = { ...items };
  state.earned = earned;
  state.harvested = Object.values(items).reduce((n, v) => n + v, 0);
}

function coverScene(state, ui) {
  setDay(state, 17, 'sunny', 'cloudy', 96);
  setPlot(state, 0, 0, 'tomato', 1);
  setPlot(state, 1, 0, 'sunflower', 0.85);
  setPlot(state, 2, 0, 'radish', 0.55);
  setPlot(state, 3, 0, 'lettuce', 1);
  setPlot(state, 4, 0, 'carrot', 0.5);
  setPlot(state, 5, 0, 'radish', 0.05);
  setPlot(state, 0, 1, 'sunflower', 1);
  setPlot(state, 1, 1, 'tomato', 0.8);
  setPlot(state, 2, 1, 'radish', 1);
  setPlot(state, 3, 1, 'carrot', 0.6);
  setPlot(state, 4, 1, 'lettuce', 0.55);
  setPlot(state, 5, 1, 'pumpkin', 0.45);
  setPlot(state, 0, 2, 'lettuce', 0.25);
  setPlot(state, 1, 2, 'carrot', 1);
  setPlot(state, 2, 2, 'tomato', 1, { prize: true });
  setPlot(state, 3, 2, 'sunflower', 0.6);
  setPlot(state, 4, 2, 'radish', 0.85);
  emptyPlot(state, 5, 2, { weed: true, moisture: 0.4 });
  setPlot(state, 0, 3, 'pumpkin', 0.8);
  setPlot(state, 1, 3, 'lettuce', 1);
  setPlot(state, 2, 3, 'carrot', 0.45, { moisture: 0.2 });
  setPlot(state, 3, 3, 'tomato', 0.65);
  setPlot(state, 4, 3, 'lettuce', 0.15);
  setPlot(state, 5, 3, 'radish', 1);
  setBasket(state, { radish: 4, lettuce: 2, carrot: 1 }, 52);
  state.selectedTool = 'water';
  state.selectedCropId = 'tomato';
  state.planted = 21;
  state.watered = 9;
  // Watering can in hand over a thirsty bed.
  const thirsty = plotRect(2, 3);
  ui.mouse = { x: thirsty.x + thirsty.w / 2, y: thirsty.y + thirsty.h / 2 };
  ui.hoverPlot = plotIndex(2, 3);
  ui.watering = true;
}

function harvestScene(state, ui) {
  setDay(state, 30, 'sunny', 'rainy', 158);
  setPlot(state, 0, 0, 'pumpkin', 1);
  setPlot(state, 1, 0, 'pumpkin', 1, { prize: true });
  setPlot(state, 2, 0, 'carrot', 1);
  setPlot(state, 3, 0, 'carrot', 1);
  setPlot(state, 4, 0, 'tomato', 0.85);
  setPlot(state, 5, 0, 'sunflower', 1);
  setPlot(state, 0, 1, 'carrot', 1);
  setPlot(state, 1, 1, 'tomato', 1);
  setPlot(state, 2, 1, 'pumpkin', 0.7);
  setPlot(state, 3, 1, 'sunflower', 1);
  setPlot(state, 4, 1, 'lettuce', 1);
  setPlot(state, 5, 1, 'radish', 1);
  setPlot(state, 0, 2, 'tomato', 1);
  setPlot(state, 1, 2, 'carrot', 0.55);
  setPlot(state, 2, 2, 'sunflower', 0.9);
  setPlot(state, 3, 2, 'pumpkin', 1);
  emptyPlot(state, 4, 2, { moisture: 0.5 });
  setPlot(state, 5, 2, 'lettuce', 0.4);
  setPlot(state, 0, 3, 'radish', 0.6);
  setPlot(state, 1, 3, 'lettuce', 1);
  setPlot(state, 2, 3, 'carrot', 1);
  emptyPlot(state, 3, 3, { weed: true });
  setPlot(state, 4, 3, 'tomato', 0.5);
  setPlot(state, 5, 3, 'pumpkin', 0.95);
  setBasket(state, { pumpkin: 3, carrot: 6, tomato: 4, sunflower: 2, lettuce: 3 }, 214);
  state.selectedTool = 'plant';
  state.selectedCropId = 'pumpkin';
  state.planted = 38;
  state.watered = 22;
  ui.mouse = null;
  ui.watering = false;
}

function rainScene(state, ui) {
  // Rain day, but the garden is a garden: 20 of 24 beds planted at
  // every stage, so the shot shows growth instead of bare dirt.
  setDay(state, 9, 'rainy', 'sunny', 41);
  setPlot(state, 0, 0, 'lettuce', 0.55, { moisture: 1 });
  setPlot(state, 1, 0, 'radish', 0.8, { moisture: 1 });
  setPlot(state, 2, 0, 'lettuce', 0.35, { moisture: 1 });
  setPlot(state, 3, 0, 'carrot', 0.2, { moisture: 1 });
  setPlot(state, 4, 0, 'tomato', 0.45, { moisture: 1 });
  setPlot(state, 5, 0, 'radish', 1, { moisture: 1 });
  setPlot(state, 0, 1, 'radish', 0.45, { moisture: 1 });
  setPlot(state, 1, 1, 'lettuce', 1, { moisture: 1 });
  setPlot(state, 2, 1, 'carrot', 0.65, { moisture: 1 });
  emptyPlot(state, 3, 1, { moisture: 1, weed: true });
  setPlot(state, 4, 1, 'lettuce', 0.25, { moisture: 1 });
  setPlot(state, 5, 1, 'radish', 0.15, { moisture: 1 });
  setPlot(state, 0, 2, 'sunflower', 0.5, { moisture: 1 });
  setPlot(state, 1, 2, 'tomato', 0.3, { moisture: 1 });
  setPlot(state, 2, 2, 'lettuce', 0.7, { moisture: 1 });
  setPlot(state, 3, 2, 'radish', 0.9, { moisture: 1 });
  emptyPlot(state, 4, 2, { moisture: 1 });
  setPlot(state, 5, 2, 'carrot', 0.4, { moisture: 1 });
  emptyPlot(state, 0, 3, { moisture: 1 });
  setPlot(state, 1, 3, 'carrot', 0.1, { moisture: 1 });
  setPlot(state, 2, 3, 'pumpkin', 0.25, { moisture: 1 });
  setPlot(state, 3, 3, 'lettuce', 0.5, { moisture: 1 });
  emptyPlot(state, 4, 3, { moisture: 1 });
  setPlot(state, 5, 3, 'sunflower', 0.35, { moisture: 1 });
  setBasket(state, { radish: 2, lettuce: 1 }, 25);
  state.selectedTool = 'plant';
  state.selectedCropId = 'lettuce';
  state.planted = 20;
  state.watered = 3;
  ui.mouse = null;
  ui.watering = false;
}

function duskScene(state, ui) {
  setDay(state, 45, 'cloudy', 'sunny', 187);
  setPlot(state, 0, 0, 'pumpkin', 1);
  setPlot(state, 1, 0, 'carrot', 1);
  setPlot(state, 2, 0, 'carrot', 1);
  setPlot(state, 3, 0, 'tomato', 0.9);
  setPlot(state, 4, 0, 'sunflower', 1);
  setPlot(state, 5, 0, 'pumpkin', 0.75);
  setPlot(state, 0, 1, 'carrot', 1);
  setPlot(state, 1, 1, 'pumpkin', 1, { prize: true });
  setPlot(state, 2, 1, 'lettuce', 0.5);
  setPlot(state, 3, 1, 'carrot', 0.85);
  emptyPlot(state, 4, 1, { moisture: 0.35 });
  setPlot(state, 5, 1, 'radish', 1);
  setPlot(state, 0, 2, 'tomato', 1);
  setPlot(state, 1, 2, 'carrot', 0.6);
  setPlot(state, 2, 2, 'pumpkin', 0.95);
  setPlot(state, 3, 2, 'sunflower', 0.7);
  setPlot(state, 4, 2, 'lettuce', 1);
  setPlot(state, 5, 2, 'carrot', 0.3, { moisture: 0.2 });
  setPlot(state, 0, 3, 'radish', 0.75);
  emptyPlot(state, 1, 3, { weed: true, moisture: 0.45 });
  setPlot(state, 2, 3, 'lettuce', 1);
  setPlot(state, 3, 3, 'carrot', 1);
  setPlot(state, 4, 3, 'pumpkin', 0.6);
  emptyPlot(state, 5, 3, { moisture: 0.5 });
  setBasket(state, { carrot: 8, pumpkin: 2, tomato: 5, lettuce: 4, radish: 6 }, 268);
  state.selectedTool = 'water';
  state.selectedCropId = 'carrot';
  state.planted = 52;
  state.watered = 31;
  ui.dusk = true;
  // Watering can in hand over a thirsty planted carrot, not an empty bed.
  const dry = plotRect(5, 2);
  ui.mouse = { x: dry.x + dry.w / 2, y: dry.y + dry.h / 2 };
  ui.hoverPlot = plotIndex(5, 2);
  ui.watering = false;
}

const SCENE_FNS = { cover: coverScene, harvest: harvestScene, rain: rainScene, dusk: duskScene };

export function applyShot(name, state, ui) {
  const fn = SCENE_FNS[name];
  if (!fn) return false;
  fn(state, ui);
  return true;
}

export function sceneCropName(cropId) {
  const crop = CROP_BY_ID[cropId];
  return crop ? crop.name : cropId;
}
