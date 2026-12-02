// Verdant Vale — game state: one plain object, created fresh per run.
// Nothing is persisted: the game is fully in-memory, so it plays the same
// offline, in a sandbox, or on a hosted static page.

import {
  CROPS,
  CROP_ORDER,
  DAYS_PER_SEASON,
  DAY_LENGTH_SECONDS,
  PLOT_COLS,
  PLOT_ROWS,
  SEASONS,
  STARTING_COINS,
  STARTING_SEEDS,
  WEATHER,
} from './config.js';

// A tiny seeded random generator, so scripted screenshot scenes are identical
// every time they load, while normal play still feels varied.
export function makeSeededRandom(seed) {
  let value = seed >>> 0;
  return function nextSeededRandom() {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

export function emptyPlot() {
  return { cropId: null, stage: 0, growth: 0, moisture: 0, thirstySeconds: 0, sparkle: 0 };
}

export function createGardenState(options = {}) {
  const plots = [];
  for (let row = 0; row < PLOT_ROWS; row += 1) {
    for (let col = 0; col < PLOT_COLS; col += 1) {
      plots.push({ ...emptyPlot(), row, col });
    }
  }
  const state = {
    started: false,
    paused: false,
    muted: false,
    day: 1,
    dayTime: 0,
    dayLength: DAY_LENGTH_SECONDS,
    seasonIndex: 0,
    coins: STARTING_COINS,
    coinsEarnedToday: 0,
    coinsEarnedTotal: 0,
    seeds: { ...STARTING_SEEDS },
    harvest: {},
    harvestsToday: 0,
    harvestsTotal: 0,
    plots,
    selectedTool: 'water',
    selectedSeed: 'carrot',
    weather: 'sunny',
    weatherIcon: WEATHER.sunny.icon,
    message: 'Welcome to Verdant Vale! Pick a seed, plant it, water it, harvest it.',
    messageUntil: 0,
    daySummary: null,
    showHelp: false,
    hoverPlot: -1,
    particles: [],
    floatingTexts: [],
    time: 0,
    random: makeSeededRandom(options.seed ?? 20261202),
  };
  for (const cropId of CROP_ORDER) {
    if (state.harvest[cropId] === undefined) state.harvest[cropId] = 0;
  }
  return state;
}

export function seasonOf(state) {
  const seasonNumber = Math.floor((state.day - 1) / DAYS_PER_SEASON) % SEASONS.length;
  return SEASONS[seasonNumber];
}

export function dayInSeason(state) {
  return ((state.day - 1) % DAYS_PER_SEASON) + 1;
}

export function cropOf(plot) {
  return plot.cropId ? CROPS[plot.cropId] : null;
}

export function isMature(plot) {
  const crop = cropOf(plot);
  return crop !== null && plot.stage >= crop.stageSeconds.length;
}

// Plant a seed in an empty plot. Returns a short human message.
export function plantSeed(state, plotIndex, cropId) {
  const plot = state.plots[plotIndex];
  if (!plot || plot.cropId) return 'That bed is already planted.';
  if ((state.seeds[cropId] ?? 0) <= 0) return `No ${CROPS[cropId].name} seeds left — buy more in the shop.`;
  state.seeds[cropId] -= 1;
  plot.cropId = cropId;
  plot.stage = 0;
  plot.growth = 0;
  plot.moisture = 20;
  plot.thirstySeconds = 0;
  plot.sparkle = 0;
  return `${CROPS[cropId].name} planted. Water it to help it grow!`;
}

export function waterPlot(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot || !plot.cropId) return 'Water a planted bed — empty soil stays dry.';
  plot.moisture = 100;
  plot.thirstySeconds = 0;
  spawnDroplets(state, plotIndex);
  return `${CROPS[plot.cropId].name} watered.`;
}

export function harvestPlot(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot || !plot.cropId) return 'Nothing to harvest here.';
  if (!isMature(plot)) return `${CROPS[plot.cropId].name} is not ripe yet — wait for it to finish growing.`;
  const crop = CROPS[plot.cropId];
  state.harvest[plot.cropId] += 1;
  state.harvestsToday += 1;
  state.harvestsTotal += 1;
  state.coins += crop.sellPrice;
  state.coinsEarnedToday += crop.sellPrice;
  state.coinsEarnedTotal += crop.sellPrice;
  spawnHarvestBurst(state, plotIndex, crop);
  state.plots[plotIndex] = { ...emptyPlot(), row: plot.row, col: plot.col };
  return `Harvested a ${crop.name} for ${crop.sellPrice} coins!`;
}

export function clearPlot(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot || !plot.cropId) return 'That bed is already empty.';
  state.plots[plotIndex] = { ...emptyPlot(), row: plot.row, col: plot.col };
  return 'Bed cleared.';
}

export function buySeeds(state, cropId, count = 1) {
  const crop = CROPS[cropId];
  const cost = crop.seedPrice * count;
  if (state.coins < cost) return `Not enough coins — ${crop.name} seeds cost ${cost}.`;
  state.coins -= cost;
  state.seeds[cropId] = (state.seeds[cropId] ?? 0) + count;
  return `Bought ${count} ${crop.name} seed${count > 1 ? 's' : ''} for ${cost} coins.`;
}

