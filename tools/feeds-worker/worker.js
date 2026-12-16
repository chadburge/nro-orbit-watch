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
const UPSTREAM = 'https://api.adsb.lol/v2';
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' };
export default {
  async fetch(req) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    if (req.method !== 'GET') return new Response('GET only', { status: 405, headers: CORS });
    const u = new URL(req.url); let target = null;
    if (u.pathname === '/air/mil') target = UPSTREAM + '/mil';
    else { const m = u.pathname.match(/^\/air\/near\/(-?\d+(?:\.\d+)?)\/(-?\d+(?:\.\d+)?)\/(\d+)$/); if (m) target = `${UPSTREAM}/point/${m[1]}/${m[2]}/${Math.min(250, +m[3])}`; }
    if (!target) return new Response('viewer feeds relay: /air/mil or /air/near/<lat>/<lon>/<nm>', { status: 404, headers: CORS });
    const cache = caches.default, key = new Request(target, { method: 'GET' });
    let res = await cache.match(key);
    if (!res) {
      const up = await fetch(target, { headers: { 'User-Agent': 'r5-viewer-feeds/1.0 (github.com/chadburge/nro-orbit-watch)', 'Accept': 'application/json' } });
      if (!up.ok) return new Response('upstream ' + up.status, { status: 502, headers: CORS });
      res = new Response(up.body, { status: 200, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=10', ...CORS } });
      await cache.put(key, res.clone());
    }
    const h = new Headers(res.headers); for (const k in CORS) h.set(k, CORS[k]);
    return new Response(res.body, { status: 200, headers: h });
  }
};
