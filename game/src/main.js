// Verdant Vale — entry point: boot, animation loop, scene presets for
// screenshots, and a built-in self-test that plays the game by itself.

import { CANVAS_HEIGHT, CANVAS_WIDTH } from './config.js';
import { playCoinSound, playDayEndSound, playErrorSound, playHarvestSound, playPlantSound, playWaterSound } from './audio.js';
import { bindKeyboard, canvasClickToPlot, createMouseTracker, handleBedClick } from './input.js';
import { renderGame } from './render.js';
import { buySeeds, clearPlot, createGardenState, harvestPlot, plantSeed, presetGarden, waterPlot } from './state.js';
import { closeDaySummary, endDay, tickWorld } from './world.js';
import { buildStaticInterface, refreshInterface } from './ui.js';

const canvas = document.getElementById('garden-canvas');
canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;
const ctx = canvas.getContext('2d');
const mouse = createMouseTracker(canvas);
const params = new URLSearchParams(window.location.search);
const scene = params.get('scene');
const state = createGardenState({ seed: 20261202 });

let lastFrame = performance.now();

function showMessage(text) {
  state.message = text;
}

function doPlant(plotIndex) {
  const message = plantSeed(state, plotIndex, state.selectedSeed);
  showMessage(message);
  if (message.includes('planted')) playPlantSound(state.muted);
  else playErrorSound(state.muted);
}

function doWater(plotIndex) {
  const message = waterPlot(state, plotIndex);
  showMessage(message);
  if (message.includes('watered')) playWaterSound(state.muted);
  else playErrorSound(state.muted);
}

function doHarvest(plotIndex) {
  const before = state.coins;
  const message = harvestPlot(state, plotIndex);
  showMessage(message);
  if (state.coins > before) {
    playHarvestSound(state.muted);
    playCoinSound(state.muted);
  } else playErrorSound(state.muted);
}

function doClear(plotIndex) {
  showMessage(clearPlot(state, plotIndex));
}

function doEndDay() {
  if (!state.started || state.daySummary) return;
  endDay(state);
  playDayEndSound(state.muted);
  showMessage(`Day ${state.daySummary.day} ended — see how you did!`);
}

function applyScene() {
  if (!scene) return;
  state.started = true;
  if (scene === 'growth') {
    presetGarden(state, 'growth');
    mouse.x = 470;
    mouse.y = 250;
    mouse.inside = true;
    showMessage('Summer beds are thirsty — water them to keep them growing!');
  } else if (scene === 'harvest') {
    presetGarden(state, 'harvest');
    mouse.x = 600;
    mouse.y = 300;
    mouse.inside = false;
    showMessage('So many ripe crops! Harvest them before the day ends.');
  } else if (scene === 'autumn') {
    presetGarden(state, 'autumn');
    mouse.x = 340;
    mouse.y = 250;
    mouse.inside = true;
    showMessage('Autumn in Verdant Vale — pumpkins love this season.');
  } else if (scene === 'summary') {
    presetGarden(state, 'harvest');
    state.dayTime = state.dayLength;
    endDay(state);
    showMessage('Day complete!');
  } else if (scene === 'fresh') {
    state.selectedTool = 'water';
    mouse.x = 300;
    mouse.y = 220;
    mouse.inside = true;
    showMessage('Fresh beds, ready to plant. Pick a seed and click a bed!');
  }
}

buildStaticInterface(state, {
  onSelectTool: (toolId) => {
    state.selectedTool = toolId;
    showMessage(`Tool: ${toolId}. Click a bed to use it.`);
  },
  onSelectSeed: (cropId) => {
    state.selectedSeed = cropId;
    state.selectedTool = 'seed';
    showMessage(`Planting ${cropId} seeds — click an empty bed.`);
  },
  onBuySeed: (cropId) => showMessage(buySeeds(state, cropId, 1)),
  onEndDay: doEndDay,
  onToggleHelp: () => {
    state.showHelp = !state.showHelp;
  },
  onToggleMute: () => {
    state.muted = !state.muted;
  },
  onRestart: () => window.location.reload(),
  onStart: () => {
    state.started = true;
    showMessage('Pick a seed, plant it, water it, harvest it. Have fun!');
  },
  onCloseSummary: () => closeDaySummary(state),
  onTogglePause: () => {
    state.paused = !state.paused;
    showMessage(state.paused ? 'Paused. Press P to keep playing.' : 'Back to the garden!');
  },
});

bindKeyboard(state, {
  onEndDay: doEndDay,
  onToggleHelp: () => {
    state.showHelp = !state.showHelp;
  },
  onTogglePause: () => {
    state.paused = !state.paused;
  },
  onToggleMute: () => {
    state.muted = !state.muted;
  },
  onToolChanged: () => {},
});

canvas.addEventListener('click', (event) => {
  if (!state.started || state.daySummary) return;
  const plotIndex = canvasClickToPlot(state, canvas, event);
  state.hoverPlot = plotIndex;
  handleBedClick(state, plotIndex, { plant: doPlant, water: doWater, harvest: doHarvest, clear: doClear });
});

canvas.addEventListener('mousemove', (event) => {
  const plotIndex = canvasClickToPlot(state, canvas, event);
  state.hoverPlot = plotIndex;
});

applyScene();

function frame(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  tickWorld(state, dt);
  renderGame(ctx, state, mouse);
  refreshInterface(state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Self-test (?selftest=1): play the whole loop by calling the same functions
// the clicks call, then report PASS/FAIL in the document for the harness.
export function runSelfTest() {
  const results = [];
  const check = (name, ok) => results.push(`${ok ? 'PASS' : 'FAIL'} ${name}`);
  state.started = true;
  const coinsBefore = state.coins;
  doPlant(0);
  check('plant carrot in empty bed', state.plots[0].cropId === 'carrot');
  check('seed count decreased', state.seeds.carrot === 4);
  doWater(0);
  check('watering fills moisture', state.plots[0].moisture === 100);
  tickWorld(state, 30);
  check('watered crop grows a stage', state.plots[0].stage >= 1);
  state.plots[0].stage = 3;
  doHarvest(0);
  check('harvest pays coins', state.coins === coinsBefore + 12);
  check('harvest counted', state.harvest.carrot === 1 && state.harvestsTotal === 1);
  check('bed empty after harvest', state.plots[0].cropId === null);
  const buyMessage = buySeeds(state, 'pumpkin', 1);
  check('buying seeds works', state.seeds.pumpkin === 1 && buyMessage.includes('Bought'));
  doEndDay();
  check('day summary opens', state.daySummary !== null);
  closeDaySummary(state);
  check('day advanced', state.day === 2);
  const passed = results.filter((line) => line.startsWith('PASS')).length;
  const report = `SELFTEST ${passed}/${results.length}\n${results.join('\n')}`;
  document.title = `SELFTEST ${passed}/${results.length}`;
  const box = document.getElementById('selftest');
  if (box) {
    box.textContent = report;
    box.style.display = 'block';
  }
  return report;
}

if (params.get('selftest') === '1') {
  window.addEventListener('load', () => setTimeout(runSelfTest, 300));
  window.__runSelfTest = runSelfTest;
}
window.__game = { state, runSelfTest };
