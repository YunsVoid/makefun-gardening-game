// Verdant Vale — canvas rendering: sky, beds, crops at every growth stage,
// the watering can in hand, particles and weather. All art is drawn in code;
// the game loads no image files at all.

import { CANVAS_HEIGHT, CANVAS_WIDTH, CROPS, PLOT_COLS, PLOT_ROWS } from './config.js';
import { cropOf, isMature, seasonOf } from './state.js';
import { thirstyPlot } from './world.js';

export const GARDEN = { x: 24, y: 92, plotWidth: 128, plotHeight: 104, gapX: 10, gapY: 12 };

export function plotRect(index) {
  const row = Math.floor(index / PLOT_COLS);
  const col = index % PLOT_COLS;
  return {
    x: GARDEN.x + col * (GARDEN.plotWidth + GARDEN.gapX),
    y: GARDEN.y + row * (GARDEN.plotHeight + GARDEN.gapY),
    width: GARDEN.plotWidth,
    height: GARDEN.plotHeight,
  };
}

export function plotAtPoint(state, x, y) {
  for (let i = 0; i < state.plots.length; i += 1) {
    const rect = plotRect(i);
    if (x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height) return i;
  }
  return -1;
}

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function drawLeaf(ctx, x, y, size, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -size / 2, size / 2.4, size / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// One crop plant, drawn for its current stage: sprout, growing leaves,
// then the mature plant with its fruit. Sway is a gentle idle animation.
export function drawCrop(ctx, plot, centerX, groundY, time) {
  const crop = cropOf(plot);
  if (!crop) return;
  const stageCount = crop.stageSeconds.length;
  const stage = Math.min(plot.stage, stageCount);
  const sway = Math.sin(time * 1.6 + plot.col * 0.9 + plot.row) * 0.05;
  const height = 14 + (stage / stageCount) * 52;

  ctx.save();
  ctx.translate(centerX, groundY);
  ctx.rotate(sway);

  if (stage === 0) {
    drawLeaf(ctx, -6, -6, 12, -0.5, crop.leafColor);
    drawLeaf(ctx, 6, -6, 12, 0.5, crop.leafColor);
    ctx.fillStyle = '#2f7d32';
    ctx.fillRect(-1, -12, 2, 12);
  } else {
    ctx.strokeStyle = '#2f7d32';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(4, -height * 0.6, 0, -height);
    ctx.stroke();
    const leafSize = 13 + stage * 4;
    drawLeaf(ctx, -10, -height * 0.45, leafSize, -0.7, crop.leafColor);
    drawLeaf(ctx, 10, -height * 0.65, leafSize, 0.7, crop.leafColor);
    drawLeaf(ctx, -7, -height * 0.8, leafSize * 0.85, -0.4, crop.leafColor);
    if (isMature(plot)) drawCropFruit(ctx, crop, height, stage);
    else if (stage >= 1) {
      ctx.fillStyle = crop.bodyColor;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.arc(0, -height * 0.75, 5 + stage * 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();

  if (isMature(plot) && plot.sparkle > 0) {
    const alpha = Math.min(1, plot.sparkle);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#fff7ae';
    for (let i = 0; i < 4; i += 1) {
      const angle = (i / 4) * Math.PI * 2 + time;
      const sx = centerX + Math.cos(angle) * 26;
      const sy = groundY - height - 8 + Math.sin(angle) * 12;
      drawStar(ctx, sx, sy, 5);
    }
    ctx.restore();
  }
}

function drawStar(ctx, x, y, radius) {
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2;
    const r = i % 2 === 0 ? radius : radius / 2.5;
    const px = x + Math.cos(angle) * r;
    const py = y + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function drawCropFruit(ctx, crop, height, stage) {
  ctx.fillStyle = crop.bodyColor;
  if (crop.id === 'carrot') {
    ctx.beginPath();
    ctx.moveTo(-8, -6);
    ctx.lineTo(8, -6);
    ctx.lineTo(0, 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c85a17';
    ctx.fillRect(-5, -2, 10, 2);
    ctx.fillRect(-3, 4, 6, 2);
  } else if (crop.id === 'pumpkin') {
    ctx.beginPath();
    ctx.ellipse(0, -8, 20, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d97a10';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -8, 11, 15, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#3f7d2c';
    ctx.fillRect(-2, -26, 4, 8);
  } else if (crop.id === 'sunflower') {
    ctx.fillStyle = '#f7c948';
    for (let i = 0; i < 10; i += 1) {
      const angle = (i / 10) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(Math.cos(angle) * 13, -height - 6 + Math.sin(angle) * 13, 7, 4, angle, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#6b4423';
    ctx.beginPath();
    ctx.arc(0, -height - 6, 10, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'tomato') {
    for (const [dx, dy] of [[-10, -height * 0.55], [9, -height * 0.7], [0, -height * 0.45]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff6b5e';
      ctx.beginPath();
      ctx.arc(dx - 2, dy - 2, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = crop.bodyColor;
    }
  } else if (crop.id === 'strawberry') {
    for (const [dx, dy] of [[-9, -height * 0.5], [8, -height * 0.62], [0, -height * 0.4]]) {
      ctx.beginPath();
      ctx.moveTo(dx, dy - 7);
      ctx.quadraticCurveTo(dx + 6, dy + 2, dx, dy + 8);
      ctx.quadraticCurveTo(dx - 6, dy + 2, dx, dy - 7);
      ctx.fill();
      ctx.fillStyle = '#ffd54f';
      ctx.fillRect(dx - 2, dy - 1, 1.5, 1.5);
      ctx.fillRect(dx + 2, dy + 3, 1.5, 1.5);
      ctx.fillStyle = crop.bodyColor;
    }
  }
}

// The watering can the player holds: drawn at the cursor while the water
// tool is selected, so screenshots show the can in hand over the beds.
export function drawWateringCan(ctx, x, y, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.fillStyle = '#5b8def';
  roundRect(ctx, -16, -12, 34, 24, 7);
  ctx.fill();
  ctx.fillStyle = '#4a76d1';
  ctx.fillRect(-16, -12, 34, 6);
  ctx.strokeStyle = '#3d68b8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(18, -4);
  ctx.quadraticCurveTo(34, -2, 36, 10);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-16, -2);
  ctx.quadraticCurveTo(-28, -2, -28, 8);
  ctx.quadraticCurveTo(-28, 14, -20, 12);
  ctx.stroke();
  ctx.fillStyle = '#7fb3ff';
  ctx.fillRect(-12, -18, 16, 5);
  ctx.restore();
}

function drawSkyAndHills(ctx, state) {
  const season = seasonOf(state);
  const gradient = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  gradient.addColorStop(0, season.skyTop);
  gradient.addColorStop(1, season.skyBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  ctx.fillStyle = '#fff8d6';
  ctx.beginPath();
  ctx.arc(780, 52, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const [cx, cy, s] of [[150, 48, 1], [330, 70, 0.7], [560, 40, 0.85]]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, 42 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 26 * s, cy + 4, 28 * s, 12 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#8fbf6f';
  ctx.beginPath();
  ctx.moveTo(0, 92);
  ctx.quadraticCurveTo(220, 55, 430, 88);
  ctx.quadraticCurveTo(640, 118, CANVAS_WIDTH, 82);
  ctx.lineTo(CANVAS_WIDTH, 130);
  ctx.lineTo(0, 130);
  ctx.closePath();
  ctx.fill();
}

function drawBed(ctx, state, index) {
  const plot = state.plots[index];
  const rect = plotRect(index);
  const hovered = state.hoverPlot === index;
  ctx.fillStyle = hovered ? '#8a5a33' : '#7a4e2d';
  roundRect(ctx, rect.x, rect.y, rect.width, rect.height, 12);
  ctx.fill();
  ctx.fillStyle = '#5d3a20';
  roundRect(ctx, rect.x + 5, rect.y + 5, rect.width - 10, rect.height - 10, 9);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo(rect.x + 8, rect.y + (rect.height / 4) * i);
    ctx.lineTo(rect.x + rect.width - 8, rect.y + (rect.height / 4) * i);
    ctx.stroke();
  }
  const centerX = rect.x + rect.width / 2;
  const groundY = rect.y + rect.height - 16;
  if (plot.cropId) {
    drawCrop(ctx, plot, centerX, groundY, state.time);
    const crop = CROPS[plot.cropId];
    const stageCount = crop.stageSeconds.length;
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(
      isMature(plot) ? '✓ ripe!' : `stage ${Math.min(plot.stage + 1, stageCount)}/${stageCount}`,
      rect.x + 8,
      rect.y + 15,
    );
    ctx.fillStyle = plot.moisture > 25 ? '#4fc3f7' : '#ffb74d';
    const barWidth = rect.width - 16;
    roundRect(ctx, rect.x + 8, rect.y + rect.height - 12, barWidth, 5, 2.5);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fill();
    ctx.fillStyle = plot.moisture > 25 ? '#4fc3f7' : '#ffb74d';
    roundRect(ctx, rect.x + 8, rect.y + rect.height - 12, barWidth * (plot.moisture / 100), 5, 2.5);
    ctx.fill();
    if (plot.moisture <= 0 && plot.cropId) {
      ctx.font = '20px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('💧', rect.x + rect.width - 6, rect.y + 24);
    }
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('empty bed', centerX, groundY - 8);
  }
}

function drawParticles(ctx, state) {
  for (const particle of state.particles) {
    const rect = plotRect(particle.plotIndex);
    const progress = particle.age / particle.life;
    const x = rect.x + rect.width / 2 + particle.x * rect.width * 0.6;
    const y = rect.y + rect.height * 0.4 + particle.y * rect.height * 0.6 + progress * 26;
    ctx.save();
    ctx.globalAlpha = 1 - progress;
    if (particle.kind === 'droplet') {
      ctx.fillStyle = '#4fc3f7';
      ctx.beginPath();
      ctx.ellipse(x, y, 3, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#ffe082';
      drawStar(ctx, x, y, 5);
    }
    ctx.restore();
  }
  ctx.textAlign = 'center';
  for (const text of state.floatingTexts) {
    const rect = plotRect(text.plotIndex);
    const progress = text.age / text.life;
    ctx.save();
    ctx.globalAlpha = 1 - progress;
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillStyle = '#fff3c4';
    ctx.strokeStyle = '#7a4e2d';
    ctx.lineWidth = 3;
    const x = rect.x + rect.width / 2;
    const y = rect.y + 26 - progress * 30;
    ctx.strokeText(text.text, x, y);
    ctx.fillText(text.text, x, y);
    ctx.restore();
  }
}

export function renderGame(ctx, state, mouse) {
  drawSkyAndHills(ctx, state);
  for (let i = 0; i < state.plots.length; i += 1) drawBed(ctx, state, i);
  if (state.weather === 'rainy') {
    ctx.save();
    ctx.strokeStyle = 'rgba(120,170,255,0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 24; i += 1) {
      const x = ((i * 97 + state.time * 160) % (CANVAS_WIDTH + 40)) - 20;
      const y = ((i * 53 + state.time * 320) % CANVAS_HEIGHT);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 5, y + 16);
      ctx.stroke();
    }
    ctx.restore();
  }
  drawParticles(ctx, state);
  if (state.started && !state.daySummary && state.selectedTool === 'water' && mouse.inside) {
    drawWateringCan(ctx, mouse.x, mouse.y - 8, -0.25);
  }
  ctx.textAlign = 'left';
}
