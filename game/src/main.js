// Mossbell Garden — bootstrap and game loop.
// One job: wire the modules together. Owns the canvas, the animation
// frame, the toast clock and the test hooks; the rules live in state.js
// and the pictures live in render.js.

import { CANVAS_WIDTH, CANVAS_HEIGHT, CROP_BY_ID, TOOLS } from './config.js';
import { createState, clickPlot, endDay, notify } from './state.js';
import { drawGame } from './render.js';
import { attachInput } from './input.js';
import { SoundFX } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('garden');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') || '', 10);

const state = createState(Number.isFinite(seedParam) ? seedParam : 20261201);
const sfx = new SoundFX();

const ui = {
  mouse: null,
  hoverPlot: null,
  watering: false,
  dusk: false,
  muted: false,
  now: 0,
};

function stampToasts() {
  for (const toast of state.toasts) {
    if (toast.born === undefined) toast.born = ui.now;
  }
}

function say(text) {
  notify(state, text);
  stampToasts();
}

function playFor(result, action) {
  if (!result.ok) {
    sfx.denied();
    return;
  }
  if (action === 'plant') sfx.plant();
  else if (action === 'water') sfx.water();
  else if (action === 'harvest') {
    if (result.message.startsWith('Prize')) sfx.prize();
    else sfx.harvest();
  }
}

const handlers = {
  onPlot(index) {
    sfx.resume();
    const before = state.plots[index];
    const wasMature = before.cropId !== null && before.growth >= 1;
    if (state.selectedTool === 'water') ui.watering = true;
    const result = clickPlot(state, index);
    say(result.message);
    if (result.ok) {
      if (wasMature) playFor(result, 'harvest');
      else if (state.selectedTool === 'water') playFor(result, 'water');
      else if (state.selectedTool === 'plant') playFor(result, 'plant');
    } else {
      playFor(result, 'denied');
    }
    window.setTimeout(() => {
      ui.watering = false;
    }, 450);
  },
  onSeed(cropId) {
    sfx.resume();
    const crop = CROP_BY_ID[cropId];
    say(`Seed selected: ${crop ? crop.name : cropId}`);
  },
  onTool(toolId) {
    sfx.resume();
    const tool = TOOLS.find((t) => t.id === toolId);
    say(`Tool: ${tool ? tool.name : toolId}`);
  },
  onEndDay() {
    sfx.resume();
    const result = endDay(state);
    say(result.message);
    if (result.ok) sfx.endDay();
  },
  onMute() {
    ui.muted = !ui.muted;
    sfx.muted = ui.muted;
    say(ui.muted ? 'Sound off' : 'Sound on');
  },
  onRestart() {
    const fresh = createState(state.seed);
    Object.assign(state, fresh);
    ui.dusk = false;
    say('A new season begins — Day 1');
  },
  onHover() {},
};

attachInput(canvas, state, ui, handlers);

// Deterministic screenshot scene, if requested: ?shot=cover|harvest|rain|dusk
let shotApplied = false;
if (shotName) {
  shotApplied = applyShot(shotName, state, ui);
  if (shotApplied) document.title = `Mossbell Garden — ${shotName}`;
}

function frame(now) {
  ui.now = now;
  stampToasts();
  drawGame(ctx, state, ui);
  window.requestAnimationFrame(frame);
}

window.requestAnimationFrame(frame);

// Test and screenshot hooks: the page's own state, exposed for play tests.
window.__game = {
  state,
  ui,
  clickPlot: (index) => handlers.onPlot(index),
  endDay: () => handlers.onEndDay(),
  selectSeed: (cropId) => {
    state.selectedCropId = cropId;
    state.selectedTool = 'plant';
  },
  selectTool: (toolId) => {
    state.selectedTool = toolId;
  },
  shot: shotName,
  shotApplied,
  canvasSize: { width: CANVAS_WIDTH, height: CANVAS_HEIGHT },
};
