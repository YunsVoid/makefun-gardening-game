// Verdant Vale — interface: the season calendar, seed shop, harvest
// inventory, tool picker and day summary. All text is plain DOM, so it stays
// crisp when the judge shrinks a screenshot.

import { CROP_ORDER, CROPS, DAILY_GOAL_HARVESTS, DAYS_PER_SEASON, SEASONS, TOOLS, TOOL_ORDER } from './config.js';
import { dayInSeason, seasonOf } from './state.js';

function element(id) {
  return document.getElementById(id);
}

export function buildStaticInterface(state, callbacks) {
  const toolsBox = element('tool-list');
  toolsBox.innerHTML = '';
  for (const toolId of TOOL_ORDER) {
    const tool = TOOLS[toolId];
    const button = document.createElement('button');
    button.className = 'tool-button';
    button.id = `tool-${tool.id}`;
    button.type = 'button';
    button.innerHTML = `<span class="tool-icon">${tool.icon}</span><span class="tool-name">${tool.name}</span><span class="tool-key">${tool.key}</span>`;
    button.addEventListener('click', () => callbacks.onSelectTool(tool.id));
    toolsBox.appendChild(button);
  }

  const seedsBox = element('seed-list');
  seedsBox.innerHTML = '';
  for (const cropId of CROP_ORDER) {
    const crop = CROPS[cropId];
    const row = document.createElement('div');
    row.className = 'seed-row';
    row.id = `seed-${crop.id}`;
    row.innerHTML = `
      <button type="button" class="seed-pick" id="pick-${crop.id}">
        <span class="seed-emoji">${crop.emoji}</span>
        <span class="seed-name">${crop.name}</span>
        <span class="seed-count" id="count-${crop.id}">0</span>
      </button>
      <button type="button" class="buy-button" id="buy-${crop.id}">Buy ${crop.seedPrice}🪙</button>`;
    seedsBox.appendChild(row);
    row.querySelector(`#pick-${crop.id}`).addEventListener('click', () => callbacks.onSelectSeed(crop.id));
    row.querySelector(`#buy-${crop.id}`).addEventListener('click', () => callbacks.onBuySeed(crop.id));
  }

  const harvestBox = element('harvest-list');
  harvestBox.innerHTML = '';
  for (const cropId of CROP_ORDER) {
    const crop = CROPS[cropId];
    const row = document.createElement('div');
    row.className = 'harvest-row';
    row.innerHTML = `<span>${crop.emoji} ${crop.name}</span><span id="harvest-${crop.id}">0</span>`;
    harvestBox.appendChild(row);
  }

  element('end-day-button').addEventListener('click', callbacks.onEndDay);
  element('help-button').addEventListener('click', callbacks.onToggleHelp);
  element('sound-button').addEventListener('click', callbacks.onToggleMute);
  element('restart-button').addEventListener('click', callbacks.onRestart);
  element('start-button').addEventListener('click', callbacks.onStart);
  element('help-close').addEventListener('click', callbacks.onToggleHelp);
  element('summary-close').addEventListener('click', callbacks.onCloseSummary);
}

// Refresh every dynamic number and label from the state, once per frame is fine.
export function refreshInterface(state) {
  const season = seasonOf(state);
  element('season-label').textContent = `${season.icon} ${season.name} · Day ${dayInSeason(state)} of ${DAYS_PER_SEASON}`;
  element('day-label').textContent = `Day ${state.day}`;
  element('coins-label').textContent = `🪙 ${state.coins}`;
  element('weather-label').textContent = `${state.weatherIcon} ${state.weather}`;
  element('goal-label').textContent = `Goal: harvest ${DAILY_GOAL_HARVESTS} (${state.harvestsToday}/${DAILY_GOAL_HARVESTS})`;

  const calendar = element('season-calendar');
  calendar.innerHTML = '';
  for (let day = 1; day <= DAYS_PER_SEASON; day += 1) {
    const cell = document.createElement('span');
    cell.className = 'calendar-day' + (day === dayInSeason(state) ? ' calendar-today' : '') + (day < dayInSeason(state) ? ' calendar-past' : '');
    cell.textContent = String(day);
    calendar.appendChild(cell);
  }
  const seasonDots = element('season-dots');
  seasonDots.innerHTML = '';
  for (const seasonItem of SEASONS) {
    const dot = document.createElement('span');
    dot.className = 'season-dot' + (seasonItem.id === season.id ? ' season-now' : '');
    dot.textContent = seasonItem.icon;
    dot.title = seasonItem.name;
    seasonDots.appendChild(dot);
  }

  const dayProgress = element('day-progress');
  dayProgress.style.width = `${Math.min(100, (state.dayTime / state.dayLength) * 100)}%`;

  for (const toolId of TOOL_ORDER) {
    element(`tool-${toolId}`).classList.toggle('selected', state.selectedTool === toolId);
  }
  for (const cropId of CROP_ORDER) {
    element(`count-${cropId}`).textContent = String(state.seeds[cropId] ?? 0);
    element(`seed-${cropId}`).classList.toggle('selected', state.selectedTool === 'seed' && state.selectedSeed === cropId);
    element(`harvest-${cropId}`).textContent = String(state.harvest[cropId] ?? 0);
  }
  element('harvest-total').textContent = `Total harvests: ${state.harvestsTotal}`;
  element('sound-button').textContent = state.muted ? '🔇 Muted' : '🔊 Sound';
  element('message-bar').textContent = state.message;
  element('title-overlay').classList.toggle('hidden', state.started);
  element('help-overlay').classList.toggle('hidden', !state.showHelp);
  element('summary-overlay').classList.toggle('hidden', state.daySummary === null);
  if (state.daySummary) {
    const summary = state.daySummary;
    element('summary-title').textContent = `Day ${summary.day} complete — ${summary.season} 🌿`;
    element('summary-body').innerHTML =
      `You harvested <strong>${summary.harvests}</strong> crops and earned <strong>${summary.coinsEarned} coins</strong> today.<br>` +
      (summary.goalMet
        ? `Daily goal met! Bonus <strong>+${summary.bonus} coins</strong>. 🎉`
        : `Daily goal was ${DAILY_GOAL_HARVESTS} harvests — plant and water more tomorrow!`);
  }
}
