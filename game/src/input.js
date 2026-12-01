// Mossbell Garden — keyboard and mouse.
// One clear job: turn clicks and keys into game actions, and keep the
// hovered plot, the selected seed and the selected tool in sync with the UI.
// The hit regions below mirror the panel geometry in render.js exactly.

import { CROP_ORDER, TOOLS } from './config.js';
import { applyTool, buySeed, endDay, plotAtPoint } from './state.js';
import { sfx, toggleMute } from './audio.js';

function canvasPos(canvas, event) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - r.left) * (canvas.width / r.width),
    y: (event.clientY - r.top) * (canvas.height / r.height),
  };
}

// Seed-packet rows: x 22..222, first row at y 132, each 70 tall, 62 high.
function seedRowAt(x, y) {
  if (x < 22 || x > 222 || y < 132) return -1;
  const i = Math.floor((y - 132) / 70);
  if (i < 0 || i >= CROP_ORDER.length) return -1;
  if (y > 132 + i * 70 + 62) return -1;
  return i;
}

// The "+" buy button on a row's right side: x 176..214, y +36..+56.
function buyButtonAt(x, y) {
  const i = seedRowAt(x, y);
  if (i < 0) return -1;
  const rowY = 132 + i * 70;
  return x >= 176 && x <= 214 && y >= rowY + 36 && y <= rowY + 56 ? i : -1;
}

// Tool rows: x 1058..1258, first at y 114, each 48 tall, 40 high.
function toolRowAt(x, y) {
  if (x < 1058 || x > 1258 || y < 114) return -1;
  const i = Math.floor((y - 114) / 48);
  if (i < 0 || i >= 4) return -1;
  if (y > 114 + i * 48 + 40) return -1;
  return i;
}

function pickTool(game, i) {
  game.tool = ['plant', 'water', 'harvest', 'shovel'][i];
}

// Choosing a packet selects its seed and hands the player the trowel.
function selectSeed(game, i) {
  game.selectedSeed = CROP_ORDER[i];
  game.tool = 'plant';
  sfx.plant();
}

export function attachInput(canvas, game) {
  canvas.addEventListener('mousemove', (event) => {
    const p = canvasPos(canvas, event);
    game.hover = plotAtPoint(p.x, p.y);
  });

  canvas.addEventListener('mouseleave', () => { game.hover = -1; });

  canvas.addEventListener('click', (event) => {
    const p = canvasPos(canvas, event);
    // The End Day button (its rect is written by render.js each frame).
    const end = game.endDayRect;
    if (end && p.x >= end.x && p.x <= end.x + end.w && p.y >= end.y && p.y <= end.y + end.h) {
      endDay(game);
      sfx.day();
      return;
    }
    // The buy-seed "+" on a packet row.
    const buy = buyButtonAt(p.x, p.y);
    if (buy >= 0) {
      const before = game.coins;
      if (buySeed(game, CROP_ORDER[buy]) && game.coins < before) sfx.coin();
      else sfx.error();
      return;
    }
    // A seed packet: select that seed (and the trowel with it).
    const seed = seedRowAt(p.x, p.y);
    if (seed >= 0) {
      selectSeed(game, seed);
      return;
    }
    // A tool row.
    const tool = toolRowAt(p.x, p.y);
    if (tool >= 0) {
      pickTool(game, tool);
      return;
    }
    // A garden plot: use the current tool on it.
    const plot = plotAtPoint(p.x, p.y);
    if (plot >= 0) {
      const ok = applyTool(game, plot);
      if (ok) {
        if (game.tool === 'plant') sfx.plant();
        else if (game.tool === 'water') sfx.water();
        else if (game.tool === 'harvest') sfx.harvest();
        else if (game.tool === 'shovel') sfx.weed();
      } else {
        sfx.error();
      }
    }
  });

  window.addEventListener('keydown', (event) => {
    if (event.key === '1') game.tool = 'plant';
    else if (event.key === '2') game.tool = 'water';
    else if (event.key === '3') game.tool = 'harvest';
    else if (event.key === '4') game.tool = 'shovel';
    else if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      endDay(game);
      sfx.day();
    } else if (event.key.toLowerCase() === 'm') {
      const m = toggleMute();
      game.toasts.push({ text: m ? 'Sound off' : 'Sound on', kind: 'info', t: 0 });
    } else if (event.key === 'Tab') {
      event.preventDefault();
      const i = CROP_ORDER.indexOf(game.selectedSeed);
      game.selectedSeed = CROP_ORDER[(i + 1) % CROP_ORDER.length];
      game.tool = 'plant';
    }
  });
}
