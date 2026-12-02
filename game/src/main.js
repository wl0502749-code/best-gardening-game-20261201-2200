// Sunpatch Garden — entry point. Wires the canvas, the fixed-step loop, the
// input and the screens together. With ?shot=start|play|end&seed=N it renders
// one staged frame (for screenshots) instead of starting the live game.

import { BEST_KEY, CROP_ORDER, FIELD, STEP } from './config.js';
import {
  buySeed, createWorld, EVENT_GAMEOVER, EVENT_SEASON, harvestAt, plantAt,
  refillCan, resetWorld, scoreOf, stepWorld, usePlot, waterAt,
} from './world.js';
import { draw, SCREEN_OVER, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { attachInput, createInput, moveVector, nearestPlot } from './input.js';
import { sfx, unlockAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shotName = params.get('shot');

const world = createWorld(seed);
const input = createInput();
let screen = SCREEN_TITLE;
let best = 0;
try { best = Number(localStorage.getItem(BEST_KEY) || '0') || 0; } catch { best = 0; }

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
  ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
}
window.addEventListener('resize', resize);
resize();

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function saveBest() {
  const score = scoreOf(world);
  if (score > best) {
    best = score;
    try { localStorage.setItem(BEST_KEY, String(best)); } catch { /* private mode */ }
  }
}

function startGame() {
  resetWorld(world, (Math.random() * 1e9) | 0);
  screen = SCREEN_PLAY;
  announce('A new year in the garden. Spring, day 1.');
}

function handleClick(click) {
  unlockAudio();
  if (screen === SCREEN_TITLE) { startGame(); return; }
  if (screen === SCREEN_OVER) {
    if (click.kind === 'anywhere' || click.kind === 'plot') startGame();
    return;
  }
  if (screen === SCREEN_PAUSE) { screen = SCREEN_PLAY; return; }
  if (click.kind === 'pond') {
    if (refillCan(world)) sfx.water();
    return;
  }
  if (click.kind === 'shop') {
    if (buySeed(world, click.key)) { sfx.coin(); world.selectedSeed = click.key; world.selectedTool = 'seed'; }
    else sfx.error();
    return;
  }
  if (click.kind === 'tool') {
    const slot = click.slot;
    if (slot.kind === 'seed') { world.selectedSeed = slot.key; world.selectedTool = 'seed'; }
    else world.selectedTool = slot.kind;
    sfx.plant();
    return;
  }
  if (click.kind === 'plot') {
    const before = world.coins;
    const wasCrop = world.plots[click.index].crop;
    const ok = usePlot(world, click.index);
    if (ok) {
      const plot = world.plots[click.index];
      if (world.coins > before) { sfx.harvest(); sfx.coin(); }
      else if (!wasCrop && plot.crop) sfx.plant();
      else sfx.water();
    } else sfx.error();
  }
}

function handleKey(key) {
  unlockAudio();
  if (key === 'enter') {
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startGame();
    return;
  }
  if (key === 'r') {
    if (screen === SCREEN_OVER) { startGame(); return; }
    if (screen === SCREEN_PLAY && refillCan(world)) sfx.water();
    return;
  }
  if (key === 'p' || key === 'escape') {
    if (screen === SCREEN_PLAY) screen = SCREEN_PAUSE;
    else if (screen === SCREEN_PAUSE) screen = SCREEN_PLAY;
    return;
  }
  if (screen !== SCREEN_PLAY) return;
  if (key >= '1' && key <= '4') {
    world.selectedSeed = CROP_ORDER[Number(key) - 1];
    world.selectedTool = 'seed';
    return;
  }
  if (key === '5') { world.selectedTool = 'can'; return; }
  if (key === '6') { world.selectedTool = 'basket'; return; }
  if (key === ' ') {
    const i = nearestPlot(world);
    if (i >= 0) {
      const before = world.coins;
      if (usePlot(world, i)) {
        if (world.coins > before) { sfx.harvest(); sfx.coin(); }
        else sfx.water();
      } else sfx.error();
    }
  }
}

attachInput(input, canvas, { onKey: handleKey });

function frame(now) {
  // Fixed-step simulation; rendering every animation frame.
  let dt = (now - frame.last) / 1000;
  frame.last = now;
  if (dt > 0.25) dt = 0.25;
  frame.acc += dt;
  while (frame.acc >= STEP) {
    frame.acc -= STEP;
    if (screen === SCREEN_PLAY) {
      const event = stepWorld(world, STEP, moveVector(input));
      if (event === EVENT_SEASON) sfx.season();
      if (event === EVENT_GAMEOVER) {
        screen = SCREEN_OVER;
        saveBest();
        sfx.over();
        announce(world.overReason);
      }
    }
    while (input.clicks.length > 0) handleClick(input.clicks.shift());
  }
  draw(ctx, world, screen, input, best);
  requestAnimationFrame(frame);
}
frame.last = performance.now();
frame.acc = 0;

// Screenshot mode: stage one deterministic frame and stop.
if (shotName) {
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  best = staged.best;
  draw(ctx, world, screen, input, best);
  document.title = `Sunpatch Garden — shot ${shotName}`;
} else {
  requestAnimationFrame(frame);
}