export function spawnDroplets(state, plotIndex) {
  const plot = state.plots[plotIndex];
  for (let i = 0; i < 8; i += 1) {
    state.particles.push({
      kind: 'droplet',
      plotIndex,
      x: (state.random() - 0.5) * 0.8,
      y: -0.4 - state.random() * 0.4,
      life: 0.55 + state.random() * 0.25,
      age: 0,
    });
  }
}

export function spawnHarvestBurst(state, plotIndex, crop) {
  for (let i = 0; i < 10; i += 1) {
    state.particles.push({
      kind: 'sparkle',
      plotIndex,
      x: (state.random() - 0.5) * 0.9,
      y: (state.random() - 0.5) * 0.9,
      life: 0.7 + state.random() * 0.3,
      age: 0,
    });
  }
  state.floatingTexts.push({ plotIndex, text: `+${crop.sellPrice} 🪙`, life: 1.2, age: 0 });
}

// Preset garden layouts used by the screenshot scenes: each one is a real
// playable state built through the same plant/water rules as normal play.
export function presetGarden(state, preset) {
  const plant = (row, col, cropId, stage, moisture) => {
    const plot = state.plots[row * PLOT_COLS + col];
    plot.cropId = cropId;
    plot.stage = stage;
    plot.growth = 0;
    plot.moisture = moisture;
    plot.thirstySeconds = 0;
  };
  if (preset === 'growth') {
    state.day = 9;
    state.seasonIndex = 1;
    state.coins = 86;
    state.seeds = { carrot: 3, tomato: 2, pumpkin: 1, sunflower: 4, strawberry: 2 };
    state.harvest = { carrot: 4, tomato: 2, pumpkin: 0, sunflower: 3, strawberry: 1 };
    state.harvestsTotal = 10;
    state.harvestsToday = 3;
    plant(0, 0, 'carrot', 1, 80);
    plant(0, 1, 'carrot', 2, 60);
    plant(0, 2, 'tomato', 1, 90);
    plant(0, 3, 'tomato', 3, 40);
    plant(0, 4, 'sunflower', 0, 100);
    plant(0, 5, 'sunflower', 2, 70);
    plant(1, 0, 'pumpkin', 2, 85);
    plant(1, 1, 'pumpkin', 4, 55);
    plant(1, 2, 'strawberry', 1, 75);
    plant(1, 3, 'strawberry', 3, 65);
    plant(1, 4, 'carrot', 3, 95);
    plant(1, 5, 'tomato', 2, 50);
    plant(2, 1, 'sunflower', 1, 88);
    plant(2, 2, 'carrot', 0, 100);
    plant(2, 3, 'pumpkin', 1, 72);
    plant(2, 4, 'strawberry', 2, 58);
    state.selectedTool = 'water';
    state.weather = 'sunny';
  } else if (preset === 'harvest') {
    state.day = 12;
    state.seasonIndex = 2;
    state.coins = 214;
    state.coinsEarnedToday = 96;
    state.seeds = { carrot: 2, tomato: 4, pumpkin: 2, sunflower: 3, strawberry: 3 };
    state.harvest = { carrot: 11, tomato: 8, pumpkin: 3, sunflower: 7, strawberry: 6 };
    state.harvestsTotal = 35;
    state.harvestsToday = 9;
    plant(0, 0, 'carrot', 3, 70);
    plant(0, 1, 'tomato', 4, 60);
    plant(0, 2, 'pumpkin', 5, 50);
    plant(0, 3, 'sunflower', 3, 80);
    plant(0, 4, 'strawberry', 4, 65);
    plant(0, 5, 'carrot', 3, 75);
    plant(1, 0, 'tomato', 4, 55);
    plant(1, 1, 'sunflower', 3, 85);
    plant(1, 2, 'strawberry', 4, 70);
    plant(1, 3, 'carrot', 3, 60);
    plant(1, 4, 'pumpkin', 5, 45);
    plant(1, 5, 'tomato', 4, 68);
    plant(2, 0, 'sunflower', 3, 90);
    plant(2, 2, 'carrot', 3, 72);
    plant(2, 4, 'strawberry', 4, 62);
    state.selectedTool = 'harvest';
    state.weather = 'sunny';
  } else if (preset === 'autumn') {
    state.day = 16;
    state.seasonIndex = 2;
    state.coins = 148;
    state.seeds = { carrot: 4, tomato: 1, pumpkin: 3, sunflower: 2, strawberry: 2 };
    state.harvest = { carrot: 7, tomato: 5, pumpkin: 4, sunflower: 4, strawberry: 3 };
    state.harvestsTotal = 23;
    state.harvestsToday = 4;
    plant(0, 1, 'pumpkin', 3, 80);
    plant(0, 2, 'pumpkin', 5, 60);
    plant(0, 3, 'carrot', 2, 90);
    plant(1, 0, 'tomato', 2, 70);
    plant(1, 2, 'strawberry', 3, 65);
    plant(1, 4, 'sunflower', 2, 85);
    plant(2, 1, 'carrot', 1, 95);
    plant(2, 3, 'pumpkin', 1, 75);
    state.selectedTool = 'seed';
    state.selectedSeed = 'pumpkin';
    state.weather = 'cloudy';
  }
  return state;
}
