// The garden simulation: plots, crops, water, seasons, money and pests.
// Pure logic — no drawing, no DOM — so the screenshot stager can drive it too.

import {
  CAN_CAPACITY, CROPS, CROP_ORDER, DAY_SECONDS, DAYS_PER_SEASON, DRY_SECONDS,
  GRID, MATURE_GRACE_SECONDS, SEASON_GOALS, SEASONS, START_COINS, START_HEARTS,
  START_SEEDS, STAGES, WATER_PER_PLOT,
} from './config.js';
import { makeRng, pick, randInt } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_GAMEOVER = 1;
export const EVENT_SEASON = 2;

/** One garden bed. crop is a key of CROPS or null; growth 0..1; moisture 0..1. */
function emptyPlot() {
  return { crop: null, growth: 0, moisture: 0.4, weed: false, pest: false, matureTime: 0, wilted: false };
}

export function createWorld(seed = 1) {
  const rng = makeRng(seed);
  const plots = [];
  for (let i = 0; i < GRID.cols * GRID.rows; i += 1) plots.push(emptyPlot());
  return {
    rng,
    plots,
    coins: START_COINS,
    earnedThisSeason: 0,
    totalEarned: 0,
    harvests: 0,
    hearts: START_HEARTS,
    season: 0,           // 0 Spring, 1 Summer, 2 Autumn, 3 Winter
    day: 1,              // 1..DAYS_PER_SEASON within the season
    dayTime: 0,          // seconds into the current day
    yearDone: false,
    over: false,
    overReason: '',
    canWater: CAN_CAPACITY,
    selectedSeed: 'sunberry',
    selectedTool: 'seed', // 'seed' | 'can' | 'basket'
    seeds: { ...START_SEEDS },
    harvested: { sunberry: 0, carrot: 0, pumpkin: 0, moonflower: 0 },
    gardener: { x: GRID.x + GRID.plotW / 2, y: GRID.y + GRID.rows * (GRID.plotH + GRID.gapY) + 46 },
    weedTimer: 11,
    pestTimer: 19,
    message: '',
    messageTime: 0,
    floaters: [],        // {x, y, text, color, life}
    drops: [],           // watering droplets {x, y, vy, life}
    sparkles: [],        // harvest sparkles {x, y, life}
    stats: { planted: 0, watered: 0, weedsPulled: 0, pestsShooed: 0 },
  };
}

export function resetWorld(world, seed = 1) {
  const fresh = createWorld(seed);
  for (const key of Object.keys(fresh)) world[key] = fresh[key];
}

/** Which growth stage (0..4) a plot is in, or 5 when wilted. */
export function stageOf(plot) {
  if (plot.wilted) return 5;
  if (!plot.crop) return -1;
  for (let i = 0; i < STAGES.length; i += 1) {
    if (plot.growth < STAGES[i].until) return i;
  }
  return 4;
}

export function stageName(plot) {
  const s = stageOf(plot);
  return s < 0 ? 'Empty' : s === 5 ? 'Wilted' : STAGES[s].name;
}

export function isMature(plot) {
  return plot.crop !== null && !plot.wilted && plot.growth >= 1;
}

/** Growth multiplier for a crop in the world's current season. */
export function seasonMult(world, cropKey) {
  return CROPS[cropKey].seasonMult[world.season];
}

function seasonName(world) {
  return SEASONS[world.season].name;
}

function setMessage(world, text) {
  world.message = text;
  world.messageTime = 4;
}

function addFloater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, color, life: 1.4 });
}

export function plotCenter(i) {
  const col = i % GRID.cols;
  const row = Math.floor(i / GRID.cols);
  return {
    x: GRID.x + col * (GRID.plotW + GRID.gapX) + GRID.plotW / 2,
    y: GRID.y + row * (GRID.plotH + GRID.gapY) + GRID.plotH / 2,
  };
}

/** Plant the selected (or given) seed in an empty plot. Returns true when planted. */
export function plantAt(world, i, cropKey = world.selectedSeed) {
  const plot = world.plots[i];
  if (!plot || plot.crop) return false;
  if ((world.seeds[cropKey] ?? 0) <= 0) { setMessage(world, `No ${CROPS[cropKey].name} seeds — buy some in the shop!`); return false; }
  world.seeds[cropKey] -= 1;
  plot.crop = cropKey;
  plot.growth = 0;
  plot.moisture = 0.35;
  plot.matureTime = 0;
  plot.wilted = false;
  world.stats.planted += 1;
  const c = plotCenter(i);
  addFloater(world, c.x, c.y - 30, CROPS[cropKey].name, '#3f7d33');
  return true;
}

