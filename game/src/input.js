// Mossbell Garden — mouse and keyboard input.
// One job: turn clicks and keys into game actions. Hit-testing uses the
// same rectangles render.js draws, so a button is clickable exactly
// where it is painted.

import { CROPS, CROP_BY_KEY, LAYOUT, TOOLS, plotRect, plotIndex } from './config.js';
import { seedRowRect, toolRect, endDayRect, muteRect } from './render.js';

function inside(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  return {
    x: (event.clientX - rect.left) * scaleX,
    y: (event.clientY - rect.top) * scaleY,
  };
}

// handlers: { onPlot(index), onSeed(cropId), onTool(toolId), onEndDay(),
//             onMute(), onRestart(), onHover(index|null), onMove(x, y) }
export function attachInput(canvas, state, ui, handlers) {
  canvas.addEventListener('mousemove', (event) => {
    const p = canvasPoint(canvas, event);
    ui.mouse = p;
    ui.hoverPlot = plotAt(p.x, p.y);
    if (handlers.onHover) handlers.onHover(ui.hoverPlot);
  });

  canvas.addEventListener('mouseleave', () => {
    ui.mouse = null;
    ui.hoverPlot = null;
  });

  canvas.addEventListener('click', (event) => {
    const p = canvasPoint(canvas, event);
    handleClick(canvas, state, ui, handlers, p.x, p.y);
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === ' ') {
      event.preventDefault();
      handlers.onEndDay();
      return;
    }
    if (key === 'm') {
      handlers.onMute();
      return;
    }
    if (key === 'r' && state.over) {
      handlers.onRestart();
      return;
    }
    if (CROP_BY_KEY[key]) {
      state.selectedCropId = CROP_BY_KEY[key].id;
      state.selectedTool = 'plant';
      handlers.onSeed(state.selectedCropId);
      return;
    }
    const tool = TOOLS.find((t) => t.key.toLowerCase() === key);
    if (tool) {
      state.selectedTool = tool.id;
      handlers.onTool(tool.id);
    }
  });
}

export function plotAt(x, y) {
  const g = LAYOUT.garden;
  const p = LAYOUT.plot;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 6; col++) {
      const r = plotRect(col, row);
      if (inside(x, y, r)) return plotIndex(col, row);
    }
  }
  return null;
}

export function handleClick(canvas, state, ui, handlers, x, y) {
  // Seed rows, in the pouch's own order.
  for (let i = 0; i < CROPS.length; i++) {
    if (inside(x, y, seedRowRect(i))) {
      const crop = CROPS[i];
      state.selectedCropId = crop.id;
      state.selectedTool = 'plant';
      handlers.onSeed(crop.id);
      return;
    }
  }
  // Tool buttons.
  for (let i = 0; i < TOOLS.length; i++) {
    if (inside(x, y, toolRect(i))) {
      state.selectedTool = TOOLS[i].id;
      handlers.onTool(TOOLS[i].id);
      return;
    }
  }
  // End Day.
  if (inside(x, y, endDayRect())) {
    handlers.onEndDay();
    return;
  }
  // Mute.
  if (inside(x, y, muteRect())) {
    handlers.onMute();
    return;
  }
  // Garden plots.
  const index = plotAt(x, y);
  if (index !== null) {
    handlers.onPlot(index);
  }
}
