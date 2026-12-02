// Mossbell Garden — all canvas drawing.
// One job: turn a game state into the picture. Every panel, plot, plant,
// icon and overlay is drawn procedurally here; the game loads no images.

import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  CROPS,
  CROP_BY_ID,
  SEASONS,
  SEASON_LENGTH_DAYS,
  GOAL_COINS,
  GOAL_DAY,
  PLOT_COUNT,
  LAYOUT,
  TOOLS,
  plotRect,
  plotColRow,
} from './config.js';
import { seasonOf, dayInSeason, stageOf, isMature, goalProgress, basketTotal } from './state.js';

const CREAM = '#fdf6e3';
const INK = '#3a2c1c';
const PANEL = '#fff8e6';
const PANEL_EDGE = '#c9a86a';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function lerpColor(a, b, t) {
  const pa = [parseInt(a.slice(1, 3), 16), parseInt(a.slice(3, 5), 16), parseInt(a.slice(5, 7), 16)];
  const pb = [parseInt(b.slice(1, 3), 16), parseInt(b.slice(3, 5), 16), parseInt(b.slice(5, 7), 16)];
  const c = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.32, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// --- weather icons -------------------------------------------------------

export function drawSunIcon(ctx, x, y, r) {
  ctx.fillStyle = '#ffcf3d';
  ctx.strokeStyle = '#f2a007';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r + 3), y + Math.sin(a) * (r + 3));
    ctx.lineTo(x + Math.cos(a) * (r + 8), y + Math.sin(a) * (r + 8));
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

export function drawCloudIcon(ctx, x, y, s, color = '#ffffff') {
  ctx.fillStyle = color;
  ellipse(ctx, x, y, 16 * s, 10 * s);
  ellipse(ctx, x - 12 * s, y + 3 * s, 10 * s, 8 * s);
  ellipse(ctx, x + 12 * s, y + 3 * s, 11 * s, 8 * s);
  ellipse(ctx, x, y - 6 * s, 11 * s, 8 * s);
}

export function drawWeatherIcon(ctx, weather, x, y, s = 1) {
  if (weather === 'sunny') drawSunIcon(ctx, x, y, 10 * s);
  else if (weather === 'cloudy') drawCloudIcon(ctx, x, y, s, '#e8eef2');
  else {
    drawCloudIcon(ctx, x, y - 2 * s, s, '#cdd8e0');
    ctx.strokeStyle = '#5b9bd5';
    ctx.lineWidth = 2 * s;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * 10 * s, y + 8 * s);
      ctx.lineTo(x + i * 10 * s - 3 * s, y + 15 * s);
      ctx.stroke();
    }
  }
}

