'use strict';

const https = require('https');

const ENDPOINTS = [
  { hostname: 'speed.cloudflare.com',   path: '/__down?bytes=100000000' },
  { hostname: 'proof.ovh.net',          path: '/files/100Mb.dat' },
  { hostname: 'fsn1-speed.hetzner.com', path: '/100MB.bin' },
  { hostname: 'ash-speed.hetzner.com',  path: '/100MB.bin' },
];

function download(endpoint, durationMs, onBytes) {
  return new Promise((resolve) => {
    const req = https.get(
      { ...endpoint, headers: { 'User-Agent': 'Mozilla/5.0' } },
      (res) => {
        if (res.statusCode !== 200) { req.destroy(); return resolve(); }
        res.on('data', (chunk) => onBytes(chunk.length));
        res.on('end', resolve);
        res.on('error', resolve);
      }
    );
    req.on('error', resolve);
    setTimeout(() => { req.destroy(); resolve(); }, durationMs + 1000);
  });
}

function measure(durationMs = 3000) {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    let totalBytes = 0;

    ENDPOINTS.forEach((ep) =>
      download(ep, durationMs, (n) => { totalBytes += n; })
    );

    setTimeout(() => {
      const elapsed = (Date.now() - start) / 1000;
      if (totalBytes < 10000) {
        reject(new Error('no data — check your connection'));
      } else {
        resolve(Math.round((totalBytes * 8) / (elapsed * 1_000_000) * 10) / 10);
      }
    }, durationMs);
  });
}

module.exports = { measure };
