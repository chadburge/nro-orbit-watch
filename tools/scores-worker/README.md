# Score board relay

A small Cloudflare Worker that keeps the shared high-score lists for the Collection Planner game and the quiz in
Workers KV, because the viewer itself is a static page.

- `GET /scores/<board>` returns `{board, scores:[{name, score, detail, at, from}]}` (best 25).
- `POST /scores/<board>` with JSON `{name, score, detail}` merges one entry and returns the list plus the entry's rank.
- Boards are slugs: `plan:<scenario>:<level>` for the game, `quiz` for the quiz.

Deploy: `npx wrangler kv namespace create SCORES` once, paste the id into `wrangler.toml`, then `npx wrangler deploy`.
The viewer points at the deployed address in `SCORES_URL`; an empty address switches the shared board off and the page
keeps scores in the browser only.
