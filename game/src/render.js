// All drawing: the garden, the gardener with her watering can, the season
// calendar, the seed shop and the title / pause / game-over screens.
// Everything is drawn with canvas shapes — no image files.

import {
  CAN_CAPACITY, CROPS, CROP_ORDER, DAYS_PER_SEASON, FIELD, FONT, GRID,
  PALETTE, SEASONS, SEASON_GOALS, STAGES,
} from './config.js';
import { gradeOf, isMature, plotCenter, scoreOf, stageOf } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';

const SIDEBAR_X = 16;
const SIDEBAR_W = 232;
const SHOP_X = 1024;
const SHOP_W = 240;
const TOPBAR_H = 64;
const TOOLBAR_Y = 648;

/** Layout of the clickable shop cards, shared with input.js. */
export function shopRects() {
  return CROP_ORDER.map((key, i) => ({ key, x: SHOP_X + 10, y: 116 + i * 96, w: SHOP_W - 20, h: 86 }));
}

/** Layout of the toolbar slots, shared with input.js. */
export function toolbarRects() {
  const slots = [];
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    slots.push({ kind: 'seed', key: CROP_ORDER[i], x: 300 + i * 92, y: TOOLBAR_Y + 8, w: 84, h: 56 });
  }
  slots.push({ kind: 'can', key: 'can', x: 300 + 4 * 92, y: TOOLBAR_Y + 8, w: 84, h: 56 });
  slots.push({ kind: 'basket', key: 'basket', x: 300 + 5 * 92, y: TOOLBAR_Y + 8, w: 84, h: 56 });
  return slots;
}

