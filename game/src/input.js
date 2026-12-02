// Verdant Vale — mouse and keyboard input: tools, seeds, and bed clicks.
// Coordinates are translated from the page into the canvas's own space.

import { plotAtPoint } from './render.js';
import { TOOLS } from './config.js';

export function createMouseTracker(canvas) {
  const mouse = { x: 0, y: 0, inside: false };
  const updateMouse = (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    mouse.inside = true;
  };
  canvas.addEventListener('mousemove', updateMouse);
  canvas.addEventListener('mouseleave', () => {
    mouse.inside = false;
  });
  return mouse;
}

export function bindKeyboard(state, callbacks) {
  window.addEventListener('keydown', (event) => {
    if (event.key === ' ') {
      event.preventDefault();
      callbacks.onEndDay();
      return;
    }
    if (event.key === 'Escape') {
      callbacks.onToggleHelp();
      return;
    }
    if (event.key === 'p' || event.key === 'P') {
      callbacks.onTogglePause();
      return;
    }
    if (event.key === 'm' || event.key === 'M') {
      callbacks.onToggleMute();
      return;
    }
    for (const tool of Object.values(TOOLS)) {
      if (event.key === tool.key) {
        state.selectedTool = tool.id;
        callbacks.onToolChanged(tool.id);
      }
    }
  });
}

// Translate a canvas click into a game action for the selected tool.
export function handleBedClick(state, plotIndex, actions) {
  if (plotIndex < 0) return;
  if (state.selectedTool === 'seed') actions.plant(plotIndex);
  else if (state.selectedTool === 'water') actions.water(plotIndex);
  else if (state.selectedTool === 'harvest') actions.harvest(plotIndex);
  else if (state.selectedTool === 'shovel') actions.clear(plotIndex);
}

export function canvasClickToPlot(state, canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
  const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  return plotAtPoint(state, x, y);
}
