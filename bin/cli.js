#!/usr/bin/env node
'use strict';

const { measure } = require('../src/measure');
const { render } = require('../src/render');

const measurements = [];
let spinnerFrame = null;
let spinnerInterval = null;
let consecutiveFails = 0;

function draw() {
  process.stdout.write('\x1B[2J\x1B[H'); // clear + move cursor to top
  process.stdout.write(render(measurements, spinnerFrame));
}

async function loop() {
  // Start spinner
  spinnerFrame = 0;
  spinnerInterval = setInterval(() => {
    spinnerFrame++;
    draw();
  }, 80);

  try {
    const mbps = await measure(3000);
    measurements.push(mbps);
    consecutiveFails = 0;
  } catch {
    measurements.push(null);
    consecutiveFails++;
  }

  // Stop spinner
  clearInterval(spinnerInterval);
  spinnerFrame = null;
  draw();

  // Back off if failing repeatedly (max 15s)
  const pause = Math.min(500 * Math.pow(2, consecutiveFails - 1), 15000);
  setTimeout(loop, consecutiveFails > 0 ? pause : 500);
}

// Hide cursor
process.stdout.write('\x1B[?25l');

process.on('SIGINT', () => {
  clearInterval(spinnerInterval);
  process.stdout.write('\x1B[?25h'); // show cursor
  process.stdout.write('\n');
  process.exit(0);
});

process.on('exit', () => {
  process.stdout.write('\x1B[?25h');
});

draw();
loop();
