// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh world for a fixed amount of game time, steered by
// a simple autopilot (harvest what's ripe, water what's dry, plant what's
// affordable in-season, pull weeds, shoo pests), so the frame is what a real
// game really looks like and the same seed always gives the same frame.

import { CROPS, CROP_ORDER, STEP } from './config.js';
import { harvestAt, isMature, plantAt, pullWeedAt, refillCan, seasonMult, shooPestAt, stepWorld, waterAt } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 55;
const END_LIMIT_SECONDS = 600;
const SAMPLE = STEP;

/** One autopilot decision: the most urgent useful action, or null. */
function pilotAction(world) {
  // 1. Harvest anything ripe (or wilted, for half price).
  for (let i = 0; i < world.plots.length; i += 1) {
    const p = world.plots[i];
    if (p.crop && (isMature(p) || p.wilted)) return () => harvestAt(world, i);
  }
  // 2. Weeds and pests.
  for (let i = 0; i < world.plots.length; i += 1) {
    if (world.plots[i].weed) return () => pullWeedAt(world, i);
  }
  for (let i = 0; i < world.plots.length; i += 1) {
    if (world.plots[i].pest) return () => shooPestAt(world, i);
  }
  // 3. Water the driest planted bed.
  let driest = -1, driestMoisture = 0.6;
  for (let i = 0; i < world.plots.length; i += 1) {
    const p = world.plots[i];
    if (p.crop && !p.wilted && p.moisture < driestMoisture) { driestMoisture = p.moisture; driest = i; }
  }
  if (driest >= 0) {
    if (world.canWater < 20) refillCan(world);
    return () => waterAt(world, driest);
  }
  // 4. Plant the best in-season seed the player can afford in an empty bed.
  for (let i = 0; i < world.plots.length; i += 1) {
    if (world.plots[i].crop) continue;
    const ranked = [...CROP_ORDER].sort((a, b) => seasonMult(world, b) - seasonMult(world, a));
    for (const key of ranked) {
      if ((world.seeds[key] ?? 0) > 0) return () => plantAt(world, i, key);
    }
    // Nothing in the seed bag: buy the cheapest in-season seed if affordable.
    for (const key of ranked) {
      if (world.coins >= CROPS[key].cost) {
        world.coins -= CROPS[key].cost;
        world.seeds[key] = (world.seeds[key] ?? 0) + 1;
        return () => plantAt(world, i, key);
      }
    }
    return null;
  }
  return null;
}

/** Run the world forward `seconds` of game time with the autopilot steering. */
function runFor(world, seconds) {
  const steps = Math.round(seconds / SAMPLE);
  for (let i = 0; i < steps; i += 1) {
    if (world.over) break;
    const act = pilotAction(world);
    if (act) act();
    stepWorld(world, SAMPLE, { x: 0, y: 0 });
  }
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
/** Set plots from a [crop, growth, moisture] list; '' means an empty bed. */
function layOutGarden(world, demo) {
  demo.forEach(([crop, growth, moisture], i) => {
    if (!crop) return;
    world.plots[i].crop = crop;
    world.plots[i].growth = growth;
    world.plots[i].moisture = moisture;
    world.plots[i].matureTime = growth >= 1 ? 2 : 0;
  });
}

export function stageShot(name, world) {
  // The caller hands in a fresh world (createWorld with the shot's seed).
  if (name !== 'play' && name !== 'end') {
    // Title scene: a half-grown demo garden, beds at every growth stage,
    // one ripe bed ready to pick and one weed to pull.
    layOutGarden(world, [
      ['sunberry', 0.05, 0.8], ['carrot', 0.25, 0.6], ['pumpkin', 0.5, 0.9], ['moonflower', 1, 0.7],
      ['carrot', 0.75, 0.4], ['sunberry', 1, 0.8], ['moonflower', 0.4, 0.5], ['pumpkin', 0.15, 0.9],
      ['sunberry', 0.9, 0.6], ['carrot', 1, 0.3], ['pumpkin', 0.6, 0.8], ['', 0, 0.4],
    ]);
    world.plots[4].weed = true;
    world.coins = 86;
    world.earnedThisSeason = 24;
    world.harvests = 3;
    world.harvested = { sunberry: 1, carrot: 1, pumpkin: 0, moonflower: 1 };
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    // Mid-game scene: Summer, day 8, beds at every stage at once — seeds,
    // sprouts, growing plants, buds, ripe crops and one wilted bed — with a
    // weed, aphids, and the watering can half empty, mid-session.
    world.season = 1;
    world.day = 8;
    world.dayTime = 1.2;
    layOutGarden(world, [
      ['sunberry', 0.02, 0.9], ['carrot', 0.22, 0.5], ['pumpkin', 0.45, 0.85], ['moonflower', 0.68, 0.6],
      ['carrot', 0.88, 0.4], ['sunberry', 1, 0.75], ['moonflower', 1, 0.55], ['pumpkin', 0.3, 0.9],
      ['sunberry', 0.55, 0.7], ['carrot', 1, 0.35], ['pumpkin', 0.95, 0.6], ['moonflower', 0.12, 0.8],
    ]);
    world.plots[10].wilted = true;
    world.plots[10].growth = 1;
    world.plots[1].weed = true;
    world.plots[6].pest = true;
    world.coins = 240;
    world.earnedThisSeason = 96;
    world.totalEarned = 210;
    world.harvests = 18;
    world.harvested = { sunberry: 6, carrot: 7, pumpkin: 2, moonflower: 3 };
    world.canWater = 40;
    world.selectedSeed = 'carrot';
    world.gardener.x = 560;
    world.gardener.y = 590;
    return { screen: SCREEN_PLAY, best: 0 };
  }
  // End scene: play the whole year out; if the garden somehow survives, it is
  // still the end screen (year done).
  runFor(world, END_LIMIT_SECONDS);
  return { screen: SCREEN_OVER, best: 0 };
}
