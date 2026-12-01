// Mossbell Garden — game state and rules.
// One job: the garden itself. Plots, soil, days, money and every action
// the player can take. No drawing, no DOM, no sound: pure logic, so the
// 56-day economy can be simulated headlessly in Node.

import {
  CROP_BY_ID,
  SEASONS,
  SEASON_LENGTH_DAYS,
  PLOT_COUNT,
  PLOT_COLS,
  GOAL_COINS,
  GOAL_DAY,
  START_COINS,
  TUNING,
  WEATHER,
} from './config.js';
import { Rng, rollWeather, rollWeed, rollPrize } from './random.js';

export function seasonOf(day) {
  const index = Math.floor((day - 1) / SEASON_LENGTH_DAYS) % SEASONS.length;
  return SEASONS[index];
}

export function dayInSeason(day) {
  return ((day - 1) % SEASON_LENGTH_DAYS) + 1;
}

export function createPlot() {
  return { cropId: null, growth: 0, moisture: 0.6, fertility: 0.8, weed: false, prize: false };
}

export function createState(seed = 20261201) {
  const rng = new Rng(seed);
  const state = {
    seed,
    rng,
    day: 1,
    coins: START_COINS,
    weather: 'sunny',
    forecast: rollWeather(rng),
    plots: Array.from({ length: PLOT_COUNT }, () => createPlot()),
    basket: {},
    earned: 0,
    spent: 0,
    harvested: 0,
    planted: 0,
    watered: 0,
    selectedCropId: 'radish',
    selectedTool: 'plant',
    over: false,
    won: false,
    toasts: [],
    toastSeq: 0,
  };
  return state;
}

export function notify(state, text) {
  state.toasts.push({ text, id: ++state.toastSeq });
  if (state.toasts.length > 4) state.toasts.shift();
}

// Growth stage 0..3: seed, sprout, growing, mature.
export function stageOf(plot) {
  if (!plot.cropId) return -1;
  if (plot.growth >= 1) return 3;
  if (plot.growth >= 0.5) return 2;
  if (plot.growth >= 0.18) return 1;
  return 0;
}

export function isMature(plot) {
  return plot.cropId !== null && plot.growth >= 1;
}

export function moistureFactor(moisture) {
  if (moisture >= 0.5) return 1.0;
  if (moisture >= 0.25) return 0.7;
  return 0.4;
}

export function fertilityFactor(fertility) {
  if (fertility >= 0.5) return 1.0;
  if (fertility >= 0.25) return 0.75;
  return 0.5;
}

export function neighbourIndices(index) {
  const col = index % PLOT_COLS;
  const row = Math.floor(index / PLOT_COLS);
  const out = [];
  if (col > 0) out.push(index - 1);
  if (col < PLOT_COLS - 1) out.push(index + 1);
  if (row > 0) out.push(index - PLOT_COLS);
  if (row < 3) out.push(index + PLOT_COLS);
  return out;
}

export function hasSunflowerNeighbour(state, index) {
  for (const n of neighbourIndices(index)) {
    const plot = state.plots[n];
    if (plot.cropId === 'sunflower' && stageOf(plot) >= 1) return true;
  }
  return false;
}

// Fraction of a full growth bar earned in one day on this plot.
export function growthRate(state, index) {
  const plot = state.plots[index];
  if (!plot.cropId) return 0;
  const crop = CROP_BY_ID[plot.cropId];
  const season = seasonOf(state.day);
  let rate = (crop.season === season.id ? TUNING.seasonPreferredFactor : TUNING.seasonOffFactor) / crop.days;
  rate *= moistureFactor(plot.moisture);
  rate *= fertilityFactor(plot.fertility);
  if (plot.weed) rate *= TUNING.weedGrowthFactor;
  if (hasSunflowerNeighbour(state, index)) rate *= 1 + TUNING.sunflowerBonus;
  return rate;
}

export function plantPlot(state, index) {
  const plot = state.plots[index];
  if (plot.cropId) return { ok: false, message: 'Already planted here' };
  const crop = CROP_BY_ID[state.selectedCropId];
  if (!crop) return { ok: false, message: 'Pick a seed first' };
  if (state.coins < crop.cost) return { ok: false, message: `Not enough coins for ${crop.name} (${crop.cost})` };
  state.coins -= crop.cost;
  state.spent += crop.cost;
  plot.cropId = crop.id;
  plot.growth = 0;
  plot.prize = rollPrize(state.rng, TUNING.prizeChance);
  plot.weed = false;
  state.planted++;
  return { ok: true, message: plot.prize ? `Planted a lucky ${crop.name} seed!` : `Planted ${crop.name}` };
}

