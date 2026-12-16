# Roster-5 Satellite Live Viewer

A live and historical view of U.S. reconnaissance satellites, built entirely from public data, with a cinematic
wall-display mode made for the lobby at Roster-5 Software in Louisville, Colorado.

Chad Burge, 2026. All rights reserved; see [LICENSE](LICENSE).

## What it does

- **Explorer.** A 3D globe and a 2D map of every acknowledged National Reconnaissance Office satellite since 1959,
  plus allied reconnaissance, other U.S. military assets and the GPS constellation. Positions come from
  amateur-observed element sets (bright icons); objects nobody has published elements for ride representative orbits
  (hollow icons). Filter and colour by decade, role, owner, nation, orbit class, launch site and altitude; show
  footprints, cones, orbit paths and trails; scrub history; play a timelapse of every launch; point at the ground to see
  who can see it; look straight down from any satellite with streamed imagery.
- **Lobby show.** A random, no-repeat sequence of about 300 slides: live overviews with an icon key, satellite
  spotlights with real mission photos and patches, program histories, fact cards, launch sites, what is overhead at
  HQ, recent and upcoming launches with ascent paths, decades, fleet statistics, animated infographics, concept
  explainers (orbits, periapsis, inclination, the oblate Earth, the lumpy geoid, transfers, GPS), tonight's visible
  passes, weather from orbit with the local forecast, screened headlines, company and visitor slides, the cinematic
  timelapse, and a satellite's-eye view with a sensor HUD. Panels take one third of the screen and the globe the rest,
  on any aspect ratio. Optional synthesised ambience with transition cues.
- **Live layers.** Military aircraft worldwide and every aircraft within 250 nautical miles of HQ (adsb.lol ADS-B
  network, through a small relay), dead-reckoned between refreshes, with click-to-track cards and fading trails;
  earthquakes of the past day (USGS); and three CelesTrak satellite groups loaded on demand: crewed stations, the
  weather fleet and the whole Starlink constellation.
- **Sensor looks and a tactical overlay.** The globe can be rendered through simulated thermal (white hot or ironbow),
  night vision, CRT console or noir looks; a tactical HUD adds brackets, a longitude tape, telemetry and a reticle, and
  detection boxes tag everything in view. Share copies a link that reopens the exact view; a crosshair button locks the
  coverage view on your own location. These ideas come from the open-source God's Eye View project.
- **A start menu and four more sections.** The Menu button (or M) opens window tiles for everything the page does.
  The **Collection Planner** is a game built on the company's own line of work: the five KH-11 optical and five Topaz
  radar satellites fly their real orbits over the next 24 hours, every block on a timeline is a real access window over
  a target, and the player tasks looks under daylight, cloud, slew-time and priority rules. An automated planner builds
  a greedy schedule and repairs it over and over; the score is the player's value as a share of the planner's. Auto-plan,
  a hybrid "fill around mine" mode, three scenarios, three levels, playback on the globe with every look drawn, and a
  shared high-score board. The **Orbit Designer** shapes an orbit with sliders and reports period, speeds, node drift,
  the sun-synchronous inclination, eclipse share, swath, passes over HQ, mission notes and the closest real satellite.
  The **Quiz** asks ten questions a round from a bank of forty, four answered live from the data. **Learn** lays out the
  show's explainers, infographics, program files, launch sites and facts, each with a button that sets the globe up to
  match. The lobby show gained a quiz slide and a collection-planning slide.
- **Self-maintaining.** The server refreshes the data every night and the page reloads itself when a new build appears.

## Public copy

The viewer is published at **https://chadburge.github.io/nro-orbit-watch/** (add `#lobby` for the show). A GitHub Actions
workflow refreshes the public data every night at 03:30 Mountain time and on every push, then redeploys the site, so
the hosted copy never needs this machine. Nothing is committed back by the workflow.

## Quick start

```
python run.py
```

Opens http://localhost:8787. Add `#lobby` to the address for the show. Everything the page needs is served from
`site/`; the only external dependency is Google Fonts, which falls back to system fonts offline.

More in [docs/GETTING_STARTED.md](docs/GETTING_STARTED.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and
[docs/DATA_SOURCES.md](docs/DATA_SOURCES.md).

## Keeping the data fresh

| command | what it does |
|---|---|
| `python run.py` | serve; refresh first if the data is older than a day; refresh again every night at 03:30 |
| `python run.py --refresh-data` | one daily refresh (elements, catalog, launches, weather, headlines, posts) and exit |
| `python run.py --refresh` | everything, including the slow Wikimedia image passes, then serve |
| `python run.py --build` | rebuild `site/index.html` from the current `data/data.json` |

On Windows a scheduled task named "Satellite Live Viewer data refresh" runs `--refresh-data` daily at 03:30.
Results go to `data/refresh.log`.

## Packaged app (no Python needed)

`python tools/build_exe.py` packages everything into `dist-exe/Roster-5 Satellite Live Viewer/` with PyInstaller: one `.exe` plus
the site, data and build folders inside `_internal`. Zip that folder and anyone on Windows can double-click the executable:
it serves the viewer on http://localhost:8787, opens the browser, refreshes the data at startup when it is stale and again
each night at 03:30, exactly like `python run.py`. The source code for the build pipeline ships inside the package as
plain files; the executable just supplies the interpreter.

## Sharing it without sharing the code

| command | what it does |
|---|---|
| `python tools/capture_lobby.py` | record the lobby show frame-exactly to a 4K 60 fps HEVC video (two hours or until every slide has played); `--hours 0.05` for a short test |
| `python tools/play_on_tv.py <video>` | play a rendered video on a DLNA television on the local network (`--find` lists them) |

For a live wall display, open `#lobby` in Chrome and use its Cast menu to send the tab to a Chromecast-capable TV.

## Layout

```
run.py                 server, scheduler, entry point
build/template.html    the whole page: CSS, markup, JavaScript, with a /*__DATA__*/ placeholder
build/*.py             pipeline (see docs/ARCHITECTURE.md)
data/                  inputs and the merged data.json; curated hist.json; snapshots (launches, weather, news, social)
site/                  what gets served: index.html, Earth imagery, img/ (credited Commons images), vendor/ libraries
dist/                  the hosted build (CDN libraries instead of vendored ones)
tools/                 capture_lobby.py (4K60 recording), play_on_tv.py (DLNA push), build_exe.py, usage-worker/, feeds-worker/ and
                       scores-worker/ (Cloudflare relays: usage log, aircraft feed, shared score board)
.github/workflows/     site.yml: nightly refresh and GitHub Pages deployment
docs/                  architecture, data sources, getting started
```

## Sources, in one line

Mike McCants' classified-objects elements, CelesTrak, Wikipedia's list of NRO launches, Gunter's Space Page, Natural
Earth, NASA Blue Marble, Wikimedia Commons, Launch Library 2, NOAA and the National Weather Service, EGM96, Esri World
Imagery, adsb.lol, the USGS earthquake feed, CelesTrak satellite groups. Rendering: three.js and satellite.js. Nothing classified or proprietary is used anywhere.
