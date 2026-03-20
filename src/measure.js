'use strict';

const https = require('https');

// Download from Cloudflare for `durationMs` ms, then calculate throughput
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

    const options = {
      hostname: 'speed.cloudflare.com',
      path: '/__down?bytes=25000000',
      headers: { 'User-Agent': 'Mozilla/5.0' },
    };

    const req = https.get(options, (res) => {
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

    // Stop after durationMs and calculate with what we have
    setTimeout(() => {
      if (!settled) {
        if (bytes > 10000) {
          done(calcMbps());
        } else {
          fail(new Error('timeout — no data received'));
        }
        req.destroy();
      }
    }, durationMs);
  });
}

module.exports = { measure };
