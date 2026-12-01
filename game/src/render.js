// Mossbell Garden — everything the eye sees.
// One clear job: draw the sky, hills, beds, plants, gardener and HUD on one
// canvas, with a warm palette and a dense foreground so no screenshot ever
// shows an empty grid. All art is procedural — no image files, nothing to fetch.

import {
  BEDS_COLS, BEDS_ROWS, BED_PLOTS, CANVAS_H, CANVAS_W, CROPS, CROP_ORDER,
  GARDEN, GOAL_COINS, MOISTURE_THRESHOLD, SEASONS, TOOLS, TOOL_ORDER, WEATHERS,
} from './config.js';
import { dayInSeason, growthStage, plotCenter, plotRect, seasonIndexOf, seasonOf } from './state.js';
import { mulberry32 } from './random.js';

// Fixed scenery seed: clouds, wildflowers, butterflies and fireflies sit in
// the same place on every load, so screenshots are reproducible.
const DECOR = mulberry32(4242);
const CLOUDS = Array.from({ length: 5 }, (_, i) => ({
  x: 280 + DECOR() * 700, y: 84 + DECOR() * 90, s: 0.7 + DECOR() * 0.7, v: 4 + DECOR() * 6, i,
}));
const FLOWERS = Array.from({ length: 26 }, () => ({
  x: 258 + DECOR() * 770, y: 742 + DECOR() * 44,
  c: ['#ff8fb3', '#ffd94a', '#ffffff', '#c9a7eb'][Math.floor(DECOR() * 4)],
  s: 2.5 + DECOR() * 2,
}));
const BUTTERFLIES = Array.from({ length: 3 }, (_, i) => ({
  x: 340 + i * 220, y: 260 + i * 40, t: i * 2.1, c: ['#ffd94a', '#ff9ecf', '#b8a7ff'][i],
}));
const FIREFLIES = Array.from({ length: 14 }, () => ({
  x: 270 + DECOR() * 740, y: 340 + DECOR() * 360, t: DECOR() * 6,
}));

// --- Small canvas helpers ---------------------------------------------------

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function text(ctx, s, x, y, font, color, align = 'left', baseline = 'alphabetic') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillText(s, x, y);
}

// --- Sky, hills, fence ------------------------------------------------------

function drawSky(ctx, game, now) {
  const season = seasonOf(game.day);
  const tod = game.timeOfDay;
  const top = tod === 'dusk' ? '#5a5a94' : tod === 'golden' ? '#f7b267' : season.sky[0];
  const bot = tod === 'dusk' ? '#e8907c' : tod === 'golden' ? '#fde6a8' : season.sky[1];
  const g = ctx.createLinearGradient(0, 64, 0, 330);
  g.addColorStop(0, top);
  g.addColorStop(1, bot);
  ctx.fillStyle = g;
  ctx.fillRect(240, 64, CANVAS_W - 240 - 244, 266);

  // Sun by time of day — a pale moon at dusk.
  const sunX = tod === 'morning' ? 330 : tod === 'noon' ? 640 : tod === 'golden' ? 940 : 980;
  const sunY = tod === 'dusk' ? 130 : tod === 'golden' ? 190 : 120;
  if (tod === 'dusk') {
    ctx.fillStyle = '#fdf6d8';
    circle(ctx, sunX, sunY, 26);
    ctx.fillStyle = '#e8e0b8';
    circle(ctx, sunX - 8, sunY - 5, 6);
    circle(ctx, sunX + 7, sunY + 8, 4);
  } else {
    ctx.fillStyle = tod === 'golden' ? '#ff9a3d' : '#ffd94a';
    circle(ctx, sunX, sunY, 30);
    ctx.fillStyle = 'rgba(255,217,74,0.25)';
    circle(ctx, sunX, sunY, 44);
  }

  // Drifting clouds: seeded start, slow drift with the clock (now is in ms).
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  for (const c of CLOUDS) {
    const cx = 250 + (((c.x - 250 + (now / 1000) * c.v) % 780) + 780) % 780;
    ellipse(ctx, cx, c.y, 34 * c.s, 13 * c.s);
    ellipse(ctx, cx + 22 * c.s, c.y + 4, 24 * c.s, 10 * c.s);
    ellipse(ctx, cx - 24 * c.s, c.y + 5, 22 * c.s, 9 * c.s);
  }

  // Rolling hills in the season's green, with a pale highlight ridge.
  ctx.fillStyle = season.hill;
  ctx.beginPath();
  ctx.moveTo(240, 330);
  ctx.quadraticCurveTo(480, 250, 700, 312);
  ctx.quadraticCurveTo(880, 262, 1036, 318);
  ctx.lineTo(1036, 330);
  ctx.lineTo(240, 330);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.moveTo(240, 330);
  ctx.quadraticCurveTo(520, 272, 760, 322);
  ctx.lineTo(240, 330);
  ctx.closePath();
  ctx.fill();

  // Picket fence along the back of the garden.
  ctx.fillStyle = '#e8dcc0';
  ctx.fillRect(244, 296, 788, 7);
  for (let x = 252; x < 1030; x += 26) {
    ctx.fillRect(x, 276, 12, 27);
    ctx.beginPath();
    ctx.moveTo(x, 276); ctx.lineTo(x + 6, 268); ctx.lineTo(x + 12, 276);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(244, 301, 788, 2);
}

// --- Plants: one recognisable drawing per crop, at every stage -------------

function drawSprout(ctx, x, y, leaf, s) {
  ctx.strokeStyle = leaf; ctx.lineWidth = 2.4 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - 4 * s, y - 8 * s, x - 9 * s, y - 12 * s); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 4 * s, y - 8 * s, x + 9 * s, y - 12 * s); ctx.stroke();
  ctx.fillStyle = leaf;
  ellipse(ctx, x - 9 * s, y - 13 * s, 4.5 * s, 2.6 * s);
  ellipse(ctx, x + 9 * s, y - 13 * s, 4.5 * s, 2.6 * s);
}