/** Water a planted plot. Returns true when watered. */
export function waterAt(world, i) {
  const plot = world.plots[i];
  if (!plot || !plot.crop || plot.wilted) return false;
  if (world.canWater < WATER_PER_PLOT) { setMessage(world, 'Can is empty — refill at the pond!'); return false; }
  world.canWater -= WATER_PER_PLOT;
  plot.moisture = 1;
  world.stats.watered += 1;
  const c = plotCenter(i);
  for (let k = 0; k < 10; k += 1) {
    world.drops.push({ x: c.x - 26 + world.rng() * 52, y: c.y - 52, vy: 130 + world.rng() * 60, life: 0.55 });
  }
  return true;
}

/** Harvest a mature (or wilted) plot. Returns the coins earned, 0 when nothing to pick. */
export function harvestAt(world, i) {
  const plot = world.plots[i];
  if (!plot || !plot.crop || (!isMature(plot) && !plot.wilted)) return 0;
  const crop = CROPS[plot.crop];
  const coins = plot.wilted ? Math.max(1, Math.floor(crop.sell / 2)) : crop.sell;
  world.coins += coins;
  world.earnedThisSeason += coins;
  world.totalEarned += coins;
  world.harvests += 1;
  world.harvested[plot.crop] += 1;
  const c = plotCenter(i);
  addFloater(world, c.x, c.y - 30, `+${coins} coins`, '#b8860b');
  for (let k = 0; k < 8; k += 1) {
    world.sparkles.push({ x: c.x - 30 + world.rng() * 60, y: c.y - 30 + world.rng() * 40, life: 0.6 + world.rng() * 0.3 });
  }
  world.plots[i] = emptyPlot();
  return coins;
}

/** Pull a weed off a plot. */
export function pullWeedAt(world, i) {
  const plot = world.plots[i];
  if (!plot || !plot.weed) return false;
  plot.weed = false;
  world.stats.weedsPulled += 1;
  const c = plotCenter(i);
  addFloater(world, c.x, c.y - 30, 'Weed pulled!', '#3f7d33');
  return true;
}

/** Shoo a pest off a plot. */
export function shooPestAt(world, i) {
  const plot = world.plots[i];
  if (!plot || !plot.pest) return false;
  plot.pest = false;
  world.stats.pestsShooed += 1;
  const c = plotCenter(i);
  addFloater(world, c.x, c.y - 30, 'Pest shooed!', '#3f7d33');
  return true;
}

/** Refill the watering can at the pond. */
export function refillCan(world) {
  if (world.canWater >= CAN_CAPACITY) return false;
  world.canWater = CAN_CAPACITY;
  setMessage(world, 'Can refilled at the pond.');
  return true;
}

/** Buy one seed of a crop from the shop. */
export function buySeed(world, cropKey) {
  const crop = CROPS[cropKey];
  if (world.coins < crop.cost) { setMessage(world, `Not enough coins for ${crop.name} seeds.`); return false; }
  world.coins -= crop.cost;
  world.seeds[cropKey] = (world.seeds[cropKey] ?? 0) + 1;
  return true;
}

/** The smart click: weed/pest first, then harvest, water, or plant. */
export function usePlot(world, i) {
  const plot = world.plots[i];
  if (!plot) return false;
  if (plot.weed) return pullWeedAt(world, i);
  if (plot.pest) return shooPestAt(world, i);
  if (world.selectedTool === 'basket') return harvestAt(world, i) > 0;
  if (world.selectedTool === 'can') return waterAt(world, i);
  if (plot.crop) {
    if (isMature(plot) || plot.wilted) return harvestAt(world, i) > 0;
    if (plot.moisture < 0.55) return waterAt(world, i);
    setMessage(world, 'Already growing — keep the soil wet!');
    return false;
  }
  return plantAt(world, i);
}

function spawnWeed(world) {
  const planted = world.plots.map((p, i) => (p.crop && !p.weed ? i : -1)).filter((i) => i >= 0);
  if (planted.length === 0) return;
  const i = pick(world.rng, planted);
  world.plots[i].weed = true;
  const c = plotCenter(i);
  addFloater(world, c.x, c.y - 30, 'A weed sprouted!', '#6b7c2e');
}

function spawnPest(world) {
  const mature = world.plots.map((p, i) => (isMature(p) && !p.pest ? i : -1)).filter((i) => i >= 0);
  if (mature.length === 0) return;
  const i = pick(world.rng, mature);
  world.plots[i].pest = true;
  const c = plotCenter(i);
  addFloater(world, c.x, c.y - 30, 'Aphids! Click to shoo!', '#c0392b');
}

