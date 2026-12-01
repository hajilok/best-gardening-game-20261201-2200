// Mossbell Garden — entry point: the game loop and the wiring.
// One clear job: own the canvas, the clock and the first frame. Everything
// else (rules, drawing, input, sound, staged shots) lives in its own module.

import { CANVAS_H, CANVAS_W } from './config.js';
import { newGame, updateFx } from './state.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { applyShot, seedFromUrl, shotFromUrl } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

// A staged scene (?shot=cover|harvest|rain|dusk) pre-grows the garden for
// screenshots; plain loads start a fresh Day 1 of Spring.
const game = newGame(seedFromUrl());
const shot = shotFromUrl();
if (shot) applyShot(game, shot);
attachInput(canvas, game);

const status = document.getElementById('status');
let last = performance.now();
let announced = '';

function ripeCrops(game) {
  return game.plots.filter((p) => p.crop && p.growth >= 1).length;
}

// The one-line status screen readers announce as the garden changes.
function announce() {
  const line = `Day ${game.day}, ${game.coins} coins, ${ripeCrops(game)} crops ripe.`;
  if (line !== announced) {
    announced = line;
    status.textContent = line;
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  updateFx(game, dt);
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  render(ctx, game, now);
  announce();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