function drawPlant(ctx, crop, stage, x, y, s, now) {
  const leaf = crop.leaf;
  const sway = Math.sin(now / 900 + x * 0.05) * 1.5;
  ctx.save();
  ctx.translate(sway, 0);
  if (crop.id === 'sunflower') {
    // Tall stalk with a big yellow head — the garden's exclamation mark.
    const h = [26, 46, 66, 84][stage] * s;
    ctx.strokeStyle = '#4e8f3c'; ctx.lineWidth = 4 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - h); ctx.stroke();
    ctx.fillStyle = leaf;
    ellipse(ctx, x - 12 * s, y - h * 0.45, 11 * s, 5 * s);
    ellipse(ctx, x + 12 * s, y - h * 0.6, 11 * s, 5 * s);
    if (stage >= 1) {
      const hx = x, hy = y - h - 6 * s;
      ctx.fillStyle = '#f5b81e';
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        ellipse(ctx, hx + Math.cos(a) * 13 * s, hy + Math.sin(a) * 13 * s, 6.5 * s, 3.4 * s);
      }
      ctx.fillStyle = stage >= 3 ? '#7a4a1f' : '#8a5a2b';
      circle(ctx, hx, hy, 9 * s);
      if (stage >= 3) {
        ctx.fillStyle = '#ffd94a';
        circle(ctx, hx - 3 * s, hy - 2 * s, 1.6 * s);
        circle(ctx, hx + 3 * s, hy + 2 * s, 1.6 * s);
      }
    }
  } else if (crop.id === 'pumpkin') {
    // Sprawling leaves with orange orbs resting on the soil.
    ctx.fillStyle = leaf;
    ellipse(ctx, x - 16 * s, y - 8 * s, 15 * s, 8 * s);
    ellipse(ctx, x + 14 * s, y - 10 * s, 14 * s, 8 * s);
    ellipse(ctx, x, y - 14 * s, 12 * s, 7 * s);
    if (stage >= 2) {
      ctx.fillStyle = crop.color;
      circle(ctx, x - 12 * s, y - 4 * s, 9 * s);
      if (stage >= 3) {
        circle(ctx, x + 13 * s, y - 3 * s, 11 * s);
        ctx.strokeStyle = '#c85f0e'; ctx.lineWidth = 1.6 * s;
        ctx.beginPath(); ctx.arc(x + 13 * s, y - 3 * s, 11 * s, -0.6, 0.9); ctx.stroke();
        ctx.beginPath(); ctx.arc(x + 13 * s, y - 3 * s, 11 * s, Math.PI - 0.9, Math.PI + 0.6); ctx.stroke();
        ctx.fillStyle = '#fff3c4';
        circle(ctx, x + 9 * s, y - 7 * s, 2 * s);
      }
    }
    if (stage === 0) drawSprout(ctx, x, y, leaf, s);
  } else if (crop.id === 'tomato') {
    // Vine on a stake, red fruits swelling with the stage.
    ctx.strokeStyle = '#8a6d3b'; ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.moveTo(x + 14 * s, y); ctx.lineTo(x + 14 * s, y - 46 * s); ctx.stroke();
    ctx.strokeStyle = '#3e8e41'; ctx.lineWidth = 3.4 * s; ctx.lineCap = 'round';
    const h = [16, 28, 40, 48][stage] * s;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - 6 * s, y - h * 0.6, x + 2 * s, y - h); ctx.stroke();
    ctx.fillStyle = leaf;
    for (let i = 0; i < 3 + stage; i++) {
      ellipse(ctx, x - 10 * s + i * 8 * s, y - 10 * s - i * 7 * s, 7 * s, 4 * s);
    }
    if (stage >= 2) {
      ctx.fillStyle = stage >= 3 ? crop.color : '#e8836b';
      circle(ctx, x - 8 * s, y - 22 * s, 5.5 * s);
      circle(ctx, x + 6 * s, y - 30 * s, 5.5 * s);
      if (stage >= 3) {
        circle(ctx, x - 1 * s, y - 16 * s, 6.5 * s);
        ctx.fillStyle = '#fff3c4';
        circle(ctx, x - 3 * s, y - 18 * s, 1.8 * s);
      }
    }
    if (stage === 0) drawSprout(ctx, x, y, leaf, s);
  } else if (crop.id === 'lettuce') {
    // Layered green ruffles.
    const r = [7, 12, 17, 21][stage] * s;
    ctx.fillStyle = '#5da83a';
    circle(ctx, x, y - r * 0.5, r);
    ctx.fillStyle = crop.color;
    circle(ctx, x - r * 0.4, y - r * 0.7, r * 0.75);
    circle(ctx, x + r * 0.4, y - r * 0.7, r * 0.75);
    ctx.fillStyle = '#a8d97a';
    circle(ctx, x, y - r * 0.9, r * 0.55);
    if (stage === 0) drawSprout(ctx, x, y, leaf, s);
  } else if (crop.id === 'carrot') {
    // Feathery tops; the orange shoulder shows when ready.
    ctx.strokeStyle = leaf; ctx.lineWidth = 2.6 * s; ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(x, y - 2 * s);
      ctx.quadraticCurveTo(x + i * 6 * s, y - 16 * s, x + i * 9 * s, y - (20 + Math.abs(i) * -2) * s);
      ctx.stroke();
    }
    if (stage >= 3) {
      ctx.fillStyle = crop.color;
      ctx.beginPath();
      ctx.moveTo(x - 8 * s, y - 2 * s);
      ctx.quadraticCurveTo(x - 6 * s, y + 8 * s, x, y + 9 * s);
      ctx.quadraticCurveTo(x + 6 * s, y + 8 * s, x + 8 * s, y - 2 * s);
      ctx.closePath(); ctx.fill();
    }
    if (stage === 0) drawSprout(ctx, x, y, leaf, s);
  } else {
    // Radish: leaves up, red bulb half-buried when ready.
    ctx.strokeStyle = leaf; ctx.lineWidth = 2.6 * s; ctx.lineCap = 'round';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(x, y - 2 * s);
      ctx.quadraticCurveTo(x + i * 7 * s, y - 14 * s, x + i * 11 * s, y - (18 - Math.abs(i) * 3) * s);
      ctx.stroke();
    }
    if (stage >= 2) {
      ctx.fillStyle = stage >= 3 ? crop.color : '#e88a94';
      circle(ctx, x, y - 1 * s, 7 * s);
      ctx.fillStyle = '#fff3c4';
      circle(ctx, x - 2.5 * s, y - 3 * s, 1.8 * s);
    }
    if (stage === 0) drawSprout(ctx, x, y, leaf, s);
  }
  // Ripe sparkle so the eye finds harvests at a glance.
  if (stage >= 3) {
    ctx.fillStyle = 'rgba(255,240,150,0.95)';
    const tw = 0.6 + 0.4 * Math.sin(now / 240 + x);
    ctx.save(); ctx.globalAlpha = tw;
    ctx.fillRect(x + 16 * s, y - 34 * s, 2.4, 2.4);
    ctx.fillRect(x - 20 * s, y - 22 * s, 2, 2);
    ctx.restore();
  }
  ctx.restore();
}

