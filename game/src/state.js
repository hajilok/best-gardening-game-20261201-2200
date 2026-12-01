// Mossbell Garden — the garden itself and the rules that move it.
// One clear job: own the plots, the wallet, the calendar and every action
// the player (or a staged screenshot) can take on them. Nothing here draws.

import {
  BEDS_COLS, BEDS_ROWS, BED_PLOTS, CLOUDY_CHANCE, CROPS, CROP_ORDER,
  DRY_GROWTH_RATE, GARDEN, GOAL_COINS, GOAL_DEADLINE_DAY,
  MOISTURE_DECAY_OTHER, MOISTURE_DECAY_SUNNY, MOISTURE_THRESHOLD, PLOT, PRIZE_FERTILITY, PRIZE_MOISTURE, RAIN_CHANCE,
  SEASONS, SEASON_FAVORED_RATE, SEASON_UNFAVORED_RATE, STARTING_COINS,
  STARTING_SEEDS, SUNFLOWER_NEIGHBOUR_BONUS, WATER_AMOUNT, WEED_SPAWN_CHANCE,
} from './config.js';
import { mulberry32 } from './random.js';

export function emptyPlot() {
  return { crop: null, growth: 0, moisture: 45, fertility: 80, weed: false, plantedDay: 0 };
}

export function newGame(seed = 20261201) {
  const plots = [];
  for (let i = 0; i < BEDS_ROWS * BEDS_COLS * BED_PLOTS; i++) plots.push(emptyPlot());
  return {
    seed,
    rng: mulberry32(seed),
    day: 1, // Day 1 of Spring; four 28-day seasons make a 112-day year.
    coins: STARTING_COINS,
    earned: 0, // coins earned from harvests — the goal counts this, not the wallet
    seeds: { ...STARTING_SEEDS },
    harvest: Object.fromEntries(CROP_ORDER.map((id) => [id, 0])),
    tool: 'plant',
    selectedSeed: 'radish',
    weather: 'sunny',
    tomorrow: 'sunny',
    plots,
    hover: -1,
    toasts: [],
    particles: [],
    floating: [], // "+22 coins" popups that drift up and fade
    goalDone: false,
    goalCelebrated: false,
    dayFlash: 0, // 0..1 overlay that sweeps in when the day changes
    watering: null, // {plot, t} while the can pours in a staged shot
    harvesting: null, // {plot, t} while a crop is picked in a staged shot
    timeOfDay: 'noon', // morning | noon | golden | dusk
    paused: false,
  };
}

// --- Calendar ---------------------------------------------------------------

export function seasonOf(day) {
  return SEASONS[Math.floor((day - 1) / 28) % 4];
}

export function dayInSeason(day) {
  return ((day - 1) % 28) + 1;
}

export function seasonIndexOf(day) {
  return Math.floor((day - 1) / 28) % 4;
}

// Growth 0..1 maps to a visible stage: sprout, young, mature, ready.
export function growthStage(plot) {
  if (!plot.crop) return -1;
  if (plot.growth >= 1) return 3;
  if (plot.growth >= 0.55) return 2;
  if (plot.growth >= 0.25) return 1;
  return 0;
}

// Plots sit 2x2 inside a bed; a plot's neighbours are its bed-mates.
export function neighboursOf(index) {
  const bed = Math.floor(index / BED_PLOTS);
  const out = [];
  for (let i = 0; i < BED_PLOTS; i++) {
    const j = bed * BED_PLOTS + i;
    if (j !== index) out.push(j);
  }
  return out;
}

// One day of growth for one plot, as a fraction of the crop's full time.
function growthRate(game, index) {
  const plot = game.plots[index];
  const crop = CROPS[plot.crop];
  const season = seasonOf(game.day);
  let rate = 1 / crop.days;
  rate *= crop.seasons.includes(season.id) ? SEASON_FAVORED_RATE : SEASON_UNFAVORED_RATE;
  if (plot.moisture < MOISTURE_THRESHOLD) rate *= DRY_GROWTH_RATE;
  if (plot.weed) rate *= 0.5;
  if (plot.fertility < 40) rate *= 0.6;
  for (const n of neighboursOf(index)) {
    const np = game.plots[n];
    if (np.crop === 'sunflower' && np.growth >= 0.55) {
      rate *= 1 + SUNFLOWER_NEIGHBOUR_BONUS;
      break;
    }
  }
  return rate;
}

