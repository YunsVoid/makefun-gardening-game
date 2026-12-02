// Verdant Vale — configuration: crops, seasons, tools and tuning.
// Every number here is a design decision of this game, not a copy of another game.

export const CANVAS_WIDTH = 860;
export const CANVAS_HEIGHT = 600;
export const PLOT_COLS = 6;
export const PLOT_ROWS = 4;
export const DAY_LENGTH_SECONDS = 120;
export const DAYS_PER_SEASON = 7;

// A crop: name, growth stages, seconds of watered growth per stage,
// water the plot drinks per watering, sell price, seed price, colour identity.
export const CROPS = {
  carrot: {
    id: 'carrot',
    name: 'Carrot',
    emoji: '🥕',
    seedPrice: 5,
    sellPrice: 12,
    stageSeconds: [4, 5, 6],
    waterPerStage: 34,
    leafColor: '#3f9e4d',
    bodyColor: '#e8722a',
  },
  tomato: {
    id: 'tomato',
    name: 'Tomato',
    emoji: '🍅',
    seedPrice: 8,
    sellPrice: 20,
    stageSeconds: [4, 5, 5, 6],
    waterPerStage: 30,
    leafColor: '#2f8f3a',
    bodyColor: '#e23b2e',
  },
  pumpkin: {
    id: 'pumpkin',
    name: 'Pumpkin',
    emoji: '🎃',
    seedPrice: 12,
    sellPrice: 32,
    stageSeconds: [5, 6, 6, 7, 7],
    waterPerStage: 28,
    leafColor: '#4c9a3f',
    bodyColor: '#f08c1a',
  },
  sunflower: {
    id: 'sunflower',
    name: 'Sunflower',
    emoji: '🌻',
    seedPrice: 6,
    sellPrice: 16,
    stageSeconds: [4, 5, 6],
    waterPerStage: 32,
    leafColor: '#3d8b40',
    bodyColor: '#f7c948',
  },
  strawberry: {
    id: 'strawberry',
    name: 'Strawberry',
    emoji: '🍓',
    seedPrice: 10,
    sellPrice: 26,
    stageSeconds: [4, 5, 5, 6],
    waterPerStage: 30,
    leafColor: '#2e7d32',
    bodyColor: '#e63956',
  },
};

export const CROP_ORDER = ['carrot', 'tomato', 'pumpkin', 'sunflower', 'strawberry'];

export const SEASONS = [
  { id: 'spring', name: 'Spring', icon: '🌸', skyTop: '#aee3ff', skyBottom: '#e8f7d9', tint: '#7ec850', growthBonus: 1.15 },
  { id: 'summer', name: 'Summer', icon: '☀️', skyTop: '#8fd4ff', skyBottom: '#fdf3c0', tint: '#58b368', growthBonus: 1.25 },
  { id: 'autumn', name: 'Autumn', icon: '🍂', skyTop: '#ffd9a0', skyBottom: '#ffeecf', tint: '#d98e32', growthBonus: 1.0 },
  { id: 'winter', name: 'Winter', icon: '❄️', skyTop: '#cfe4f7', skyBottom: '#f2f7ff', tint: '#7fa8c9', growthBonus: 0.8 },
];

export const TOOLS = {
  seed: { id: 'seed', name: 'Seeds', icon: '🌱', key: '1' },
  water: { id: 'water', name: 'Watering Can', icon: '💧', key: '2' },
  harvest: { id: 'harvest', name: 'Harvest Hand', icon: '✋', key: '3' },
  shovel: { id: 'shovel', name: 'Shovel', icon: '🪏', key: '4' },
};

export const TOOL_ORDER = ['seed', 'water', 'harvest', 'shovel'];

// Weather: sunny days are the norm; rain waters every plot for free.
export const WEATHER = {
  sunny: { id: 'sunny', name: 'Sunny', icon: '☀️', weight: 0.62 },
  cloudy: { id: 'cloudy', name: 'Cloudy', icon: '⛅', weight: 0.23 },
  rainy: { id: 'rainy', name: 'Rain', icon: '🌧️', weight: 0.15 },
};

export const STARTING_COINS = 40;
export const STARTING_SEEDS = { carrot: 5, tomato: 3, pumpkin: 0, sunflower: 2, strawberry: 1 };
export const DAILY_GOAL_HARVESTS = 6;
export const DAILY_GOAL_BONUS = 25;