// --- Beds -------------------------------------------------------------------

// Soil reads dark and rich when wet, pale when thirsty — moisture you can see.
function soilColor(moisture) {
  if (moisture > 55) return '#4a3220';
  if (moisture > 30) return '#5d4128';
  return '#7a5a38';
}

function drawBeds(ctx, game, now) {
  for (let bed = 0; bed < BEDS_ROWS * BEDS_COLS; bed++) {
    const br = Math.floor(bed / BEDS_COLS);
    const bc = bed % BEDS_COLS;
    const bx = GARDEN.x + bc * (GARDEN.bedW + GARDEN.gapX);
    const by = GARDEN.y + br * (GARDEN.bedH + GARDEN.gapY);
    // Wooden bed frame with a grass rim.
    ctx.fillStyle = '#7fae62';
    rr(ctx, bx - 5, by - 5, GARDEN.bedW + 10, GARDEN.bedH + 10, 10);
    ctx.fill();
    ctx.fillStyle = '#8a6d3b';
    rr(ctx, bx, by, GARDEN.bedW, GARDEN.bedH, 8);
    ctx.fill();
    ctx.fillStyle = '#a9803e';
    rr(ctx, bx + 3, by + 3, GARDEN.bedW - 6, GARDEN.bedH - 6, 6);
    ctx.fill();
    for (let i = 0; i < BED_PLOTS; i++) {
      const index = bed * BED_PLOTS + i;
      const plot = game.plots[index];
      const r = plotRect(index);
      ctx.fillStyle = soilColor(plot.moisture);
      rr(ctx, r.x, r.y, r.w, r.h, 7);
      ctx.fill();
      // Soil texture dots, seeded per plot so they never jump around.
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      const dotRng = mulberry32(9000 + index);
      for (let d = 0; d < 9; d++) {
        circle(ctx, r.x + 8 + dotRng() * (r.w - 16), r.y + 8 + dotRng() * (r.h - 16), 1.6);
      }
      // Low fertility shows as pale, cracked soil on empty plots.
      if (plot.fertility < 40 && !plot.crop) {
        ctx.strokeStyle = 'rgba(220,200,150,0.5)'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(r.x + 14, r.y + 20); ctx.lineTo(r.x + 40, r.y + 26); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(r.x + 60, r.y + 44); ctx.lineTo(r.x + 88, r.y + 38); ctx.stroke();
      }
      if (plot.crop) {
        drawPlant(ctx, CROPS[plot.crop], growthStage(plot), r.x + r.w / 2, r.y + r.h - 12, 1.05, now);
      }
      if (plot.weed) {
        ctx.strokeStyle = '#6d7d2e'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
        for (const [ox, oy] of [[-26, -8], [26, -6], [0, -14]]) {
          ctx.beginPath(); ctx.moveTo(r.x + r.w / 2 + ox, r.y + r.h - 8);
          ctx.quadraticCurveTo(r.x + r.w / 2 + ox - 4, r.y + r.h - 22, r.x + r.w / 2 + ox + 4, r.y + r.h - 30 + oy * 0.4);
          ctx.stroke();
        }
        text(ctx, '✿ weed', r.x + r.w / 2, r.y + 14, 'bold 10px system-ui, sans-serif', '#d8e6a0', 'center');
      }
      // Moisture bar along the plot's bottom edge: blue when wet, amber when dry.
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      rr(ctx, r.x + 8, r.y + r.h - 9, r.w - 16, 5, 2.5); ctx.fill();
      ctx.fillStyle = plot.moisture < MOISTURE_THRESHOLD ? '#f2a541' : '#5fb7e8';
      rr(ctx, r.x + 8, r.y + r.h - 9, (r.w - 16) * (plot.moisture / 100), 5, 2.5); ctx.fill();
      // Hover ring, or a golden glow on plots ready to harvest.
      if (game.hover === index) {
        ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 3;
        rr(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 9); ctx.stroke();
      } else if (plot.crop && plot.growth >= 1) {
        ctx.strokeStyle = 'rgba(255,224,102,0.85)'; ctx.lineWidth = 2.5;
        rr(ctx, r.x - 1, r.y - 1, r.w + 2, r.h + 2, 8); ctx.stroke();
      }
    }
  }
}

