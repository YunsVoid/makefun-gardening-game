// Verdant Vale — world simulation: growth, moisture, weather and the day cycle.
// Called once per animation frame with the elapsed seconds; pure state changes.

import { CROPS, DAILY_GOAL_BONUS, DAILY_GOAL_HARVESTS, SEASONS, WEATHER } from './config.js';
import { cropOf, dayInSeason, isMature, seasonOf } from './state.js';

const MOISTURE_DRAIN_PER_SECOND = 5;
const THIRSTY_AFTER_SECONDS = 20;

export function pickWeather(random) {
  const roll = random();
  if (roll < WEATHER.sunny.weight) return 'sunny';
  if (roll < WEATHER.sunny.weight + WEATHER.cloudy.weight) return 'cloudy';
  return 'rainy';
}

export function weatherIconFor(weather) {
  return WEATHER[weather].icon;
}

// One simulation step: advance the clock, grow watered crops, dry the soil,
// drift particles, and roll the day over when its time is up.
export function tickWorld(state, dt) {
  state.time += dt;
  if (!state.started || state.paused || state.daySummary) return;
  state.dayTime += dt;
  const season = seasonOf(state);
  const growthRate = season.growthBonus;

  for (const plot of state.plots) {
    const crop = cropOf(plot);
    if (!crop) continue;
    if (state.weather === 'rainy') plot.moisture = 100;
    if (plot.moisture > 0) {
      plot.moisture = Math.max(0, plot.moisture - MOISTURE_DRAIN_PER_SECOND * dt);
      plot.thirstySeconds = 0;
      if (!isMature(plot)) {
        plot.growth += dt * growthRate;
        const stageSeconds = crop.stageSeconds[plot.stage];
        if (plot.growth >= stageSeconds) {
          plot.growth = 0;
          plot.stage += 1;
          if (isMature(plot)) plot.sparkle = 1.5;
        }
      }
    } else {
      plot.thirstySeconds += dt;
    }
    if (plot.sparkle > 0) plot.sparkle = Math.max(0, plot.sparkle - dt);
  }

  for (const particle of state.particles) particle.age += dt;
  state.particles = state.particles.filter((particle) => particle.age < particle.life);
  for (const text of state.floatingTexts) text.age += dt;
  state.floatingTexts = state.floatingTexts.filter((text) => text.age < text.life);

  if (state.dayTime >= state.dayLength) endDay(state);
}

// Finish the day: pay the daily-goal bonus, roll weather, and open the summary.
export function endDay(state) {
  state.dayTime = 0;
  const goalMet = state.harvestsToday >= DAILY_GOAL_HARVESTS;
  const bonus = goalMet ? DAILY_GOAL_BONUS : 0;
  if (bonus > 0) {
    state.coins += bonus;
    state.coinsEarnedTotal += bonus;
  }
  state.daySummary = {
    day: state.day,
    season: seasonOf(state).name,
    dayInSeason: dayInSeason(state),
    harvests: state.harvestsToday,
    coinsEarned: state.coinsEarnedToday + bonus,
    goalMet,
    bonus,
  };
  state.day += 1;
  state.harvestsToday = 0;
  state.coinsEarnedToday = 0;
  state.weather = pickWeather(state.random);
  state.weatherIcon = weatherIconFor(state.weather);
  if (state.weather === 'rainy') {
    for (const plot of state.plots) if (plot.cropId) plot.moisture = 100;
  }
}

export function closeDaySummary(state) {
  state.daySummary = null;
  state.message = `Day ${state.day} — ${seasonOf(state).name}, day ${dayInSeason(state)}. Keep growing!`;
}

export function thirstyPlot(plot) {
  return plot.cropId !== null && plot.moisture <= 0 && plot.thirstySeconds > THIRSTY_AFTER_SECONDS;
}

export function plotStageLabel(plot) {
  const crop = cropOf(plot);
  if (!crop) return 'Empty bed';
  if (isMature(plot)) return `${crop.name} — ripe!`;
  return `${crop.name} — stage ${plot.stage + 1} of ${crop.stageSeconds.length}`;
}
