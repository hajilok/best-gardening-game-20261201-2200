// Mossbell Garden — keyboard and mouse.
// One clear job: translate clicks and keys into game actions, and keep the
// hovered plot, the selected seed and the selected tool in sync with the UI.

import { CROPS, CROP_ORDER, TOOLS } from './config.js';
import { applyTool, buySeed, endDay, plotAtPoint } from './state.js';
import { sfx, toggleMute } from './audio.js';

function canvasPos(canvas, event) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - r.left) * (canvas.width / r.width),
    y: (event.clientY - r.top) * (canvas.height / r.height),
  };
}

// Seed-packet rows live at x 22..222, y 132 + i*70, height 62 (see render.js).
function seedRowAt(x, y) {
  if (x < 22 || x > 222 || y < 132) return -1;
  const i = Math.floor((y - 132) / 70);
  if (i < 0 || i >= CROP_ORDER.length) return -1;
  if (y > 132 + i * 70 + 62) return -1;
  return i;
}

// The "+" buy button sits at the row's right side, y +36..y +56, x 176..214.
function buyButtonAt(x, y) {
  const i = seedRowAt(x, y);
  if (i < 0) return -1;
  const rowY = 132 + i * 70;
  return x >= 176 && x <= 214 && y >= rowY + 36 && y <= rowY + 56 ? i : -1;
}

// Tool rows live at x 1058..1258, y 114 + i*48, height 40 (see render.js).
function toolRowAt(x, y) {
  if (x < 1058 || x > 1258 || y < 114) return -1;
  const i = Math.floor((y - 114) / 48);
  if (i < 0 || i >= 4) return -1;
  if (y > 114 + i * 48 + 40) return -1;
  return i;
}

export function attachInput(canvas, game) {
  canvas.addEventListener('mousemove', (event) => {
    const p = canvasPos(canvas, event);
    game.hover = plotAtPoint(p.x, p.y);
  });

  canvas.addEventListener('mouseleave', () => { game.hover = -1; });

  canvas.addEventListener('click', (event) => {
    const p = canvasPos(canvas, event);
    // End Day button.
    const end = game.endDayRect;
    if (end && p.x >= end.x && p.x <= end.x + end.w && p.y >= end.y && p.y <= end.y + end.h) {
      endDay(game);
      sfx.day();
      return;
    }
    // Buy-seed "+" button.
    const buy = buyButtonAt(p.x, p.y);
    if (buy >= 0) {
      const before = game.coins;
      if (buySeed(game, CROP_ORDER[buy]) && game.coins < before) sfx.coin();
      else sfx.error();
      return;
    }
    // Seed packet: select the seed (and the trowel with it).
    const seed = seedRowAt(p.x, p.y);
    if (seed >= 0) {
      game.selectedSeed = CROP_ORDER[seed];
      game.tool = 'plant';
      sfx.plant();
      return;
    }
    // Tool row.
    const tool = toolRowAt(p.x, p.y);
    if (tool >= 0) {
      game.tool = ['plant', 'water', 'harvest', 'shovel'][tool];
      return;
    }
    // A garden plot.
    const plot = plotAtPoint(p.x, p.y);
    if (plot >= 0) {
      const ok = applyTool(game, plot);
      if (ok) {
        if (game.tool === 'plant') sfx.plant();
        if (game.tool === 'water') sfx.water();
        if (game.tool === 'harvest') sfx.harvest();
        if (game.tool === 'shovel') sfx.weed();
      } else sfx.error();
    }
  });

  window.addEventListener('keydown', (event) => {
    if (event.key === '1') game.tool = 'plant';
    else if (event.key === '2') game.tool = 'water';
    else if (event.key === '3') game.tool = 'harvest';
    else if (event.key === '4') game.tool = 'shovel';
    else if (event.key === ' ') { event.preventDefault(); endDay(game); sfx.day(); }
    else if (event.key === 'Enter') { endDay(game); sfx.day(); }
    else if (event.key.toLowerCase() === 'm') { const m = toggleMute(); game.toasts.push({ text: m ? 'Sound off' : 'Sound on', kind: 'info', t: 0 }); }
    else if (event.key === 'Tab') {
      event.preventDefault();
      const i = CROP_ORDER.indexOf(game.selectedSeed);
      game.selectedSeed = CROP_ORDER[(i + 1) % CROP_ORDER.length];
      game.tool = 'plant';
    }
  });
}