// --- The gardener, watering can in hand -------------------------------------

function drawGardener(ctx, game, now) {
  const gx = 320, gy = 792; // feet on the grass at the garden's left edge
  const watering = game.tool === 'water';
  const target = game.watering ? plotCenter(game.watering.plot)
    : game.hover >= 0 ? plotCenter(game.hover) : null;
  ctx.save();
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ellipse(ctx, gx, gy - 2, 34, 7);
  // Legs + boots.
  ctx.fillStyle = '#5a4632';
  ctx.fillRect(gx - 13, gy - 34, 10, 30);
  ctx.fillRect(gx + 3, gy - 34, 10, 30);
  ctx.fillStyle = '#7a5a38';
  rr(ctx, gx - 15, gy - 8, 14, 8, 3); ctx.fill();
  rr(ctx, gx + 1, gy - 8, 14, 8, 3); ctx.fill();
  // Apron + shirt.
  ctx.fillStyle = '#f2e6c8';
  rr(ctx, gx - 17, gy - 72, 34, 42, 8); ctx.fill();
  ctx.fillStyle = '#3f7d4e';
  rr(ctx, gx - 15, gy - 62, 30, 34, 6); ctx.fill();
  ctx.fillStyle = '#f2e6c8';
  ctx.fillRect(gx - 17, gy - 72, 34, 8);
  // Head + straw hat.
  ctx.fillStyle = '#f0c8a0';
  circle(ctx, gx, gy - 82, 13);
  ctx.fillStyle = '#e8c96a';
  ellipse(ctx, gx, gy - 90, 22, 6);
  ctx.fillStyle = '#d9a83f';
  ellipse(ctx, gx, gy - 94, 12, 7);
  ctx.fillStyle = '#3f7d4e';
  ctx.fillRect(gx - 12, gy - 97, 24, 3);
  // Smile + eyes.
  ctx.fillStyle = '#333';
  circle(ctx, gx - 5, gy - 84, 1.4);
  circle(ctx, gx + 5, gy - 84, 1.4);
  ctx.strokeStyle = '#333'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(gx, gy - 79, 4, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  // Right arm + watering can, tilted while watering.
  const armAngle = watering ? -0.9 : -0.25;
  ctx.save();
  ctx.translate(gx + 14, gy - 62);
  ctx.rotate(armAngle);
  ctx.strokeStyle = '#f0c8a0'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(16, 4); ctx.stroke();
  // The can: galvanised green, spout pointing at the beds.
  ctx.fillStyle = '#6fae7a';
  rr(ctx, 12, -8, 26, 20, 5); ctx.fill();
  ctx.fillStyle = '#5a9463';
  ctx.fillRect(12, -8, 26, 5);
  ctx.strokeStyle = '#6fae7a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(36, -2); ctx.lineTo(50, -12); ctx.stroke();
  ctx.fillStyle = '#8fb8a0';
  circle(ctx, 52, -13, 4);
  ctx.strokeStyle = '#5a9463'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(24, -8, 8, Math.PI, 0); ctx.stroke();
  ctx.restore();
  // Left arm holds the harvest basket when that tool is out.
  if (game.tool === 'harvest') {
    ctx.fillStyle = '#a9803e';
    rr(ctx, gx - 40, gy - 48, 22, 16, 4); ctx.fill();
    ctx.strokeStyle = '#7a5a28'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(gx - 29, gy - 48, 9, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#e2495c'; circle(ctx, gx - 34, gy - 52, 4);
    ctx.fillStyle = '#d9382b'; circle(ctx, gx - 24, gy - 52, 4);
  }
  ctx.restore();

  // Watering stream: droplets arc from the spout toward the target plot.
  if (watering && target) {
    const sx = gx + 14 + 52, sy = gy - 62 - 13;
    for (let i = 0; i < 12; i++) {
      const t = ((now / 260 + i / 12) % 1);
      const x = sx + (target.x - sx) * t;
      const y = sy + (target.y - sy) * t * t + 26 * t * (1 - t) * 0.4;
      ctx.fillStyle = i % 3 === 0 ? '#9fdcf5' : '#5fb7e8';
      circle(ctx, x, y, 2.6);
    }
    // Splash ring where the stream lands.
    const splash = (now / 300) % 1;
    ctx.strokeStyle = `rgba(120,200,245,${0.8 - splash * 0.7})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(target.x, target.y + 26, 6 + splash * 16, 3 + splash * 5, 0, 0, Math.PI * 2); ctx.stroke();
  }
}

// --- Weather, critters, particles -------------------------------------------

function drawWeather(ctx, game, now) {
  if (game.weather === 'rain') {
    const t = now / 1000;
    ctx.strokeStyle = 'rgba(140,190,235,0.75)'; ctx.lineWidth = 1.6;
    for (let i = 0; i < 46; i++) {
      const x = 250 + ((i * 67 + t * 40) % 780);
      const y = 70 + ((i * 113 + t * 230) % 660);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 13); ctx.stroke();
    }
  }
  if (game.timeOfDay === 'dusk') {
    for (const f of FIREFLIES) {
      const fx = f.x + Math.sin(now / 900 + f.t) * 14;
      const fy = f.y + Math.cos(now / 700 + f.t) * 10;
      const glow = 0.5 + 0.5 * Math.sin(now / 260 + f.t * 3);
      ctx.fillStyle = `rgba(255,240,140,${0.35 + glow * 0.55})`;
      circle(ctx, fx, fy, 2.4);
      ctx.fillStyle = `rgba(255,240,140,${0.12 * glow})`;
      circle(ctx, fx, fy, 7);
    }
  } else {
    for (const b of BUTTERFLIES) {
      const bx = b.x + Math.sin(now / 1100 + b.t) * 60;
      const by = b.y + Math.cos(now / 800 + b.t) * 26;
      const flap = Math.sin(now / 90 + b.t) * 0.5;
      ctx.fillStyle = b.c;
      ctx.save(); ctx.translate(bx, by); ctx.rotate(flap * 0.4);
      ellipse(ctx, -4, 0, 5, 3.4);
      ellipse(ctx, 4, 0, 5, 3.4);
      ctx.restore();
    }
  }
}

function drawFx(ctx, game) {
  for (const p of game.particles) {
    ctx.globalAlpha = 1 - p.t / p.life;
    ctx.fillStyle = p.color;
    circle(ctx, p.x, p.y, p.size);
  }
  ctx.globalAlpha = 1;
  for (const f of game.floating) {
    ctx.globalAlpha = Math.max(0, 1 - f.t / 1.2);
    text(ctx, f.text, f.x, f.y, 'bold 17px system-ui, sans-serif', f.color, 'center');
  }
  ctx.globalAlpha = 1;
  if (game.dayFlash > 0) {
    ctx.fillStyle = `rgba(20,24,60,${game.dayFlash * 0.28})`;
    ctx.fillRect(240, 64, CANVAS_W - 240 - 244, CANVAS_H - 64);
  }
}

// --- HUD ---------------------------------------------------------------------

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(255,246,223,0.97)';
  rr(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 1.6;
  rr(ctx, x, y, w, h, 12); ctx.stroke();
}

function drawTopBar(ctx, game) {
  ctx.fillStyle = '#2f6b3a';
  ctx.fillRect(0, 0, CANVAS_W, 64);
  ctx.fillStyle = '#224e2a';
  ctx.fillRect(0, 60, CANVAS_W, 4);
  text(ctx, '🌻  MOSSBELL GARDEN', 16, 40, 'bold 24px system-ui, sans-serif', '#fff6df');
  text(ctx, 'a season of small harvests', 316, 40, 'italic 13px system-ui, sans-serif', '#cfe8c0');

  // Season calendar: all four seasons, the current one lit up.
  let cx = 560;
  for (let i = 0; i < 4; i++) {
    const s = SEASONS[i];
    const cur = seasonIndexOf(game.day) === i;
    ctx.fillStyle = cur ? '#ffe066' : 'rgba(255,255,255,0.14)';
    rr(ctx, cx, 12, 96, 40, 8); ctx.fill();
    text(ctx, s.name.toUpperCase(), cx + 48, 28, 'bold 12px system-ui, sans-serif', cur ? '#5a4310' : '#e8f2df', 'center');
    text(ctx, cur ? `Day ${dayInSeason(game.day)}/28` : '28 days', cx + 48, 44, '12px system-ui, sans-serif', cur ? '#5a4310' : '#cfe8c0', 'center');
    cx += 102;
  }
  // Short weather forecast, then the coin purse.
  const w = WEATHERS[game.weather];
  text(ctx, `${w.icon} ${w.name} → ${WEATHERS[game.tomorrow].name}`, 980, 40, 'bold 14px system-ui, sans-serif', '#fff6df');
  text(ctx, `🪙 ${game.coins}`, 1162, 40, 'bold 20px system-ui, sans-serif', '#ffe066');
  // Goal progress bar under the calendar.
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  rr(ctx, 560, 54, 408, 6, 3); ctx.fill();
  ctx.fillStyle = '#ffe066';
  rr(ctx, 560, 54, 408 * Math.min(1, game.earned / GOAL_COINS), 6, 3); ctx.fill();
}

function drawSeedPanel(ctx, game) {
  panel(ctx, 12, 76, 220, 712);
  text(ctx, 'SEED POUCH', 122, 102, 'bold 15px system-ui, sans-serif', '#5a4310', 'center');
  text(ctx, 'click a packet, then a plot', 122, 120, '11px system-ui, sans-serif', '#8a6d3b', 'center');
  let y = 132;
  for (const id of CROP_ORDER) {
    const crop = CROPS[id];
    const sel = game.selectedSeed === id;
    ctx.fillStyle = sel ? '#dcefc2' : '#fffdf4';
    rr(ctx, 22, y, 200, 62, 9); ctx.fill();
    ctx.strokeStyle = sel ? '#3f7d4e' : '#d9c48f'; ctx.lineWidth = sel ? 2.4 : 1.2;
    rr(ctx, 22, y, 200, 62, 9); ctx.stroke();
    // Packet art: a seed dot with a leaf on top.
    ctx.fillStyle = crop.color;
    circle(ctx, 40, y + 20, 9);
    ctx.fillStyle = crop.leaf;
    ellipse(ctx, 40, y + 8, 7, 3.4);
    text(ctx, crop.name, 56, y + 20, 'bold 14px system-ui, sans-serif', '#3a2c12');
    // Short season tags (spr/sum/aut) so the line ends before the count chip.
    const seasonsShort = crop.seasons.map((s) => s.slice(0, 3)).join('/');
    text(ctx, `${crop.days}d · $${crop.sell} · ${seasonsShort}`, 56, y + 38, '11px system-ui, sans-serif', '#6b5a35');
    text(ctx, crop.blurb, 56, y + 53, 'italic 10px system-ui, sans-serif', '#8a6d3b');
    // Owned count + buy button.
    ctx.fillStyle = '#3f7d4e';
    rr(ctx, 176, y + 10, 38, 22, 6); ctx.fill();
    text(ctx, `x${game.seeds[id] ?? 0}`, 195, y + 26, 'bold 12px system-ui, sans-serif', '#fff', 'center');
    ctx.fillStyle = '#c9a86a';
    rr(ctx, 176, y + 36, 38, 20, 6); ctx.fill();
    text(ctx, `+$${crop.seedPrice}`, 195, y + 50, 'bold 11px system-ui, sans-serif', '#3a2c12', 'center');
    y += 70;
  }
  text(ctx, 'Seasons matter: in-season crops', 122, y + 8, '11px system-ui, sans-serif', '#6b5a35', 'center');
  text(ctx, 'grow 40% faster. Sunflowers', 122, y + 24, '11px system-ui, sans-serif', '#6b5a35', 'center');
  text(ctx, 'cheer their bed-mates on.', 122, y + 40, '11px system-ui, sans-serif', '#6b5a35', 'center');
  text(ctx, 'Dry soil (orange bar) stalls', 122, y + 64, '11px system-ui, sans-serif', '#6b5a35', 'center');
  text(ctx, 'growth — water carries over.', 122, y + 80, '11px system-ui, sans-serif', '#6b5a35', 'center');
}

function drawRightPanel(ctx, game) {
  panel(ctx, 1048, 76, 220, 712);
  text(ctx, 'TOOLS  (keys 1–4)', 1158, 102, 'bold 15px system-ui, sans-serif', '#5a4310', 'center');
  let y = 114;
  for (const id of TOOL_ORDER) {
    const t = TOOLS[id];
    const sel = game.tool === id;
    ctx.fillStyle = sel ? '#dcefc2' : '#fffdf4';
    rr(ctx, 1058, y, 200, 40, 9); ctx.fill();
    ctx.strokeStyle = sel ? '#3f7d4e' : '#d9c48f'; ctx.lineWidth = sel ? 2.4 : 1.2;
    rr(ctx, 1058, y, 200, 40, 9); ctx.stroke();
    text(ctx, `${t.key}  ${t.name}`, 1072, y + 26, 'bold 14px system-ui, sans-serif', '#3a2c12');
    y += 48;
  }
  // Harvest basket: what has been picked, and what it was worth.
  text(ctx, 'HARVEST BASKET', 1158, y + 22, 'bold 15px system-ui, sans-serif', '#5a4310', 'center');
  y += 32;
  let total = 0;
  for (const id of CROP_ORDER) {
    const n = game.harvest[id] ?? 0;
    const value = n * CROPS[id].sell;
    total += value;
    text(ctx, CROPS[id].name, 1062, y + 14, '13px system-ui, sans-serif', '#3a2c12');
    text(ctx, n > 0 ? `x${n}  ·  $${value}` : '—', 1248, y + 14, '13px system-ui, sans-serif', n > 0 ? '#3f7d4e' : '#a08c5f', 'right');
    y += 24;
  }
  text(ctx, `Basket value  $${total}`, 1158, y + 16, 'bold 13px system-ui, sans-serif', '#5a4310', 'center');
  y += 44;
  // Day box with the End Day button; input.js reads this rect back.
  ctx.fillStyle = '#2f6b3a';
  rr(ctx, 1058, y, 200, 96, 10); ctx.fill();
  text(ctx, `DAY ${game.day}  ·  ${seasonOf(game.day).name.toUpperCase()}`, 1158, y + 24, 'bold 14px system-ui, sans-serif', '#fff6df', 'center');
  text(ctx, `Tomorrow: ${WEATHERS[game.tomorrow].name}`, 1158, y + 46, '12px system-ui, sans-serif', '#cfe8c0', 'center');
  ctx.fillStyle = '#ffe066';
  rr(ctx, 1072, y + 58, 172, 28, 8); ctx.fill();
  text(ctx, 'END DAY  ⏎ Space', 1158, y + 77, 'bold 14px system-ui, sans-serif', '#5a4310', 'center');
  game.endDayRect = { x: 1072, y: y + 58, w: 172, h: 28 };
  y += 116;
  text(ctx, 'Goal: 200 coins by Day 56.', 1158, y + 8, '12px system-ui, sans-serif', '#6b5a35', 'center');
  text(ctx, game.goalDone ? '★ Goal reached! Keep growing.' : `${game.earned}/${GOAL_COINS} earned so far`, 1158, y + 26, 'bold 12px system-ui, sans-serif', game.goalDone ? '#3f7d4e' : '#6b5a35', 'center');
}

function drawToasts(ctx, game) {
  let y = 84;
  for (const t of game.toasts.slice(-3)) {
    const alpha = t.t > 3.5 ? Math.max(0, 1 - (t.t - 3.5)) : 1;
    ctx.globalAlpha = alpha;
    const w = 30 + t.text.length * 6.4;
    ctx.fillStyle = t.kind === 'goal' ? '#ffe066' : t.kind === 'warn' ? '#f2c9a0' : 'rgba(255,246,223,0.97)';
    rr(ctx, 644 - w / 2, y, w, 26, 8); ctx.fill();
    ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 1.2;
    rr(ctx, 644 - w / 2, y, w, 26, 8); ctx.stroke();
    text(ctx, t.text, 644, y + 18, '12px system-ui, sans-serif', '#3a2c12', 'center');
    ctx.globalAlpha = 1;
    y += 32;
  }
}

function drawGoalBanner(ctx, game) {
  if (!game.goalDone) return;
  // A parchment ribbon across the sky, below the toast stack — never a dark modal.
  ctx.fillStyle = 'rgba(255,246,223,0.97)';
  rr(ctx, 420, 158, 448, 46, 12); ctx.fill();
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 2;
  rr(ctx, 420, 158, 448, 46, 12); ctx.stroke();
  text(ctx, '★  GOAL REACHED — Mossbell Market loves your garden!  ★', 644, 177, 'bold 14px system-ui, sans-serif', '#5a4310', 'center');
  text(ctx, `You earned ${game.earned} coins. The garden is yours — keep growing.`, 644, 196, '12px system-ui, sans-serif', '#6b5a35', 'center');
}

function drawHint(ctx, game) {
  const tool = TOOLS[game.tool];
  const hint = game.tool === 'plant'
    ? `Trowel out — planting ${CROPS[game.selectedSeed].name}. Click an empty plot.`
    : `${tool.name} out — ${tool.hint.toLowerCase()}. Click a plot.`;
  const w = 24 + hint.length * 6.2;
  ctx.fillStyle = 'rgba(34,78,42,0.88)';
  rr(ctx, 644 - w / 2, 770, w, 22, 11); ctx.fill();
  text(ctx, hint, 644, 786, '13px system-ui, sans-serif', '#fff6df', 'center');
}

// --- Main entry ---------------------------------------------------------------

export function render(ctx, game, now) {
  // Ground first: warm grass fills the whole canvas — no bare floor anywhere.
  const g = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  g.addColorStop(0, '#7fae62');
  g.addColorStop(1, '#6a9a4e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // Grass tufts + wildflowers along the bottom path.
  ctx.fillStyle = 'rgba(0,0,0,0.10)';
  for (let x = 250; x < 1030; x += 34) {
    ctx.beginPath(); ctx.moveTo(x, 790); ctx.lineTo(x + 4, 776); ctx.lineTo(x + 8, 790); ctx.closePath(); ctx.fill();
  }
  for (const f of FLOWERS) {
    ctx.fillStyle = f.c;
    circle(ctx, f.x, f.y, f.s);
    ctx.fillStyle = '#ffe066';
    circle(ctx, f.x, f.y, f.s * 0.4);
  }
  // The path the gardener stands on.
  ctx.fillStyle = '#d9c48f';
  rr(ctx, 560, 742, 168, 58, 12); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  for (let i = 0; i < 5; i++) circle(ctx, 580 + i * 30, 760 + (i % 2) * 22, 4);

  drawSky(ctx, game, now);
  drawBeds(ctx, game, now);
  drawGardener(ctx, game, now);
  drawWeather(ctx, game, now);
  drawFx(ctx, game);
  drawTopBar(ctx, game);
  drawSeedPanel(ctx, game);
  drawRightPanel(ctx, game);
  drawToasts(ctx, game);
  drawGoalBanner(ctx, game);
  drawHint(ctx, game);
}
