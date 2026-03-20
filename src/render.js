'use strict';

const chalk = require('chalk');

const SPINNER = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];
const BAR_W = 2;
const CHART_HEIGHT = 12;
const LABEL_W = 9; // "  100 ┤  "

function niceMax(val) {
  for (const s of [5, 10, 20, 30, 50, 75, 100, 150, 200, 300, 500, 1000]) {
    if (val <= s) return s;
  }
  return Math.ceil(val / 100) * 100;
}

function partialBlock(frac) {
  if (frac >= 0.875) return '▇';
  if (frac >= 0.75)  return '▆';
  if (frac >= 0.625) return '▅';
  if (frac >= 0.5)   return '▄';
  if (frac >= 0.375) return '▃';
  if (frac >= 0.25)  return '▂';
  if (frac >= 0.125) return '▁';
  return ' ';
}

function speedColor(mbps, scale) {
  const r = mbps / scale;
  if (r < 0.1)  return chalk.bold.hex('#ef4444');
  if (r < 0.25) return chalk.bold.hex('#f97316');
  if (r < 0.45) return chalk.bold.hex('#facc15');
  if (r < 0.7)  return chalk.bold.hex('#a3e635');
  return chalk.bold.hex('#4ade80');
}

function speedColorAbsolute(mbps) {
  if (mbps < 5)  return chalk.bold.hex('#ef4444');
  if (mbps < 15) return chalk.bold.hex('#f97316');
  if (mbps < 30) return chalk.bold.hex('#facc15');
  if (mbps < 60) return chalk.bold.hex('#a3e635');
  return chalk.bold.hex('#4ade80');
}

function renderChart(data) {
  const W = process.stdout.columns || 80;
  const maxBars = Math.floor((W - LABEL_W) / BAR_W);
  const visible = data.slice(-maxBars);

  const valid = visible.filter(s => s !== null && s > 0);
  const maxSpeed = valid.length > 0 ? Math.max(...valid) : 50;
  const scale = niceMax(maxSpeed);

  const avg = valid.length > 0
    ? valid.reduce((a, b) => a + b, 0) / valid.length
    : 0;
  const avgRow = Math.round((avg / scale) * CHART_HEIGHT);

  const lines = [];

  for (let row = CHART_HEIGHT; row >= 1; row--) {
    const rowVal = Math.round((row / CHART_HEIGHT) * scale);
    const showLabel = row === CHART_HEIGHT || row === Math.round(CHART_HEIGHT / 2) || row === 1;
    const label = showLabel
      ? chalk.gray(String(rowVal).padStart(5) + ' ┤  ')
      : chalk.gray('      ┤  ');

    let bars = '';
    for (const speed of visible) {
      if (speed === null) {
        bars += chalk.gray('──');
        continue;
      }
      const filled = (speed / scale) * CHART_HEIGHT;

      if (filled >= row) {
        bars += speedColor(speed, scale)('█'.repeat(BAR_W));
      } else if (filled > row - 1) {
        const frac = filled - (row - 1);
        const char = partialBlock(frac);
        bars += char === ' '
          ? ' '.repeat(BAR_W)
          : speedColor(speed, scale)(char.repeat(BAR_W));
      } else {
        bars += ' '.repeat(BAR_W);
      }
    }

    // avg marker on right
    const marker = (row === avgRow && avg > 0)
      ? chalk.gray('  ← avg ' + Math.round(avg))
      : '';

    lines.push(label + bars + marker);
  }

  const axisLen = visible.length * BAR_W;
  lines.push(chalk.gray('    0 └──' + '─'.repeat(axisLen)));

  return lines.join('\n');
}

function render(measurements, spinnerFrame) {
  const valid = measurements.filter(s => s !== null && s > 0);
  const current = measurements.length > 0 ? measurements[measurements.length - 1] : null;
  const avg  = valid.length > 0 ? Math.round(valid.reduce((a, b) => a + b, 0) / valid.length) : null;
  const high = valid.length > 0 ? Math.max(...valid) : null;
  const low  = valid.length > 0 ? Math.min(...valid) : null;

  const isMeasuring = spinnerFrame !== null;
  const status = isMeasuring
    ? chalk.gray(SPINNER[spinnerFrame % SPINNER.length] + ' measuring...')
    : chalk.gray('● live');

  const lines = [''];

  // Header
  lines.push('  ' + chalk.bold.hex('#818cf8')('◆ ') + chalk.bold.white('cafespeed') + '  ' + status);
  lines.push('');

  // Chart
  if (measurements.length === 0) {
    lines.push(chalk.gray('  Waiting for first measurement...'));
    for (let i = 0; i < CHART_HEIGHT; i++) lines.push('');
  } else {
    lines.push(renderChart(measurements));
  }

  lines.push('');

  // Stats
  const nowStr = (current !== null && current > 0)
    ? speedColorAbsolute(current)(current + ' Mbps')
    : chalk.gray('--');

  const parts = ['  Now  ' + nowStr];
  if (avg  !== null) parts.push(chalk.gray('·  Avg  ')  + chalk.white(avg  + ' Mbps'));
  if (high !== null) parts.push(chalk.gray('·  High  ') + chalk.white(high + ' Mbps'));
  if (low  !== null) parts.push(chalk.gray('·  Low  ')  + chalk.white(low  + ' Mbps'));

  lines.push(parts.join('  '));
  lines.push('');
  lines.push(chalk.gray('  Ctrl+C to stop'));
  lines.push('');

  return lines.join('\n');
}

module.exports = { render };
