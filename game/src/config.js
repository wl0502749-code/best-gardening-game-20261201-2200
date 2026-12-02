// Every tuning number, crop and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below
// depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** One in-game day lasts this many real seconds; a season is DAYS_PER_SEASON days. */
export const DAY_SECONDS = 2.5;
export const DAYS_PER_SEASON = 20;

export const SEASONS = [
  { name: 'Spring', short: 'SPR', sky: '#aee3c0', leaf: '#5da85f', soil: '#7a5230' },
  { name: 'Summer', short: 'SUM', sky: '#ffe9a8', leaf: '#3f9e4d', soil: '#6b4423' },
  { name: 'Autumn', short: 'AUT', sky: '#f7c98b', leaf: '#c97b2d', soil: '#5f3d22' },
  { name: 'Winter', short: 'WIN', sky: '#dfe9f5', leaf: '#7fa3c7', soil: '#4e3a2c' },
];

/** Crops. growSeconds is the time from seed to mature while the soil stays wet.
 *  seasonMult multiplies growth speed in each season (index 0..3). */
export const CROPS = {
  sunberry: {
    name: 'Sunberry', cost: 6, sell: 14, growSeconds: 25,
    seasonMult: [1.0, 1.5, 0.7, 0.3],
    seedColor: '#e2574c', sprout: '#7bc96f', fruit: '#e23b2e', leaf: '#3f9e4d',
    blurb: 'Sweet berries. Loves summer.',
  },
  carrot: {
    name: 'Carrot', cost: 4, sell: 10, growSeconds: 20,
    seasonMult: [1.5, 1.0, 0.8, 0.4],
    seedColor: '#f08c2e', sprout: '#6fbf5a', fruit: '#f08c2e', leaf: '#4c9a3f',
    blurb: 'Quick and crunchy. Spring best.',
  },
  pumpkin: {
    name: 'Pumpkin', cost: 8, sell: 20, growSeconds: 34,
    seasonMult: [0.8, 1.0, 1.5, 0.3],
    seedColor: '#e8873a', sprout: '#6fbf5a', fruit: '#e8873a', leaf: '#3f7d33',
    blurb: 'Big and slow. Autumn star.',
  },
  moonflower: {
    name: 'Moonflower', cost: 5, sell: 12, growSeconds: 22,
    seasonMult: [1.0, 1.5, 0.8, 0.5],
    seedColor: '#b388eb', sprout: '#8fd07a', fruit: '#c9a7f5', leaf: '#5da85f',
    blurb: 'Glows at dusk. Summer best.',
  },
};
export const CROP_ORDER = ['sunberry', 'carrot', 'pumpkin', 'moonflower'];

/** Growth stages: thresholds on growth progress 0..1. */
export const STAGES = [
  { name: 'Seed', until: 0.02 },
  { name: 'Sprout', until: 0.3 },
  { name: 'Growing', until: 0.62 },
  { name: 'Budding', until: 0.9 },
  { name: 'Mature', until: 1.01 },
];
export const STAGE_WILTED = 5;

/** Seconds a mature crop waits before it wilts (worth half when harvested wilted). */
export const MATURE_GRACE_SECONDS = 14;
/** Moisture drains from 1 to 0 in this many seconds; growth stalls on dry soil. */
export const DRY_SECONDS = 9;
/** Watering can capacity and cost of one watering. */
export const CAN_CAPACITY = 100;
export const WATER_PER_PLOT = 20;

export const GRID = {
  cols: 4, rows: 3,
  x: 268, y: 108, plotW: 172, plotH: 128, gapX: 16, gapY: 14,
};

/** Coins the player starts with, and the earn-goal for each season. */
export const START_COINS = 40;
export const START_SEEDS = { sunberry: 3, carrot: 2, pumpkin: 1, moonflower: 1 };
export const SEASON_GOALS = [80, 120, 160, 200];
export const START_HEARTS = 3;

export const GARDENER = { radius: 20, speed: 330 };

export const PALETTE = {
  panel: '#fff8e7',
  panelEdge: '#d9c49a',
  ink: '#3b2f23',
  muted: '#8a7a63',
  topbar: '#4a7c59',
  topbarInk: '#f4ffe9',
  grass: '#8fce6e',
  path: '#e8d5a8',
  coin: '#f2c94c',
  heart: '#e2574c',
  button: '#5da85f',
  buttonInk: '#ffffff',
  danger: '#c0392b',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'sunpatch-garden.best';