function drawCoin(ctx, x, y, r) {
  ctx.fillStyle = '#f7c948';
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#b8860b';
  ctx.font = `bold ${Math.round(r * 1.1)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('¢', x, y + 1);
}

// --- watering can --------------------------------------------------------

export function drawWateringCan(ctx, x, y, scale, tilt = -0.25) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#7fb3d5';
  ctx.strokeStyle = '#4a7ba6';
  ctx.lineWidth = 2.5;
  // Body
  ctx.beginPath();
  ctx.moveTo(-16, -8);
  ctx.lineTo(14, -8);
  ctx.lineTo(18, 12);
  ctx.lineTo(-12, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Spout
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(34, -12);
  ctx.lineTo(38, -6);
  ctx.lineTo(18, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Rose head
  ctx.fillStyle = '#5b9bd5';
  ctx.beginPath();
  ctx.arc(38, -10, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Handle
  ctx.beginPath();
  ctx.arc(-14, 0, 10, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.restore();
}

// --- crops ---------------------------------------------------------------

function drawCrop(ctx, crop, stage, cx, baseY, size) {
  const s = size;
  ctx.save();
  if (stage === 0) {
    // Seeds: two dots and a fresh mound.
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ellipse(ctx, cx, baseY - 2, s * 0.3, s * 0.08);
    ctx.fillStyle = '#f3e5bd';
    ellipse(ctx, cx - s * 0.12, baseY - s * 0.08, s * 0.09, s * 0.06);
    ellipse(ctx, cx + s * 0.1, baseY - s * 0.1, s * 0.09, s * 0.06);
    ellipse(ctx, cx, baseY - s * 0.04, s * 0.08, s * 0.05);
  } else if (stage === 1) {
    // Sprout: stem and two leaves.
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = Math.max(3, s * 0.06);
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(cx, baseY - s * 0.42);
    ctx.stroke();
    leaf(ctx, cx, baseY - s * 0.4, s * 0.48, -0.75, crop.sprout);
    leaf(ctx, cx, baseY - s * 0.4, s * 0.48, 0.75, crop.leaf);
    leaf(ctx, cx, baseY - s * 0.46, s * 0.4, 0, crop.sprout);
  } else if (stage === 2) {
    drawGrowing(ctx, crop, cx, baseY, s, false);
  } else {
    drawGrowing(ctx, crop, cx, baseY, s, true);
  }
  ctx.restore();
}

function drawGrowing(ctx, crop, cx, baseY, s, mature) {
  const k = mature ? 1 : 0.62;
  if (crop.id === 'radish') {
    leaf(ctx, cx, baseY - s * 0.42 * k, s * 0.5 * k, -0.5, crop.leaf);
    leaf(ctx, cx, baseY - s * 0.42 * k, s * 0.5 * k, 0.5, crop.leaf);
    leaf(ctx, cx, baseY - s * 0.5 * k, s * 0.44 * k, 0, crop.leaf);
    if (!mature) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.arc(cx, baseY - s * 0.08, s * 0.16, 0, Math.PI * 2);
      ctx.fill();
    }
    if (mature) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.arc(cx, baseY - s * 0.1, s * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = crop.fruitDark;
      ctx.beginPath();
      ctx.arc(cx - s * 0.08, baseY - s * 0.02, s * 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.id === 'lettuce') {
    for (let i = -2; i <= 2; i++) {
      leaf(ctx, cx + i * s * 0.1, baseY - s * 0.28 * k, s * 0.5 * k, i * 0.45, i % 2 === 0 ? crop.leaf : crop.fruit);
    }
    if (!mature) {
      ctx.fillStyle = crop.fruit;
      ellipse(ctx, cx, baseY - s * 0.12, s * 0.26, s * 0.18);
    }
    if (mature) {
      ctx.fillStyle = crop.fruit;
      ellipse(ctx, cx, baseY - s * 0.16, s * 0.42, s * 0.3);
      ctx.fillStyle = crop.leaf;
      ellipse(ctx, cx, baseY - s * 0.26, s * 0.3, s * 0.18);
    }
  } else if (crop.id === 'carrot') {
    leaf(ctx, cx, baseY - s * 0.5 * k, s * 0.55 * k, -0.4, crop.leaf);
    leaf(ctx, cx, baseY - s * 0.5 * k, s * 0.55 * k, 0.4, crop.leaf);
    leaf(ctx, cx, baseY - s * 0.58 * k, s * 0.5 * k, 0, crop.sprout);
    if (!mature) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.moveTo(cx - s * 0.13, baseY - s * 0.06);
      ctx.lineTo(cx + s * 0.13, baseY - s * 0.06);
      ctx.lineTo(cx, baseY + s * 0.16);
      ctx.closePath();
      ctx.fill();
    }
    if (mature) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.moveTo(cx - s * 0.2, baseY - s * 0.08);
      ctx.lineTo(cx + s * 0.2, baseY - s * 0.08);
      ctx.lineTo(cx, baseY + s * 0.28);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = crop.fruitDark;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - s * 0.12, baseY + s * 0.02);
      ctx.lineTo(cx + s * 0.12, baseY + s * 0.02);
      ctx.stroke();
    }
  } else if (crop.id === 'tomato') {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.quadraticCurveTo(cx - s * 0.12, baseY - s * 0.3, cx, baseY - s * 0.55 * k);
    ctx.stroke();
    leaf(ctx, cx - s * 0.1, baseY - s * 0.3 * k, s * 0.4 * k, -0.8, crop.leaf);
    leaf(ctx, cx + s * 0.1, baseY - s * 0.42 * k, s * 0.4 * k, 0.8, crop.leaf);
    if (mature) {
      for (const [dx, dy] of [[-0.2, -0.18], [0.2, -0.3], [0, -0.48]]) {
        ctx.fillStyle = crop.fruit;
        ctx.beginPath();
        ctx.arc(cx + dx * s, baseY + dy * s, s * 0.13, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = crop.fruitDark;
        ctx.beginPath();
        ctx.arc(cx + dx * s - 2, baseY + dy * s - 2, s * 0.04, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = '#7fae5a';
      ctx.beginPath();
      ctx.arc(cx - s * 0.15, baseY - s * 0.2, s * 0.08, 0, Math.PI * 2);
      ctx.arc(cx + s * 0.12, baseY - s * 0.34, s * 0.08, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.id === 'sunflower') {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(cx, baseY - s * 0.85 * k);
    ctx.stroke();
    leaf(ctx, cx, baseY - s * 0.4 * k, s * 0.42 * k, -0.7, crop.leaf);
    leaf(ctx, cx, baseY - s * 0.55 * k, s * 0.42 * k, 0.7, crop.leaf);
    const hy = baseY - s * 0.88 * k;
    if (mature) {
      ctx.fillStyle = crop.fruit;
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        ellipse(ctx, cx + Math.cos(a) * s * 0.3, hy + Math.sin(a) * s * 0.3, s * 0.14, s * 0.09);
      }
      ctx.fillStyle = crop.fruitDark;
      ctx.beginPath();
      ctx.arc(cx, hy, s * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5a3a12';
      for (let i = 0; i < 5; i++) {
        ellipse(ctx, cx - 6 + i * 3, hy - 3 + (i % 2) * 5, 1.6, 1.6);
      }
    } else {
      ctx.fillStyle = crop.sprout;
      ellipse(ctx, cx, hy, s * 0.16, s * 0.12);
    }
  } else if (crop.id === 'pumpkin') {
    // Sprawling vine leaves.
    for (const [dx, dy, ang] of [[-0.3, -0.12, -0.6], [0.3, -0.1, 0.6], [0, -0.22, 0]]) {
      leaf(ctx, cx + dx * s, baseY + dy * s, s * 0.5 * k, ang, crop.leaf);
    }
    if (mature) {
      ctx.fillStyle = crop.fruit;
      ellipse(ctx, cx, baseY - s * 0.08, s * 0.46, s * 0.34);
      ctx.strokeStyle = crop.fruitDark;
      ctx.lineWidth = 2;
      for (const dx of [-0.22, 0, 0.22]) {
        ctx.beginPath();
        ctx.ellipse(cx + dx * s, baseY - s * 0.08, s * 0.06, s * 0.3, 0, -Math.PI / 2, Math.PI / 2);
        ctx.stroke();
      }
      ctx.strokeStyle = crop.leaf;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, baseY - s * 0.38);
      ctx.quadraticCurveTo(cx + s * 0.1, baseY - s * 0.5, cx + s * 0.18, baseY - s * 0.44);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#8fbf5a';
      ellipse(ctx, cx, baseY - s * 0.1, s * 0.2, s * 0.14);
    }
  }
}

// --- hit-test rectangles shared with input.js ----------------------------

export function seedRowRect(i) {
  const p = LAYOUT.seeds;
  return { x: p.x + 10, y: p.y + 34 + i * 42, w: p.w - 20, h: 34 };
}

export function toolRect(i) {
  const p = LAYOUT.tools;
  const w = (p.w - 20 - 3 * 10) / 4;
  return { x: p.x + 10 + i * (w + 10), y: p.y + 10, w, h: p.h - 20 };
}

export function endDayRect() {
  const p = LAYOUT.controls;
  return { x: p.x + 10, y: p.y + 10, w: p.w - 20, h: 46 };
}

export function muteRect() {
  const p = LAYOUT.controls;
  return { x: p.x + 10, y: p.y + 64, w: 150, h: 30 };
}

// --- main draw -----------------------------------------------------------

export function drawGame(ctx, state, ui) {
  const season = seasonOf(state.day);
  const W = CANVAS_WIDTH;
  const H = CANVAS_HEIGHT;

  // Sky and lawn. At dusk the sky burns low orange into violet and a
  // low sun hangs over the fence, so the dusk shot reads as evening
  // instead of another bright day.
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, ui.dusk ? '#b85a26' : season.skyTop);
  sky.addColorStop(0.55, ui.dusk ? '#e8894f' : season.skyBottom);
  sky.addColorStop(1, '#8fce6e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  if (ui.dusk) {
    // A setting sun half-sunk below the bottom lawn edge, so the dusk
    // shot reads as evening even though the sky is mostly behind panels.
    ctx.fillStyle = 'rgba(255,150,60,0.3)';
    ctx.beginPath();
    ctx.arc(120, 800, 64, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff9a3d';
    ctx.beginPath();
    ctx.arc(120, 800, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd27a';
    ctx.beginPath();
    ctx.arc(120, 800, 22, 0, Math.PI * 2);
    ctx.fill();
  }

  // Lawn texture: soft tufts.
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  for (let i = 0; i < 40; i++) {
    const x = ((i * 137) % 1240) + 20;
    const y = 150 + ((i * 89) % 560);
    ctx.beginPath();
    ctx.arc(x, y, 5 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }

  drawHud(ctx, state, season);
  drawGoalBanner(ctx, state);
  drawCalendar(ctx, state, season);
  drawGarden(ctx, state, ui);
  if (ui.dusk) {
    // Evening falls over the beds only: a violet wash plus fireflies,
    // while the HUD and side panels stay crisp and readable.
    const g = LAYOUT.garden;
    ctx.fillStyle = 'rgba(58,32,86,0.24)';
    ctx.fillRect(g.x - 8, g.y - 8, g.w + 16, g.h + 16);
    for (let i = 0; i < 20; i++) {
      const fx = g.x + 30 + ((i * 173) % (g.w - 60));
      const fy = g.y + 24 + ((i * 251) % (g.h - 48));
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255,230,120,0.95)' : 'rgba(255,210,90,0.75)';
      ctx.beginPath();
      ctx.arc(fx, fy, i % 3 === 0 ? 4.5 : 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,230,120,0.28)';
      ctx.beginPath();
      ctx.arc(fx, fy, 12, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  drawSeedPanel(ctx, state, ui);
  drawToolRow(ctx, state, ui);
  drawBasket(ctx, state, ui);
  drawControls(ctx, state, ui);
  drawToasts(ctx, state, ui);

  // Watering can follows the mouse while the can is the active tool.
  if (state.selectedTool === 'water' && ui.mouse && !state.over) {
    drawWateringCan(ctx, ui.mouse.x - 18, ui.mouse.y - 30, 1.55);
    if (ui.watering) {
      ctx.fillStyle = '#7ec8f7';
      for (let i = 0; i < 7; i++) {
        ellipse(ctx, ui.mouse.x + 34 + (i % 3) * 9, ui.mouse.y - 2 + i * 8, 3.5, 5.5);
      }
    }
  }

  // Rain streaks on a rainy day.
  if (state.weather === 'rainy') {
    ctx.strokeStyle = 'rgba(120,170,220,0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 52; i++) {
      const x = ((i * 173 + ui.now * 0.12) % 1300) - 10;
      const y = (i * 97 + ui.now * 0.35) % 760 + 20;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 6, y + 16);
      ctx.stroke();
    }
  }

  if (state.over) drawGameOver(ctx, state);
}

function drawHud(ctx, state, season) {
  const h = LAYOUT.hud;
  ctx.fillStyle = '#2e5d33';
  ctx.fillRect(h.x, h.y, h.w, h.h);
  ctx.fillStyle = '#1d4023';
  ctx.fillRect(h.x, h.y + h.h - 4, h.w, 4);

  // Sprout mark + title.
  ctx.fillStyle = '#8fd07a';
  leaf(ctx, 44, 34, 22, -0.5, '#8fd07a');
  leaf(ctx, 52, 34, 22, 0.5, '#6fbf5a');
  ctx.fillStyle = CREAM;
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('Mossbell Garden', 66, 28);

  // Day + season, centred.
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Day ${state.day}  ·  ${season.name}`, 640, 22);
  ctx.font = '15px Verdana, sans-serif';
  ctx.fillStyle = '#cfe8c0';
  ctx.fillText(`Season ${dayInSeason(state.day)} of ${SEASON_LENGTH_DAYS}  ·  Today: ${state.weather}`, 640, 44);

  // Tomorrow's forecast, right of centre.
  ctx.textAlign = 'right';
  ctx.fillStyle = CREAM;
  ctx.font = '15px Verdana, sans-serif';
  ctx.fillText('Tomorrow:', 1010, 28);
  drawWeatherIcon(ctx, state.forecast, 1052, 26, 0.9);
  ctx.textAlign = 'left';
  ctx.fillText(state.forecast, 1085, 28);

  // Coins, far right.
  drawCoin(ctx, 1150, 28, 13);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${state.coins}`, 1170, 29);
}

function drawGoalBanner(ctx, state) {
  const g = LAYOUT.goal;
  ctx.fillStyle = '#f7ecd2';
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.5;
  roundRect(ctx, g.x, g.y, g.w, g.h, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`Goal: earn ${GOAL_COINS} coins by Day ${GOAL_DAY}`, g.x + 14, g.y + 16);
  // Progress bar.
  const barX = g.x + 330;
  const barW = g.w - 480;
  ctx.fillStyle = '#e0cfa5';
  roundRect(ctx, barX, g.y + 8, barW, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#5da24f';
  roundRect(ctx, barX, g.y + 8, Math.max(14, barW * goalProgress(state)), 14, 7);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = '14px Verdana, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${state.coins} / ${GOAL_COINS} coins`, g.x + g.w - 14, g.y + 16);
  ctx.textAlign = 'left';
}

