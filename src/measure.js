'use strict';

const https = require('https');

function measure(durationMs = 3000) {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    let bytes = 0;
    let settled = false;

    function calcMbps() {
      const elapsed = (Date.now() - start) / 1000;
      return Math.round((bytes * 8) / (elapsed * 1_000_000) * 10) / 10;
    }

    function done(val) {
      if (settled) return;
      settled = true;
      resolve(val);
    }

    function fail(err) {
      if (settled) return;
      settled = true;
      reject(err);
    }

    const req = https.get(
      {
        hostname: 'speed.cloudflare.com',
        path: '/__down?bytes=25000000',
        headers: { 'User-Agent': 'Mozilla/5.0' },
      },
      (res) => {
        if (res.statusCode !== 200) {
          req.destroy();
          return fail(new Error(`HTTP ${res.statusCode}`));
        }
        res.on('data', (chunk) => { bytes += chunk.length; });
        res.on('end', () => done(calcMbps()));
        res.on('error', () => {
          bytes > 10000 ? done(calcMbps()) : fail(new Error('stream error'));
        });
      }
    );

    req.on('error', () => {
      bytes > 10000 ? done(calcMbps()) : fail(new Error('request error'));
    });

    setTimeout(() => {
      if (!settled) {
        bytes > 10000 ? done(calcMbps()) : fail(new Error('timeout'));
        req.destroy();
      }
    }, durationMs);
  });
}

module.exports = { measure };