export function rollWeather(game) {
  const r = game.rng();
  if (r < RAIN_CHANCE) return 'rain';
  if (r < RAIN_CHANCE + CLOUDY_CHANCE) return 'cloudy';
  return 'sunny';
}

// --- Feedback: toasts, particles, floating text -----------------------------

export function toast(game, text, kind = 'info') {
  game.toasts.push({ text, kind, t: 0 });
  if (game.toasts.length > 4) game.toasts.shift();
}

export function burst(game, x, y, color, n = 10) {
  for (let i = 0; i < n; i++) {
    game.particles.push({
      x, y,
      vx: (game.rng() - 0.5) * 90,
      vy: -game.rng() * 90 - 20,
      life: 0.7 + game.rng() * 0.5,
      t: 0,
      color,
      size: 2 + game.rng() * 3.5,
    });
  }
}

export function floatText(game, x, y, text, color = '#fff8e0') {
  game.floating.push({ x, y, text, color, t: 0 });
}

// --- Player actions: each answers at once -----------------------------------

export function plantSeed(game, index) {
  const plot = game.plots[index];
  if (plot.crop) {
    toast(game, 'That plot is already planted', 'warn');
    return false;
  }
  const id = game.selectedSeed;
  if ((game.seeds[id] ?? 0) <= 0) {
    toast(game, `No ${CROPS[id].name} seeds left — buy more`, 'warn');
    return false;
  }
  game.seeds[id]--;
  plot.crop = id;
  plot.growth = 0.05;
  plot.plantedDay = game.day;
  plot.fertility = Math.max(20, plot.fertility - 8);
  const c = plotCenter(index);
  burst(game, c.x, c.y - 10, '#7fc24a', 8);
  toast(game, `${CROPS[id].name} planted — ready in ~${CROPS[id].days} days`);
  return true;
}

export function waterPlot(game, index) {
  const plot = game.plots[index];
  plot.moisture = Math.min(100, plot.moisture + WATER_AMOUNT);
  const c = plotCenter(index);
  for (let i = 0; i < 14; i++) {
    game.particles.push({
      x: c.x - 30 + game.rng() * 60,
      y: c.y - 70,
      vx: (game.rng() - 0.5) * 30,
      vy: 120 + game.rng() * 60,
      life: 0.55,
      t: 0,
      color: '#7ec8f2',
      size: 2.5 + game.rng() * 2,
    });
  }
  return true;
}

export function harvestPlot(game, index) {
  const plot = game.plots[index];
  if (!plot.crop || plot.growth < 1) {
    toast(game, 'Nothing ripe here yet', 'warn');
    return false;
  }
  const crop = CROPS[plot.crop];
  // A well-tended crop — rich soil and a moist bed — pays double.
  const bonus = plot.fertility >= PRIZE_FERTILITY && plot.moisture >= PRIZE_MOISTURE ? 1 : 0;
  const value = crop.sell * (1 + bonus);
  game.coins += value;
  game.earned += value;
  game.harvest[plot.crop]++;
  const c = plotCenter(index);
  burst(game, c.x, c.y - 20, crop.color, 14);
  floatText(game, c.x, c.y - 34, `+${value} coins`, '#ffe066');
  toast(game, `Harvested ${crop.name}${bonus ? ' — prize crop, double pay!' : ''}! +${value} coins`);
  plot.crop = null;
  plot.growth = 0;
  plot.fertility = Math.max(15, plot.fertility - 12);
  if (game.earned >= GOAL_COINS && !game.goalDone) {
    game.goalDone = true;
    toast(game, 'Goal reached! Mossbell Market loves your garden', 'goal');
  }
  return true;
}

export function clearWeed(game, index) {
  const plot = game.plots[index];
  if (!plot.weed) {
    toast(game, 'No weeds here', 'warn');
    return false;
  }
  plot.weed = false;
  const c = plotCenter(index);
  burst(game, c.x, c.y - 8, '#8a9a5b', 8);
  toast(game, 'Weed pulled — the bed breathes again');
  return true;
}