function drawCalendar(ctx, state, season) {
  const c = LAYOUT.calendar;
  const segW = c.w / 4;
  ctx.font = 'bold 13px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  SEASONS.forEach((s, i) => {
    const x = c.x + i * segW;
    const current = s.id === season.id;
    ctx.fillStyle = current ? s.accent : '#efe6cf';
    ctx.strokeStyle = PANEL_EDGE;
    ctx.lineWidth = 1;
    roundRect(ctx, x + 2, c.y, segW - 4, c.h, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = current ? '#ffffff' : '#8a7a5a';
    const range = `days ${i * SEASON_LENGTH_DAYS + 1}–${(i + 1) * SEASON_LENGTH_DAYS}`;
    const dayMark = current ? `  ·  day ${dayInSeason(state.day)} of ${SEASON_LENGTH_DAYS}` : `  ·  ${range}`;
    ctx.fillText(`${s.name}${dayMark}`, x + segW / 2, c.y + c.h / 2 - 2);
  });
  // Day ticks inside the current segment.
  const cur = SEASONS.findIndex((s) => s.id === season.id);
  const x0 = c.x + cur * segW + 6;
  const w = segW - 12;
  for (let d = 1; d <= SEASON_LENGTH_DAYS; d++) {
    const tx = x0 + ((d - 0.5) / SEASON_LENGTH_DAYS) * w;
    ctx.fillStyle = d <= dayInSeason(state.day) ? 'rgba(255,255,255,0.85)' : 'rgba(0,0,0,0.18)';
    ctx.fillRect(tx - 1.5, c.y + c.h - 7, 3, 5);
  }
  ctx.textAlign = 'left';
}

