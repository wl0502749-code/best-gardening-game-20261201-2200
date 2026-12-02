// Keyboard and mouse input: movement keys, tool shortcuts, and clicks on
// plots, shop cards, toolbar slots and the pond. Coordinates are converted
// from screen pixels to the fixed 1280x720 logical field.

import { CROP_ORDER, FIELD, GRID } from './config.js';
import { pondRect, shopRects, toolbarRects } from './render.js';

export function createInput() {
  return {
    keys: new Set(),
    mouse: { x: 0, y: 0, inside: false },
    hoverPlot: -1,
    /** Clicks waiting to be consumed by main.js: {kind, index|key}. */
    clicks: [],
  };
}

function toLogical(input, canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = FIELD.width / rect.width;
  const scaleY = FIELD.height / rect.height;
  return { x: (clientX - rect.left) * scaleX, y: (clientY - rect.top) * scaleY };
}

export function plotAtPoint(x, y) {
  for (let row = 0; row < GRID.rows; row += 1) {
    for (let col = 0; col < GRID.cols; col += 1) {
      const px = GRID.x + col * (GRID.plotW + GRID.gapX);
      const py = GRID.y + row * (GRID.plotH + GRID.gapY);
      if (x >= px && x <= px + GRID.plotW && y >= py && y <= py + GRID.plotH) {
        return row * GRID.cols + col;
      }
    }
  }
  return -1;
}

function pointInRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function attachInput(input, canvas, callbacks) {
  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
    input.keys.add(event.key.toLowerCase());
    callbacks.onKey(event.key.toLowerCase());
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.key.toLowerCase());
  });
  canvas.addEventListener('mousemove', (event) => {
    const p = toLogical(input, canvas, event.clientX, event.clientY);
    input.mouse = { x: p.x, y: p.y, inside: true };
    input.hoverPlot = plotAtPoint(p.x, p.y);
  });
  canvas.addEventListener('mouseleave', () => {
    input.mouse.inside = false;
    input.hoverPlot = -1;
  });
  canvas.addEventListener('click', (event) => {
    const p = toLogical(input, canvas, event.clientX, event.clientY);
    // Pond first.
    const pond = pondRect();
    const dx = p.x - pond.x, dy = p.y - pond.y;
    if (dx * dx + dy * dy <= (pond.r + 14) * (pond.r + 14)) {
      input.clicks.push({ kind: 'pond' });
      return;
    }
    // Shop cards.
    for (const r of shopRects()) {
      if (pointInRect(p.x, p.y, r)) { input.clicks.push({ kind: 'shop', key: r.key }); return; }
    }
    // Toolbar slots.
    for (const r of toolbarRects()) {
      if (pointInRect(p.x, p.y, r)) { input.clicks.push({ kind: 'tool', slot: r }); return; }
    }
    // Garden beds.
    const plot = plotAtPoint(p.x, p.y);
    if (plot >= 0) { input.clicks.push({ kind: 'plot', index: plot }); return; }
    input.clicks.push({ kind: 'anywhere' });
  });
}

/** Movement vector from the held keys, normalised. */
export function moveVector(input) {
  let x = 0, y = 0;
  if (input.keys.has('a') || input.keys.has('arrowleft')) x -= 1;
  if (input.keys.has('d') || input.keys.has('arrowright')) x += 1;
  if (input.keys.has('w') || input.keys.has('arrowup')) y -= 1;
  if (input.keys.has('s') || input.keys.has('arrowdown')) y += 1;
  if (x !== 0 && y !== 0) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
  return { x, y };
}

/** The plot the gardener stands closest to (for the Space key). */
export function nearestPlot(world) {
  let best = -1, bestDist = Infinity;
  for (let i = 0; i < world.plots.length; i += 1) {
    const col = i % GRID.cols, row = Math.floor(i / GRID.cols);
    const cx = GRID.x + col * (GRID.plotW + GRID.gapX) + GRID.plotW / 2;
    const cy = GRID.y + row * (GRID.plotH + GRID.gapY) + GRID.plotH / 2;
    const d = Math.hypot(world.gardener.x - cx, world.gardener.y - cy);
    if (d < bestDist) { bestDist = d; best = i; }
  }
  return bestDist < 150 ? best : -1;
}

export { CROP_ORDER };