/** The pond circle, shared with input.js. */
export function pondRect() {
  return { x: 950, y: 575, r: 44 };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', bold = false) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? 'bold ' : ''}${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function drawCoin(ctx, x, y, r) {
  ctx.fillStyle = '#f2c94c';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#b8860b';
  ctx.font = `bold ${r}px ${FONT}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('¢', x, y + 1);
}

function drawHeart(ctx, x, y, filled) {
  ctx.fillStyle = filled ? '#e2574c' : '#cbb9a0';
  ctx.beginPath();
  ctx.moveTo(x, y + 7);
  ctx.bezierCurveTo(x - 9, y - 2, x - 5, y - 10, x, y - 4);
  ctx.bezierCurveTo(x + 5, y - 10, x + 9, y - 2, x, y + 7);
  ctx.fill();
}

/** A crop at a growth stage, drawn centred at (x, y) with the given size. */
function drawCrop(ctx, cropKey, stage, x, y, size) {
  const crop = CROPS[cropKey];
  if (stage === 5) {
    // Wilted: grey, drooping stem and leaves only.
    ctx.strokeStyle = '#8a7a63';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, y + size * 0.32); ctx.quadraticCurveTo(x + 8, y, x + 14, y + size * 0.2); ctx.stroke();
    ctx.fillStyle = '#a89a80';
    ctx.beginPath(); ctx.ellipse(x + 14, y + size * 0.18, 10, 5, 0.6, 0, Math.PI * 2); ctx.fill();
    return;
  }
  if (stage === 0) {
    // Seeds: three dots on the soil.
    ctx.fillStyle = crop.seedColor;
    for (const [dx, dy] of [[-10, 4], [0, -2], [10, 5]]) {
      ctx.beginPath(); ctx.arc(x + dx, y + dy, 4, 0, Math.PI * 2); ctx.fill();
    }
    return;
  }
  const stemH = size * (0.25 + stage * 0.14);
  const stemW = Math.max(3, size * 0.05);
  ctx.strokeStyle = '#3f7d33';
  ctx.lineWidth = stemW;
  ctx.beginPath(); ctx.moveTo(x, y + size * 0.32); ctx.lineTo(x, y + size * 0.32 - stemH); ctx.stroke();
  // Leaves.
  ctx.fillStyle = crop.leaf;
  const leafR = size * (0.16 + stage * 0.05);
  ctx.beginPath(); ctx.ellipse(x - leafR, y + size * 0.32 - stemH * 0.55, leafR, leafR * 0.55, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + leafR, y + size * 0.32 - stemH * 0.45, leafR, leafR * 0.55, 0.5, 0, Math.PI * 2); ctx.fill();
  if (stage >= 3) {
    // Bud / flower / fruit on top.
    const topY = y + size * 0.32 - stemH;
    if (stage === 3) {
      ctx.fillStyle = cropKey === 'moonflower' ? '#f5e6a3' : '#f7d774';
      ctx.beginPath(); ctx.arc(x, topY, size * 0.13, 0, Math.PI * 2); ctx.fill();
    } else {
      const fruitR = cropKey === 'pumpkin' ? size * 0.3 : size * (0.15 + (cropKey === 'sunberry' ? 0.02 : 0));
      ctx.fillStyle = crop.fruit;
      if (cropKey === 'pumpkin') {
        ctx.beginPath(); ctx.ellipse(x, topY + 4, fruitR, fruitR * 0.85, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#c96a1e'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x, topY - fruitR * 0.7); ctx.lineTo(x, topY + fruitR * 0.7); ctx.stroke();
      } else if (cropKey === 'carrot') {
        ctx.beginPath(); ctx.moveTo(x - 8, topY - 4); ctx.lineTo(x + 8, topY - 4); ctx.lineTo(x, topY + size * 0.3); ctx.closePath(); ctx.fill();
      } else if (cropKey === 'moonflower') {
        ctx.fillStyle = '#c9a7f5';
        for (let p = 0; p < 8; p += 1) {
          const a = (p / 8) * Math.PI * 2;
          ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * fruitR, topY + Math.sin(a) * fruitR, fruitR * 0.55, fruitR * 0.28, a, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#f5e6a3';
        ctx.beginPath(); ctx.arc(x, topY, fruitR * 0.7, 0, Math.PI * 2); ctx.fill();
      } else {
        // Sunberry: a cluster of round berries.
        for (const [dx, dy] of [[-9, 0], [9, 0], [0, -8], [-4, 7], [5, 7]]) {
          ctx.beginPath(); ctx.arc(x + dx, topY + dy, 7, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.beginPath(); ctx.arc(x - 11, topY - 3, 2, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  if (stage === 5) {
    // Wilted: grey, drooping.
    ctx.strokeStyle = '#8a7a63';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, y + size * 0.32); ctx.quadraticCurveTo(x + 8, y, x + 14, y + size * 0.2); ctx.stroke();
    ctx.fillStyle = '#a89a80';
    ctx.beginPath(); ctx.ellipse(x + 14, y + size * 0.18, 10, 5, 0.6, 0, Math.PI * 2); ctx.fill();
  }
}

function drawPlot(ctx, world, i, hover) {
  const col = i % GRID.cols;
  const row = Math.floor(i / GRID.cols);
  const x = GRID.x + col * (GRID.plotW + GRID.gapX);
  const y = GRID.y + row * (GRID.plotH + GRID.gapY);
  const plot = world.plots[i];
  const season = SEASONS[world.season];
  // Soil.
  ctx.fillStyle = season.soil;
  roundRect(ctx, x, y, GRID.plotW, GRID.plotH, 12); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  for (let r = 0; r < 3; r += 1) {
    ctx.fillRect(x + 12, y + 22 + r * 38, GRID.plotW - 24, 5);
  }
  // Moisture tint: wet soil is darker and glossy.
  if (plot.crop && plot.moisture > 0.25) {
    ctx.fillStyle = `rgba(40,90,160,${0.18 * plot.moisture})`;
    roundRect(ctx, x, y, GRID.plotW, GRID.plotH, 12); ctx.fill();
  }
  // Moisture bar.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  roundRect(ctx, x + 10, y + GRID.plotH - 14, GRID.plotW - 20, 7, 3); ctx.fill();
  ctx.fillStyle = plot.moisture > 0.25 ? '#5aa9e6' : '#d98a4a';
  roundRect(ctx, x + 10, y + GRID.plotH - 14, (GRID.plotW - 20) * plot.moisture, 7, 3); ctx.fill();
  if (plot.crop) {
    drawCrop(ctx, plot.crop, stageOf(plot), x + GRID.plotW / 2, y + GRID.plotH / 2 - 6, 62);
    if (isMature(plot)) {
      text(ctx, 'READY!', x + GRID.plotW / 2, y + 16, 13, '#ffe9a8', 'center', true);
    } else if (plot.wilted) {
      text(ctx, 'WILTED', x + GRID.plotW / 2, y + 16, 13, '#e8b4a0', 'center', true);
    }
  } else {
    text(ctx, 'empty bed', x + GRID.plotW / 2, y + GRID.plotH / 2, 14, 'rgba(255,255,255,0.45)', 'center');
  }
  if (plot.weed) {
    // Spiky weed tufts along the bottom edge of the bed.
    ctx.fillStyle = '#5d7a1e';
    for (const [dx, dy] of [[-52, 40], [52, 40], [-20, 46], [24, 44]]) {
      ctx.beginPath();
      ctx.moveTo(x + GRID.plotW / 2 + dx, y + GRID.plotH / 2 + dy);
      ctx.lineTo(x + GRID.plotW / 2 + dx - 6, y + GRID.plotH / 2 + dy - 16);
      ctx.lineTo(x + GRID.plotW / 2 + dx + 6, y + GRID.plotH / 2 + dy - 16);
      ctx.closePath(); ctx.fill();
    }
    text(ctx, 'WEED — click to pull', x + GRID.plotW / 2, y + GRID.plotH - 26, 12, '#e8f5c8', 'center', true);
  }
  if (plot.pest) {
    ctx.fillStyle = '#2b2b2b';
    ctx.beginPath(); ctx.arc(x + GRID.plotW / 2 + 34, y + 26, 7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + GRID.plotW / 2 + 22, y + 22, 5, 0, Math.PI * 2); ctx.fill();
    text(ctx, 'APHIDS!', x + GRID.plotW / 2, y + GRID.plotH - 26, 12, '#ffb3a0', 'center', true);
  }
  if (hover) {
    ctx.strokeStyle = '#fff8e7';
    ctx.lineWidth = 3;
    roundRect(ctx, x - 2, y - 2, GRID.plotW + 4, GRID.plotH + 4, 14); ctx.stroke();
  }
}

function drawGardener(ctx, world) {
  const g = world.gardener;
  const holdingCan = world.selectedTool === 'can' || world.selectedTool === 'seed';
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(g.x, g.y + 26, 22, 7, 0, 0, Math.PI * 2); ctx.fill();
  // Body (apron) and head.
  ctx.fillStyle = '#4a7c59';
  roundRect(ctx, g.x - 13, g.y - 6, 26, 30, 8); ctx.fill();
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath(); ctx.arc(g.x, g.y - 14, 11, 0, Math.PI * 2); ctx.fill();
  // Straw hat.
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath(); ctx.ellipse(g.x, g.y - 20, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(g.x, g.y - 22, 9, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(g.x - 9, g.y - 24, 18, 3);
  // Watering can in hand.
  if (holdingCan) {
    ctx.fillStyle = '#7fb3d5';
    roundRect(ctx, g.x + 12, g.y - 4, 20, 14, 4); ctx.fill();
    ctx.strokeStyle = '#5d8aa8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(g.x + 30, g.y + 2); ctx.lineTo(g.x + 40, g.y - 8); ctx.stroke();
    ctx.fillStyle = '#5aa9e6';
    ctx.beginPath(); ctx.arc(g.x + 41, g.y - 9, 3, 0, Math.PI * 2); ctx.fill();
  }
  // Basket in hand.
  if (world.selectedTool === 'basket') {
    ctx.fillStyle = '#a67c52';
    ctx.beginPath(); ctx.ellipse(g.x + 24, g.y + 8, 12, 8, 0, 0, Math.PI * 2); ctx.fill();
  }
}

function drawTopbar(ctx, world) {
  ctx.fillStyle = PALETTE.topbar;
  ctx.fillRect(0, 0, FIELD.width, TOPBAR_H);
  text(ctx, '🌻 Sunpatch Garden', 20, 32, 24, PALETTE.topbarInk, 'left', true);
  // Coins.
  drawCoin(ctx, 300, 32, 13);
  text(ctx, `${world.coins}`, 320, 33, 22, PALETTE.topbarInk, 'left', true);
  // Season + day.
  const season = SEASONS[world.season];
  text(ctx, `${season.name} · Day ${world.day}/${DAYS_PER_SEASON}`, 480, 33, 20, PALETTE.topbarInk, 'left', true);
  // Season goal progress.
  const goal = SEASON_GOALS[world.season];
  text(ctx, `Season goal ${Math.min(world.earnedThisSeason, goal)}/${goal} coins`, 760, 33, 18, PALETTE.topbarInk, 'left');
  // Hearts.
  for (let i = 0; i < 3; i += 1) drawHeart(ctx, 1000 + i * 26, 32, i < world.hearts);
  // Score.
  text(ctx, `Score ${scoreOf(world)}`, 1120, 33, 20, PALETTE.topbarInk, 'left', true);
}

function drawCalendar(ctx, world) {
  const x = SIDEBAR_X, y = 84;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x, y, SIDEBAR_W, 196, 12); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, '📅 Season Calendar', x + 14, y + 20, 16, PALETTE.ink, 'left', true);
  SEASONS.forEach((s, si) => {
    const ry = y + 44 + si * 36;
    const current = si === world.season;
    const done = si < world.season || world.yearDone;
    ctx.fillStyle = current ? s.leaf : done ? '#cbb9a0' : '#efe6d0';
    roundRect(ctx, x + 12, ry, 208, 30, 8); ctx.fill();
    if (current) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); }
    text(ctx, s.name, x + 22, ry + 16, 14, current ? '#fff' : PALETTE.ink, 'left', true);
    // Day dots for the current season; a check for finished ones.
    if (current) {
      for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
        ctx.fillStyle = d < world.day ? '#fff8e7' : 'rgba(255,255,255,0.45)';
        ctx.beginPath(); ctx.arc(x + 96 + d * 5.6, ry + 15, 2.2, 0, Math.PI * 2); ctx.fill();
      }
    } else if (done) {
      text(ctx, '✓ done', x + 170, ry + 16, 12, PALETTE.muted, 'left', true);
    } else {
      text(ctx, `${SEASON_GOALS[si]} coins`, x + 150, ry + 16, 12, PALETTE.muted, 'left');
    }
  });
}

function drawInventory(ctx, world) {
  const x = SIDEBAR_X, y = 292;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x, y, SIDEBAR_W, 250, 12); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, '🎒 Seeds & Harvest', x + 14, y + 20, 16, PALETTE.ink, 'left', true);
  CROP_ORDER.forEach((key, i) => {
    const ry = y + 54 + i * 44;
    const crop = CROPS[key];
    drawCrop(ctx, key, 4, x + 26, ry + 6, 26);
    text(ctx, crop.name, x + 48, ry + 10, 14, PALETTE.ink, 'left', true);
    text(ctx, `seeds ×${world.seeds[key] ?? 0}`, x + 48, ry + 26, 12, PALETTE.muted, 'left');
    text(ctx, `harvested ${world.harvested[key]}`, x + 150, ry + 18, 12, PALETTE.muted, 'left');
  });
  text(ctx, `Total harvests: ${world.harvests}`, x + 14, y + 234, 14, PALETTE.ink, 'left', true);
}

function drawPond(ctx, world) {
  const p = pondRect();
  ctx.fillStyle = '#7cc4e8';
  ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r + 14, p.r - 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#a5d8f0';
  ctx.beginPath(); ctx.ellipse(p.x - 12, p.y - 8, p.r - 18, p.r - 26, 0, 0, Math.PI * 2); ctx.fill();
  text(ctx, '💧 Pond — click to refill can', p.x, p.y + p.r + 14, 13, '#2c5f7c', 'center', true);
}

function drawShop(ctx, world) {
  const x = SHOP_X;
  text(ctx, '🛒 Seed Shop', x + 10, 92, 18, PALETTE.ink, 'left', true);
  for (const r of shopRects()) {
    const crop = CROPS[r.key];
    const afford = world.coins >= crop.cost;
    ctx.fillStyle = afford ? PALETTE.panel : '#e8e0d0';
    roundRect(ctx, r.x, r.y, r.w, r.h, 10); ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2; ctx.stroke();
    drawCrop(ctx, r.key, 4, r.x + 28, r.y + 34, 34);
    text(ctx, crop.name, r.x + 52, r.y + 18, 15, PALETTE.ink, 'left', true);
    text(ctx, crop.blurb, r.x + 52, r.y + 36, 11, PALETTE.muted, 'left');
    drawCoin(ctx, r.x + 60, r.y + 62, 8);
    text(ctx, `${crop.cost}  ·  sells ${crop.sell}`, r.x + 72, r.y + 63, 13, PALETTE.ink, 'left');
    text(ctx, 'BUY', r.x + r.w - 34, r.y + 62, 13, afford ? '#2e7d32' : PALETTE.muted, 'left', true);
  }
  text(ctx, 'Click a seed card to buy one.', x + 10, 116 + CROP_ORDER.length * 96 + 8, 13, PALETTE.muted, 'left');
  text(ctx, 'Best season shown by faster growth:', x + 10, 116 + CROP_ORDER.length * 96 + 28, 13, PALETTE.muted, 'left');
  text(ctx, 'Sunberry·Summer  Carrot·Spring', x + 10, 116 + CROP_ORDER.length * 96 + 48, 13, PALETTE.muted, 'left');
  text(ctx, 'Pumpkin·Autumn  Moonflower·Summer', x + 10, 116 + CROP_ORDER.length * 96 + 68, 13, PALETTE.muted, 'left');
}

function drawToolbar(ctx, world) {
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(0, TOOLBAR_Y, FIELD.width, FIELD.height - TOOLBAR_Y);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(0, TOOLBAR_Y, FIELD.width, 2);
  text(ctx, 'Tools', 24, TOOLBAR_Y + 36, 16, PALETTE.ink, 'left', true);
  for (const r of toolbarRects()) {
    const selected = (r.kind === 'seed' && world.selectedTool === 'seed' && world.selectedSeed === r.key)
      || (r.kind === 'can' && world.selectedTool === 'can')
      || (r.kind === 'basket' && world.selectedTool === 'basket');
    ctx.fillStyle = selected ? '#cde8c0' : '#efe6d0';
    roundRect(ctx, r.x, r.y, r.w, r.h, 10); ctx.fill();
    if (selected) { ctx.strokeStyle = '#3f7d33'; ctx.lineWidth = 3; ctx.stroke(); }
    if (r.kind === 'seed') {
      drawCrop(ctx, r.key, 4, r.x + r.w / 2, r.y + 14, 20);
      text(ctx, CROPS[r.key].name, r.x + r.w / 2, r.y + 34, 11, PALETTE.ink, 'center', true);
      text(ctx, `×${world.seeds[r.key] ?? 0}  [${CROP_ORDER.indexOf(r.key) + 1}]`, r.x + r.w / 2, r.y + 48, 10, PALETTE.muted, 'center');
    } else if (r.kind === 'can') {
      text(ctx, '🚿 Can', r.x + 42, r.y + 18, 13, PALETTE.ink, 'center', true);
      text(ctx, '[5] water', r.x + 42, r.y + 36, 11, PALETTE.muted, 'center');
    } else {
      text(ctx, '🧺 Basket', r.x + 42, r.y + 18, 13, PALETTE.ink, 'center', true);
      text(ctx, '[6] harvest', r.x + 42, r.y + 36, 11, PALETTE.muted, 'center');
    }
  }
  const hint = world.message && world.messageTime > 0
    ? world.message
    : 'Click a bed to plant / water / harvest · WASD to walk · P pauses';
  text(ctx, hint, 860, TOOLBAR_Y + 22, 12, PALETTE.ink, 'left');
  // Watering-can gauge, in the toolbar so it never overlaps a bed.
  text(ctx, `Can ${world.canWater}/${CAN_CAPACITY}`, 900, TOOLBAR_Y + 48, 13, '#2c5f7c', 'left', true);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  roundRect(ctx, 1010, TOOLBAR_Y + 41, 130, 12, 6); ctx.fill();
  ctx.fillStyle = '#5aa9e6';
  roundRect(ctx, 1010, TOOLBAR_Y + 41, 130 * (world.canWater / CAN_CAPACITY), 12, 6); ctx.fill();
}

function drawEffects(ctx, world) {
  for (const d of world.drops) {
    ctx.fillStyle = 'rgba(90,169,230,0.85)';
    ctx.beginPath(); ctx.arc(d.x, d.y, 3, 0, Math.PI * 2); ctx.fill();
  }
  for (const s of world.sparkles) {
    ctx.fillStyle = `rgba(242,201,76,${Math.max(0, s.life)})`;
    ctx.beginPath(); ctx.arc(s.x, s.y, 4, 0, Math.PI * 2); ctx.fill();
  }
  for (const f of world.floaters) {
    text(ctx, f.text, f.x, f.y, 15, f.color, 'center', true);
  }
}

function drawGardenScene(ctx, world, ui) {
  const season = SEASONS[world.season];
  // Sky and lawn.
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, TOPBAR_H, FIELD.width, FIELD.height - TOPBAR_H);
  ctx.fillStyle = season.leaf;
  ctx.fillRect(0, TOPBAR_H, FIELD.width, FIELD.height - TOPBAR_H);
  // Lawn texture: soft darker patches.
  ctx.fillStyle = 'rgba(0,0,0,0.05)';
  for (let i = 0; i < 40; i += 1) {
    const px = 250 + ((i * 173) % 740);
    const py = 90 + ((i * 97) % 540);
    ctx.beginPath(); ctx.ellipse(px, py, 26, 12, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Fence along the garden edge, with posts so it reads as a fence.
  ctx.fillStyle = '#a67c52';
  ctx.fillRect(GRID.x - 14, GRID.y - 12, GRID.cols * (GRID.plotW + GRID.gapX) + 28, 8);
  for (let i = 0; i <= GRID.cols; i += 1) {
    ctx.fillRect(GRID.x - 14 + i * (GRID.plotW + GRID.gapX) - 3, GRID.y - 20, 8, 18);
  }
  drawCalendar(ctx, world);
  drawInventory(ctx, world);
  drawShop(ctx, world);
  for (let i = 0; i < world.plots.length; i += 1) drawPlot(ctx, world, i, ui.hoverPlot === i);
  drawPond(ctx, world);
  drawGardener(ctx, world);
  drawEffects(ctx, world);
  drawToolbar(ctx, world);
}

function overlay(ctx, title, lines, foot) {
  ctx.fillStyle = 'rgba(30,40,25,0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 290, 130, 700, 460, 18); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, title, 640, 180, 34, PALETTE.ink, 'center', true);
  let y = 240;
  for (const line of lines) {
    text(ctx, line, 640, y, 17, PALETTE.ink, 'center');
    y += 30;
  }
  if (foot) text(ctx, foot, 640, 540, 16, PALETTE.muted, 'center');
}

export function draw(ctx, world, screen, ui, best) {
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  drawTopbar(ctx, world);
  if (screen === SCREEN_TITLE) {
    drawGardenScene(ctx, world, { hoverPlot: -1 });
    overlay(ctx, '🌻 Sunpatch Garden', [
      'A tiny original gardening game. Plant seeds, keep the soil wet,',
      'pull weeds, shoo aphids, and sell your harvest at market.',
      'Each season has a coin goal — miss it and you lose a heart.',
      'Grow through all four seasons to finish the year!',
      '',
      'Move: WASD / arrows · Click a bed to plant, water or harvest',
      '1–4 pick a seed · 5 watering can · 6 basket · Space: use bed',
      'R refill can at the pond · P pause',
    ], 'Click or press Enter to start');
    return;
  }
  drawGardenScene(ctx, world, ui);
  if (screen === SCREEN_PAUSE) {
    overlay(ctx, 'Paused', ['The garden waits for you.', 'Water evaporates slowly even while paused —', 'no, it does not. Take your time.'], 'Press P or click to carry on');
  }
  if (screen === SCREEN_OVER) {
    const lines = [
      world.overReason,
      '',
      `Score: ${scoreOf(world)}   ·   Grade: ${gradeOf(world)}`,
      `Coins earned: ${world.totalEarned}   ·   Harvests: ${world.harvests}`,
      `Planted ${world.stats.planted} · Watered ${world.stats.watered} · Weeds pulled ${world.stats.weedsPulled} · Pests shooed ${world.stats.pestsShooed}`,
      '',
      best > 0 ? `Best score: ${best}` : 'Your first year in the books!',
    ];
    overlay(ctx, world.yearDone ? '🌻 Year Complete!' : '🥀 Garden Over', lines, 'Press R or click to play again');
  }
}