function drawGarden(ctx, state, ui) {
  const g = LAYOUT.garden;
  // Garden bed frame.
  ctx.fillStyle = 'rgba(46,93,51,0.25)';
  roundRect(ctx, g.x - 8, g.y - 8, g.w + 16, g.h + 16, 14);
  ctx.fill();
  for (let i = 0; i < PLOT_COUNT; i++) {
    const { col, row } = plotColRow(i);
    drawPlot(ctx, state, i, plotRect(col, row), ui);
  }
}

function drawPlot(ctx, state, index, r, ui) {
  const plot = state.plots[index];
  const hovered = ui.hoverPlot === index;
  // Soil darkens with moisture.
  const soil = lerpColor('#c99a63', '#7d5527', plot.moisture);
  ctx.fillStyle = soil;
  ctx.strokeStyle = hovered ? '#ffd94d' : '#7a5230';
  ctx.lineWidth = hovered ? 3 : 2;
  roundRect(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fill();
  ctx.stroke();
  // Wooden bed frame: pale planks top and bottom.
  ctx.fillStyle = '#a9743f';
  roundRect(ctx, r.x, r.y, r.w, 10, 5); ctx.fill();
  roundRect(ctx, r.x, r.y + r.h - 10, r.w, 10, 5); ctx.fill();
  ctx.fillStyle = 'rgba(255,230,180,0.35)';
  ctx.fillRect(r.x + 6, r.y + 2, r.w - 12, 2);
  // Furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.16)';
  ctx.lineWidth = 3;
  for (let fy = r.y + 30; fy < r.y + r.h - 16; fy += 22) {
    ctx.beginPath();
    ctx.moveTo(r.x + 10, fy);
    ctx.lineTo(r.x + r.w - 10, fy);
    ctx.stroke();
  }
  // Crop, drawn larger so a mature plant fills its bed at a glance.
  if (plot.cropId) {
    const crop = CROP_BY_ID[plot.cropId];
    const stage = stageOf(plot);
    // A bed is a row of plants, not one speck: two behind, one big in
    // front, so crops fill the bed and read at contact-sheet size.
    const cx = r.x + r.w / 2;
    ctx.save();
    roundRect(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 9);
    ctx.clip();
    drawCrop(ctx, crop, stage, cx - 30, r.y + r.h - 54, 68);
    drawCrop(ctx, crop, stage, cx + 30, r.y + r.h - 54, 68);
    drawCrop(ctx, crop, stage, cx, r.y + r.h - 14, 90);
    ctx.restore();
    if (plot.prize) {
      ctx.fillStyle = '#ffd94d';
      ctx.strokeStyle = '#b8860b';
      ctx.lineWidth = 1.5;
      drawStar(ctx, r.x + r.w - 16, r.y + 16, 9);
    }
    if (stage === 3) {
      // Ripe glow + label.
      ctx.fillStyle = 'rgba(255,217,77,0.9)';
      roundRect(ctx, r.x + 7, r.y + 8, r.w - 14, 18, 9);
      ctx.fill();
      ctx.fillStyle = '#5a3a12';
      ctx.font = 'bold 11px Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${crop.name} READY!`, r.x + r.w / 2, r.y + 18);
    } else {
      // Crop name pill, so every stage is recognisable at a glance.
      ctx.fillStyle = 'rgba(253,246,227,0.92)';
      roundRect(ctx, r.x + 22, r.y + 12, r.w - 44, 17, 8);
      ctx.fill();
      ctx.fillStyle = '#5a3a12';
      ctx.font = 'bold 11px Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(crop.name, r.x + r.w / 2, r.y + 21);
      // Growth bar.
      const bw = r.w - 28;
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      roundRect(ctx, r.x + 14, r.y + r.h - 9, bw, 6, 3);
      ctx.fill();
      ctx.fillStyle = '#8fd07a';
      roundRect(ctx, r.x + 14, r.y + r.h - 9, Math.max(6, bw * plot.growth), 6, 3);
      ctx.fill();
    }
  } else {
    // An unplanted bed still shows life: a fresh soil mound, grass
    // tufts and a soft planting hint, never a bare brown rectangle.
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ellipse(ctx, r.x + r.w / 2, r.y + r.h - 26, 34, 9);
    ctx.strokeStyle = '#5da24f';
    ctx.lineWidth = 2.5;
    for (const [tx, ty] of [[-30, -14], [26, -6], [0, -30], [-8, 22], [30, 18]]) {
      ctx.beginPath();
      ctx.moveTo(r.x + r.w / 2 + tx, r.y + r.h / 2 + ty + 12);
      ctx.quadraticCurveTo(r.x + r.w / 2 + tx - 3, r.y + r.h / 2 + ty, r.x + r.w / 2 + tx + 2, r.y + r.h / 2 + ty - 8);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = 'bold 12px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // A weedy bed says WEED, not "+ plant" — the hint only belongs on
    // a clean unplanted bed.
    if (!plot.weed) ctx.fillText('+ plant', r.x + r.w / 2, r.y + 22);
  }
  // Weed tuft.
  if (plot.weed) {
    ctx.strokeStyle = '#3f7a2e';
    ctx.lineWidth = 2.5;
    for (const dx of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.moveTo(r.x + r.w / 2 + dx, r.y + 26);
      ctx.quadraticCurveTo(r.x + r.w / 2 + dx - 4, r.y + 8, r.x + r.w / 2 + dx + 2, r.y + 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#2e5d33';
    ctx.font = 'bold 11px Verdana, sans-serif';
    ctx.fillText('WEED', r.x + r.w / 2, r.y + 40);
  }
  // Dry-soil warning droplet.
  if (plot.moisture < 0.3 && !plot.weed) {
    ctx.fillStyle = '#5b9bd5';
    ctx.beginPath();
    ctx.arc(r.x + 16, r.y + 16, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px Verdana, sans-serif';
    ctx.fillText('!', r.x + 16, r.y + 17);
  }
  // Low-fertility warning.
  if (plot.fertility < 0.35 && plot.cropId) {
    ctx.fillStyle = '#b85c1e';
    ctx.font = 'bold 11px Verdana, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('feed me', r.x + 10, r.y + r.h - 18);
    ctx.textAlign = 'center';
  }
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

function drawStar(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * 0.45;
    const px = x + Math.cos(a) * rr;
    const py = y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawSeedPanel(ctx, state, ui) {
  const p = LAYOUT.seeds;
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.5;
  roundRect(ctx, p.x, p.y, p.w, p.h, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('Seed Pouch', p.x + 14, p.y + 18);
  ctx.font = '12px Verdana, sans-serif';
  ctx.fillStyle = '#8a7a5a';
  ctx.fillText('click a seed, then a bed  ·  keys 1–6', p.x + 130, p.y + 18);

  CROPS.forEach((crop, i) => {
    const r = seedRowRect(i);
    const selected = state.selectedCropId === crop.id;
    const afford = state.coins >= crop.cost;
    ctx.fillStyle = selected ? '#ffe9a8' : i % 2 === 0 ? '#fdf3d8' : '#f7ecd2';
    ctx.strokeStyle = selected ? '#d9a400' : 'rgba(0,0,0,0.08)';
    ctx.lineWidth = selected ? 2.5 : 1;
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.stroke();
    // Key badge.
    ctx.fillStyle = selected ? '#d9a400' : '#c9a86a';
    ellipse(ctx, r.x + 16, r.y + r.h / 2, 11, 11);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(crop.key, r.x + 16, r.y + r.h / 2 + 1);
    // Miniature of the mature crop itself, recognisable in the pouch.
    ctx.save();
    roundRect(ctx, r.x + 28, r.y + 1, 30, r.h - 2, 6);
    ctx.clip();
    drawCrop(ctx, crop, 3, r.x + 43, r.y + r.h - 2, 27);
    ctx.restore();
    // Name + blurb.
    ctx.fillStyle = afford ? INK : '#b09a7a';
    ctx.font = 'bold 14px Verdana, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(crop.name, r.x + 58, r.y + 12);
    ctx.fillStyle = '#8a7a5a';
    ctx.font = '11px Verdana, sans-serif';
    ctx.fillText(`${crop.blurb} · ${crop.days}d`, r.x + 58, r.y + 26);
    // Season tag.
    const season = SEASONS.find((s) => s.id === crop.season);
    ctx.fillStyle = season.accent;
    ellipse(ctx, r.x + 218, r.y + r.h / 2, 6, 6);
    ctx.fillStyle = '#8a7a5a';
    ctx.font = '11px Verdana, sans-serif';
    ctx.fillText(season.name, r.x + 228, r.y + r.h / 2 + 1);
    // Price → sell.
    ctx.fillStyle = afford ? INK : '#c0392b';
    ctx.font = 'bold 13px Verdana, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`${crop.cost}c → ${crop.sell}c`, r.x + r.w - 12, r.y + r.h / 2 + 1);
    ctx.textAlign = 'left';
  });
  ctx.textBaseline = 'alphabetic';
}

function drawToolRow(ctx, state, ui) {
  const p = LAYOUT.tools;
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.5;
  roundRect(ctx, p.x, p.y, p.w, p.h, 12);
  ctx.fill();
  ctx.stroke();
  TOOLS.forEach((tool, i) => {
    const r = toolRect(i);
    const selected = state.selectedTool === tool.id;
    ctx.fillStyle = selected ? '#bfe3ff' : '#eef3f6';
    ctx.strokeStyle = selected ? '#2e7fb8' : 'rgba(0,0,0,0.1)';
    ctx.lineWidth = selected ? 2.5 : 1;
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.stroke();
    if (tool.id === 'water') drawWateringCan(ctx, r.x + 16, r.y + r.h / 2 + 2, 0.45, -0.15);
    else if (tool.id === 'compost') {
      ctx.fillStyle = '#7a5230';
      ellipse(ctx, r.x + 18, r.y + r.h / 2 + 4, 11, 6);
      ctx.fillStyle = '#5da24f';
      leaf(ctx, r.x + 18, r.y + r.h / 2 - 4, 11, -0.4, '#5da24f');
    } else if (tool.id === 'weed') {
      ctx.strokeStyle = '#3f7a2e';
      ctx.lineWidth = 2.5;
      for (const dx of [-5, 0, 5]) {
        ctx.beginPath();
        ctx.moveTo(r.x + 18 + dx, r.y + r.h / 2 + 8);
        ctx.quadraticCurveTo(r.x + 18 + dx - 3, r.y + r.h / 2 - 4, r.x + 18 + dx + 2, r.y + r.h / 2 - 10);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = '#d9a400';
      ellipse(ctx, r.x + 18, r.y + r.h / 2, 8, 8);
      leaf(ctx, r.x + 18, r.y + r.h / 2 - 6, 11, 0, '#5da24f');
    }
    ctx.fillStyle = INK;
    ctx.font = 'bold 11px Verdana, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(tool.name, r.x + 36, r.y + r.h / 2 - 6);
    ctx.fillStyle = '#8a7a5a';
    ctx.font = '10px Verdana, sans-serif';
    ctx.fillText(`[${tool.key}]`, r.x + 36, r.y + r.h / 2 + 9);
  });
  ctx.textBaseline = 'alphabetic';
}

function drawBasket(ctx, state, ui) {
  const p = LAYOUT.basket;
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.5;
  roundRect(ctx, p.x, p.y, p.w, p.h, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('Harvest Basket', p.x + 14, p.y + 18);
  ctx.font = '13px Verdana, sans-serif';
  ctx.fillStyle = '#8a7a5a';
  ctx.textAlign = 'right';
  ctx.fillText(`earned ${state.earned} coins · ${state.harvested} picked`, p.x + p.w - 14, p.y + 18);
  ctx.textAlign = 'left';
  if (basketTotal(state) === 0) {
    ctx.fillStyle = '#b09a7a';
    ctx.font = '13px Verdana, sans-serif';
    ctx.fillText('Nothing harvested yet — ripe crops glow READY.', p.x + 14, p.y + 52);
    ctx.fillText('Click one to pick it and earn coins.', p.x + 14, p.y + 76);
  } else {
    const held = CROPS.filter((c) => (state.basket[c.id] || 0) > 0);
    held.forEach((crop, i) => {
      const chipW = (p.w - 28 - 2 * 10) / 3;
      const x = p.x + 14 + (i % 3) * (chipW + 10);
      const y = p.y + 38 + Math.floor(i / 3) * 46;
      ctx.fillStyle = '#fdf3d8';
      ctx.strokeStyle = 'rgba(0,0,0,0.1)';
      ctx.lineWidth = 1;
      roundRect(ctx, x, y, chipW, 42, 8);
      ctx.fill();
      ctx.stroke();
      ctx.save();
      roundRect(ctx, x + 2, y + 1, 42, 40, 7);
      ctx.clip();
      drawCrop(ctx, crop, 3, x + 23, y + 40, 34);
      ctx.restore();
      ctx.fillStyle = INK;
      ctx.font = 'bold 14px Verdana, sans-serif';
      ctx.fillText(`${crop.name}`, x + 48, y + 15);
      ctx.fillStyle = '#8a5a1d';
      ctx.font = 'bold 13px Verdana, sans-serif';
      ctx.fillText(`×${state.basket[crop.id]} picked`, x + 48, y + 30);
    });
    if (held.length <= 3) {
      ctx.fillStyle = '#8a7a5a';
      ctx.font = '13px Verdana, sans-serif';
      ctx.fillText('Ripe beds glow READY — click one to pick it.', p.x + 14, p.y + 106);
    }
  }
  ctx.textBaseline = 'alphabetic';
}

function drawControls(ctx, state, ui) {
  const p = LAYOUT.controls;
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.5;
  roundRect(ctx, p.x, p.y, p.w, p.h, 12);
  ctx.fill();
  ctx.stroke();
  // End Day button.
  const b = endDayRect();
  ctx.fillStyle = state.over ? '#9aa5a0' : '#5da24f';
  ctx.strokeStyle = '#3f7a2e';
  ctx.lineWidth = 2;
  roundRect(ctx, b.x, b.y, b.w, b.h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 19px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(state.over ? 'Season Over' : 'End Day  ▸', b.x + b.w / 2, b.y + b.h / 2);
  ctx.textAlign = 'left';
  // Mute toggle.
  const m = muteRect();
  ctx.fillStyle = '#eef3f6';
  ctx.strokeStyle = 'rgba(0,0,0,0.12)';
  roundRect(ctx, m.x, m.y, m.w, m.h, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = '13px Verdana, sans-serif';
  ctx.fillText(ui.muted ? 'Sound: Off  [M]' : 'Sound: On  [M]', m.x + 12, m.y + m.h / 2 + 1);
  // Help lines.
  ctx.fillStyle = '#8a7a5a';
  ctx.font = '12px Verdana, sans-serif';
  ctx.fillText('Space ends the day · R restarts', m.x + 170, m.y + m.h / 2 + 1);
  ctx.fillStyle = INK;
  ctx.font = 'bold 13px Verdana, sans-serif';
  ctx.fillText(`${state.planted} planted · ${state.watered} watered · ${state.harvested} picked`, p.x + 14, p.y + 104);
  ctx.fillStyle = '#8a7a5a';
  ctx.font = '12px Verdana, sans-serif';
  ctx.fillText('Rain waters free · sunflowers cheer neighbours (+25%)', p.x + 14, p.y + 122);
  ctx.textBaseline = 'alphabetic';
}

function drawToasts(ctx, state, ui) {
  const now = ui.now;
  let y = LAYOUT.garden.y + LAYOUT.garden.h - 8;
  const visible = state.toasts.slice(-3);
  for (let i = visible.length - 1; i >= 0; i--) {
    const toast = visible[i];
    const age = now - (toast.born || now);
    const alpha = age > 3200 ? Math.max(0, 1 - (age - 3200) / 800) : 1;
    if (alpha <= 0) continue;
    ctx.globalAlpha = alpha;
    ctx.font = 'bold 14px Verdana, sans-serif';
    const w = ctx.measureText(toast.text).width + 28;
    ctx.fillStyle = 'rgba(46,60,35,0.92)';
    roundRect(ctx, LAYOUT.garden.x + 8, y - 26, w, 26, 13);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(toast.text, LAYOUT.garden.x + 22, y - 13);
    ctx.globalAlpha = 1;
    y -= 32;
  }
  ctx.textBaseline = 'alphabetic';
}

function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(30,40,25,0.55)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  const w = 560;
  const h = 240;
  const x = (CANVAS_WIDTH - w) / 2;
  const y = (CANVAS_HEIGHT - h) / 2;
  ctx.fillStyle = '#f7ecd2';
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = 'bold 30px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(state.won ? 'Harvest Festival!' : 'Season Over', x + w / 2, y + 52);
  ctx.font = '16px Verdana, sans-serif';
  const line = state.won
    ? `You earned ${state.coins} coins in ${GOAL_DAY} days — the goal is met!`
    : `You earned ${state.coins} of ${GOAL_COINS} coins. The frost came early.`;
  ctx.fillText(line, x + w / 2, y + 100);
  ctx.fillStyle = '#8a7a5a';
  ctx.font = '14px Verdana, sans-serif';
  ctx.fillText(`${state.harvested} crops picked · ${state.planted} seeds planted · ${state.watered} beds watered`, x + w / 2, y + 132);
  ctx.fillStyle = '#5da24f';
  ctx.font = 'bold 16px Verdana, sans-serif';
  ctx.fillText('Press R to plant a new season', x + w / 2, y + 178);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}