export function compostPlot(game, index) {
  const plot = game.plots[index];
  if (plot.crop) {
    toast(game, 'Compost goes on empty soil', 'warn');
    return false;
  }
  plot.fertility = Math.min(100, plot.fertility + 45);
  plot.moisture = Math.min(100, plot.moisture + 10);
  const c = plotCenter(index);
  burst(game, c.x, c.y - 6, '#a9803e', 10);
  toast(game, 'Compost fed the soil — fertility restored');
  return true;
}

export function buySeed(game, id) {
  const crop = CROPS[id];
  if (game.coins < crop.seedPrice) {
    toast(game, `Not enough coins for ${crop.name} seeds`, 'warn');
    return false;
  }
  game.coins -= crop.seedPrice;
  game.seeds[id] = (game.seeds[id] ?? 0) + 1;
  toast(game, `Bought 1 ${crop.name} seed for ${crop.seedPrice} coins`);
  return true;
}

export function applyTool(game, index) {
  if (index < 0 || index >= game.plots.length) return false;
  switch (game.tool) {
    case 'plant': return plantSeed(game, index);
    case 'water': return waterPlot(game, index);
    case 'harvest': return harvestPlot(game, index);
    case 'shovel': {
      const plot = game.plots[index];
      return plot.weed ? clearWeed(game, index) : compostPlot(game, index);
    }
    default: return false;
  }
}

// --- The day that ends cleanly ----------------------------------------------

export function endDay(game) {
  // Overnight growth happens first: water and soil carry between days.
  for (let i = 0; i < game.plots.length; i++) {
    const plot = game.plots[i];
    if (plot.crop && plot.growth < 1) {
      plot.growth = Math.min(1, plot.growth + growthRate(game, i));
    }
    plot.moisture = Math.max(0, plot.moisture - (game.weather === 'sunny' ? MOISTURE_DECAY_SUNNY : MOISTURE_DECAY_OTHER));
    if (game.weather === 'rain') plot.moisture = 100;
    if (!plot.crop && !plot.weed && game.rng() < WEED_SPAWN_CHANCE) plot.weed = true;
  }
  game.day += 1;
  game.weather = game.tomorrow;
  game.tomorrow = rollWeather(game);
  game.dayFlash = 1;
  const ripe = game.plots.filter((p) => p.crop && p.growth >= 1).length;
  toast(game, `Day ${game.day} — ${seasonOf(game.day).name} ${dayInSeason(game.day)}/28, ${game.weather}${ripe ? ` · ${ripe} crop${ripe > 1 ? 's' : ''} ripe!` : ''}`);
  return true;
}

// --- Geometry: shared by input and render -----------------------------------

export function plotRect(index) {
  const bed = Math.floor(index / BED_PLOTS);
  const br = Math.floor(bed / BEDS_COLS);
  const bc = bed % BEDS_COLS;
  const within = index % BED_PLOTS;
  const pr = Math.floor(within / 2);
  const pc = within % 2;
  const bx = GARDEN.x + bc * (GARDEN.bedW + GARDEN.gapX);
  const by = GARDEN.y + br * (GARDEN.bedH + GARDEN.gapY);
  return {
    x: bx + 8 + pc * (PLOT.w + PLOT.gap),
    y: by + 10 + pr * (PLOT.h + PLOT.gap),
    w: PLOT.w,
    h: PLOT.h,
    bedX: bx,
    bedY: by,
    bedW: GARDEN.bedW,
    bedH: GARDEN.bedH,
  };
}

export function plotCenter(index) {
  const r = plotRect(index);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

export function plotAtPoint(px, py) {
  for (let i = 0; i < BEDS_ROWS * BEDS_COLS * BED_PLOTS; i++) {
    const r = plotRect(i);
    if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) return i;
  }
  return -1;
}

// --- Frame-by-frame effects ---------------------------------------------------

export function updateFx(game, dt) {
  game.dayFlash = Math.max(0, game.dayFlash - dt * 1.4);
  for (const p of game.particles) {
    p.t += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 160 * dt;
  }
  game.particles = game.particles.filter((p) => p.t < p.life);
  for (const f of game.floating) {
    f.t += dt;
    f.y -= 34 * dt;
  }
  game.floating = game.floating.filter((f) => f.t < 1.2);
  for (const t of game.toasts) t.t += dt;
  game.toasts = game.toasts.filter((t) => t.t < 4.5);
  if (game.watering) game.watering.t += dt;
  if (game.harvesting) game.harvesting.t += dt;
}
