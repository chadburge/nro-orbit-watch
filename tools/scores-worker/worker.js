// ----------------------------------------------------------------------------------------------------------------------
// Roster-5 Satellite Live Viewer
// worker.js - high-score board for the Collection Planner game and the quiz
//
// Author:        Chad Burge
// Created:       2026-12-16
// Repository:    github.com/chadburge/nro-orbit-watch (this file lives in tools/scores-worker)
// Ownership:     Copyright (c) 2026 Chad Burge. All rights reserved.
//
// The viewer is a static page, so it cannot keep a shared leaderboard by itself. This Cloudflare Worker keeps one list
// per board in Workers KV: GET /scores/<board> returns the best entries, POST /scores/<board> with {name, score, detail}
// merges one entry in. Boards are short slugs such as "plan:pacific:2" or "quiz". Deploy with `wrangler deploy`.
// ----------------------------------------------------------------------------------------------------------------------
const KEEP = 25, CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Cache-Control': 'no-store' };
const json = (v, status = 200) => new Response(JSON.stringify(v), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);
export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    const m = new URL(req.url).pathname.match(/^\/scores\/([a-z0-9:_-]{1,40})$/);
    if (!m) return json({ error: 'use /scores/<board>' }, 404);
    const board = m[1], key = 'board:' + board;
    let list = []; try { list = JSON.parse(await env.SCORES.get(key) || '[]'); } catch (e) {}
    if (req.method === 'GET') return json({ board, scores: list });
    if (req.method !== 'POST') return json({ error: 'GET or POST' }, 405);
    let body = {}; try { const t = await req.text(); if (t.length < 2000) body = JSON.parse(t); } catch (e) {}
    const score = Math.round(Number(body.score)); if (!isFinite(score) || score < 0 || score > 1e7) return json({ error: 'bad score' }, 400);
    const entry = { name: clean(body.name, 18) || 'Anonymous', score, detail: clean(body.detail, 80), at: new Date().toISOString().slice(0, 10), from: clean((req.cf || {}).region || (req.cf || {}).country, 24) };
    list.push(entry); list.sort((a, b) => b.score - a.score || a.at.localeCompare(b.at)); list = list.slice(0, KEEP);
    const rank = list.indexOf(entry) + 1;
    await env.SCORES.put(key, JSON.stringify(list));
    return json({ board, rank: rank || null, scores: list });
  }
};