export function waterPlot(state, index) {
  const plot = state.plots[index];
  if (plot.moisture >= 0.99) return { ok: false, message: 'Soil is already soaked' };
  plot.moisture = Math.min(1, plot.moisture + TUNING.moistureWaterAmount);
  state.watered++;
  return { ok: true, message: 'Watered the soil' };
}

export function compostPlot(state, index) {
  const plot = state.plots[index];
  if (state.coins < TUNING.compostCost) return { ok: false, message: 'Not enough coins for compost' };
  if (plot.fertility >= 0.99) return { ok: false, message: 'Soil is already rich' };
  state.coins -= TUNING.compostCost;
  state.spent += TUNING.compostCost;
  plot.fertility = Math.min(1, plot.fertility + TUNING.compostAmount);
  return { ok: true, message: 'Compost fed the soil' };
}

export function removeWeed(state, index) {
  const plot = state.plots[index];
  if (!plot.weed) return { ok: false, message: 'No weed here' };
  plot.weed = false;
  return { ok: true, message: 'Weed pulled out' };
}

export function harvestPlot(state, index) {
  const plot = state.plots[index];
  if (!isMature(plot)) return { ok: false, message: 'Not ready yet' };
  const crop = CROP_BY_ID[plot.cropId];
  const value = crop.sell * (plot.prize ? TUNING.prizeMultiplier : 1);
  state.coins += value;
  state.earned += value;
  state.harvested++;
  state.basket[crop.id] = (state.basket[crop.id] || 0) + 1;
  const label = plot.prize ? `Prize ${crop.name}! +${value} coins` : `Harvested ${crop.name}! +${value} coins`;
  plot.cropId = null;
  plot.growth = 0;
  plot.prize = false;
  return { ok: true, message: label };
}

// One click on a plot: a ripe crop is always harvested first, otherwise
// the selected tool applies.
export function clickPlot(state, index) {
  const plot = state.plots[index];
  if (isMature(plot)) return harvestPlot(state, index);
  if (state.selectedTool === 'water') return waterPlot(state, index);
  if (state.selectedTool === 'compost') return compostPlot(state, index);
  if (state.selectedTool === 'weed') return removeWeed(state, index);
  return plantPlot(state, index);
}

// Advance one day: crops grow, soil dries or soaks, weeds may sprout,
// tomorrow's weather is drawn and the forecast rolls forward.
export function endDay(state) {
  if (state.over) return { ok: false, message: 'The season is over' };
  const today = WEATHER[state.weather];
  let grown = 0;
  let weeds = 0;
  for (let i = 0; i < state.plots.length; i++) {
    const plot = state.plots[i];
    if (plot.cropId && plot.growth < 1) {
      plot.growth = Math.min(1, plot.growth + growthRate(state, i));
      plot.fertility = Math.max(0, plot.fertility - TUNING.fertilityDrainPerDay);
      grown++;
    }
    plot.moisture = Math.max(0, Math.min(1, plot.moisture + today.moistureDelta));
    if (!plot.weed && rollWeed(state.rng, TUNING.weedSpawnChance)) {
      plot.weed = true;
      weeds++;
    }
  }
  state.weather = state.forecast;
  state.forecast = rollWeather(state.rng);
  state.day++;
  if (state.day > GOAL_DAY) {
    state.over = true;
    state.won = state.coins >= GOAL_COINS;
  }
  const weatherWord = state.weather === 'rainy' ? 'Rain watered every bed' : `A ${state.weather} day`;
  return {
    ok: true,
    message: state.over
      ? state.won
        ? `Day ${GOAL_DAY} done — ${state.coins} coins. Goal reached!`
        : `Day ${GOAL_DAY} done — ${state.coins} coins. Goal missed.`
      : `Day ${state.day} — ${weatherWord}${weeds > 0 ? `, ${weeds} weed${weeds > 1 ? 's' : ''} sprouted` : ''}`,
    grown,
    weeds,
  };
}

export function goalProgress(state) {
  return Math.min(1, state.coins / GOAL_COINS);
}

export function basketTotal(state) {
  return Object.values(state.basket).reduce((n, v) => n + v, 0);
}
