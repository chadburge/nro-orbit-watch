// ----------------------------------------------------------------------------------------------------------------------
// Roster-5 Satellite Live Viewer
// worker.js - live feeds relay: forwards the page's aircraft requests to adsb.lol with CORS headers and a short cache
//
// Author:        Chad Burge
// Created:       2026-12-16
// Repository:    github.com/chadburge/nro-orbit-watch (this file lives in tools/feeds-worker)
// Ownership:     Copyright (c) 2026 Chad Burge. All rights reserved.
//
// Why a relay: the ADS-B aggregator answers servers but not browser pages (no CORS headers), and a public page cannot
// carry any credentials. The worker only forwards two fixed routes, so it cannot be used as a general proxy, and it
// caches each answer for ten seconds so many viewers cost the aggregator one request per route per ten seconds.
// ----------------------------------------------------------------------------------------------------------------------
// upstreams are tried in order: each public aggregator rate-limits shared cloud addresses now and then
const SOURCES = [
  { name: 'adsb.lol', mil: 'https://api.adsb.lol/v2/mil', near: (la, lo, r) => `https://api.adsb.lol/v2/point/${la}/${lo}/${r}` },
  { name: 'adsb.fi', mil: 'https://opendata.adsb.fi/api/v2/mil', near: (la, lo, r) => `https://opendata.adsb.fi/api/v2/lat/${la}/lon/${lo}/dist/${r}` },
  { name: 'airplanes.live', mil: 'https://api.airplanes.live/v2/mil', near: (la, lo, r) => `https://api.airplanes.live/v2/point/${la}/${lo}/${r}` },
];
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Expose-Headers': 'X-Source' };
export default {
  async fetch(req) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    if (req.method !== 'GET') return new Response('GET only', { status: 405, headers: CORS });
    const u = new URL(req.url); let route = null;
    if (u.pathname === '/air/mil') route = { kind: 'mil' };
    else { const m = u.pathname.match(/^\/air\/near\/(-?\d+(?:\.\d+)?)\/(-?\d+(?:\.\d+)?)\/(\d+)$/); if (m) route = { kind: 'near', la: m[1], lo: m[2], r: Math.min(250, +m[3]) }; }
    if (!route) return new Response('viewer feeds relay: /air/mil or /air/near/<lat>/<lon>/<nm>', { status: 404, headers: CORS });
    const cache = caches.default, key = new Request('https://feeds.cache' + u.pathname, { method: 'GET' });
    let res = await cache.match(key);
    if (!res) {
      const errs = [];
      for (const src of SOURCES) {
        const target = route.kind === 'mil' ? src.mil : src.near(route.la, route.lo, route.r);
        try {
          const up = await fetch(target, { headers: { 'User-Agent': 'r5-viewer-feeds/1.0 (github.com/chadburge/nro-orbit-watch)', 'Accept': 'application/json' }, cf: { cacheTtl: 0 } });
          if (!up.ok) { errs.push(src.name + ' ' + up.status); continue; }
          const j = await up.json(); if (!j || !Array.isArray(j.ac)) { errs.push(src.name + ' no ac'); continue; }
          res = new Response(JSON.stringify({ ac: j.ac, now: j.now || Date.now(), total: j.ac.length, source: src.name }), { status: 200, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=10', 'X-Source': src.name, ...CORS } });
          break;
        } catch (e) { errs.push(src.name + ' ' + (e.message || e)); }
      }
      if (!res) return new Response('upstream unavailable: ' + errs.join('; '), { status: 502, headers: CORS });
      await cache.put(key, res.clone());
    }
    const h = new Headers(res.headers); for (const k in CORS) h.set(k, CORS[k]);
    return new Response(res.body, { status: 200, headers: h });
  }
};