function advanceSeason(world) {
  const goal = SEASON_GOALS[world.season];
  if (world.earnedThisSeason < goal) {
    world.hearts -= 1;
    setMessage(world, `Season goal missed (${world.earnedThisSeason}/${goal} coins) — lost a heart!`);
    if (world.hearts <= 0) {
      world.over = true;
      world.overReason = `The garden withered — the ${seasonName(world)} goal was missed with no hearts left.`;
      return EVENT_GAMEOVER;
    }
  } else {
    world.coins += 15;
    setMessage(world, `Season goal met! Bonus +15 coins.`);
  }
  world.earnedThisSeason = 0;
  world.season += 1;
  world.day = 1;
  world.dayTime = 0;
  if (world.season >= SEASONS.length) {
    // The year is over; stay on Winter in the record so the end screen renders.
    world.season = SEASONS.length - 1;
    world.yearDone = true;
    world.over = true;
    world.overReason = 'A full year of gardening — the harvest is in!';
    return EVENT_GAMEOVER;
  }
  return EVENT_SEASON;
}

/**
 * Advance the simulation by dt seconds. `move` is {x, y} in -1..1 (gardener).
 * Returns an event flag (EVENT_GAMEOVER / EVENT_SEASON / EVENT_NONE).
 */
export function stepWorld(world, dt, move = { x: 0, y: 0 }) {
  if (world.over) return EVENT_NONE;
  let event = EVENT_NONE;

  // Gardener movement, clamped to the garden lawn.
  const speed = 330;
  world.gardener.x = Math.min(GRID.x + GRID.cols * (GRID.plotW + GRID.gapX) - 10, Math.max(GRID.x - 8, world.gardener.x + move.x * speed * dt));
  world.gardener.y = Math.min(GRID.y + GRID.rows * (GRID.plotH + GRID.gapY) + 78, Math.max(GRID.y - 44, world.gardener.y + move.y * speed * dt));

  // Days and seasons.
  world.dayTime += dt;
  if (world.dayTime >= DAY_SECONDS) {
    world.dayTime -= DAY_SECONDS;
    world.day += 1;
    if (world.day > DAYS_PER_SEASON) {
      const ev = advanceSeason(world);
      if (ev === EVENT_GAMEOVER) return ev;
      event = ev;
    }
  }

  // Crops grow only on wet soil; weeds halve growth; pests eat a mature crop after a while.
  for (const plot of world.plots) {
    if (!plot.crop) continue;
    plot.moisture = Math.max(0, plot.moisture - dt / DRY_SECONDS);
    if (plot.moisture > 0 && !plot.wilted) {
      const rate = seasonMult(world, plot.crop) * (plot.weed ? 0.5 : 1);
      plot.growth = Math.min(1, plot.growth + (dt / CROPS[plot.crop].growSeconds) * rate);
    }
    if (isMature(plot)) {
      plot.matureTime += dt;
      if (plot.matureTime > MATURE_GRACE_SECONDS) {
        plot.wilted = true;
        plot.matureTime = 0;
      }
    }
    if (plot.pest && isMature(plot)) {
      plot.pest = false;
      const c = plotCenter(world.plots.indexOf(plot));
      addFloater(world, c.x, c.y - 30, 'Aphids ate the crop!', '#c0392b');
      world.plots[world.plots.indexOf(plot)] = emptyPlot();
    }
  }

  // Weeds and pests arrive on a schedule.
  world.weedTimer -= dt;
  if (world.weedTimer <= 0) { world.weedTimer = 10 + world.rng() * 6; spawnWeed(world); }
  world.pestTimer -= dt;
  if (world.pestTimer <= 0) { world.pestTimer = 16 + world.rng() * 8; spawnPest(world); }

  // Cosmetics.
  if (world.messageTime > 0) world.messageTime -= dt;
  for (const f of world.floaters) { f.y -= 26 * dt; f.life -= dt; }
  world.floaters = world.floaters.filter((f) => f.life > 0);
  for (const d of world.drops) { d.y += d.vy * dt; d.life -= dt; }
  world.drops = world.drops.filter((d) => d.life > 0);
  for (const s of world.sparkles) s.life -= dt;
  world.sparkles = world.sparkles.filter((s) => s.life > 0);

  return event;
}

/** Score: coins earned over the whole year plus a bonus per harvest. */
export function scoreOf(world) {
  return world.totalEarned + world.harvests * 10;
}

/** Grade shown on the end screen. */
export function gradeOf(world) {
  const s = scoreOf(world);
  if (s >= 2000) return 'S';
  if (s >= 1500) return 'A';
  if (s >= 1000) return 'B';
  if (s >= 600) return 'C';
  return 'D';
}

export { CROP_ORDER, CROPS, SEASONS };
