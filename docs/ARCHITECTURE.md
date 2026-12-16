# Architecture

Everything is deliberately simple: a Python pipeline that produces one JSON file, and one HTML template that embeds it.
No framework, no bundler, no database, no server-side code beyond a static file server.

```
 public sources ──> build/fetch_*.py ──> data/*.json, *.tle, *.csv
                                           │
                     build/parse_nrol.py, land.py, borders.py, content.py, geoid.py
                                           │
                                   build/build_data.py ──> data/data.json  (≈1 MB, every object + show content)
                                           │
                                   build/build_page.py ──> site/index.html (vendored libraries, local)
                                                       ──> dist/nro-orbit-watch.html (CDN libraries, hosted copy)
```

## Why a single embedded page

The page has to run in three places: a laptop with no internet, a wall display in a lobby, and a sandboxed frame on a
hosting site that blocks most outbound requests. Embedding the dataset means the first paint never waits on a network
call and the show never breaks because a feed is down. Live sources (launch feed, weather, imagery tiles, webcams) are
tried at runtime and fall back to the snapshot taken at build time.

## Data model

Each object in `data.json` is one tracked thing: a payload, rocket body, debris item or a whole historical program.
Key fields:

| field | meaning |
|---|---|
| `tle` | two-line element set when amateur observers have published one |
| `kep` | Keplerian elements derived from the TLE, or a representative orbit (`rep: true`) when there is none |
| `layer` | `nro`, `usother`, `allied`, `gps`; `lyr` is the display layer after hardware/unknown splitting |
| `family`, `program`, `function`, `orbit`, `siteName`, `decade` | facets used for colouring and filtering |
| `t0`, `t1` | in-orbit window in milliseconds for the timeline and timelapse |
| `model` | which icon silhouette to draw |

Representative orbits exist because the NRO does not publish orbits and amateur coverage is incomplete. They are drawn
hollow and labelled as such everywhere.

## Propagation

Near an element epoch the page runs SGP4 (satellite.js). Far from it, and for representative orbits, it uses a Keplerian
model with J2 nodal precession, which keeps the orbit shape honest while the position along the orbit drifts. At fast
time rates (timelapse, decade slides) positions follow a smooth 150x clock while the calendar runs at the chosen rate,
so satellites glide instead of jumping between random phases.

## The lobby show

A weighted random scheduler with cooldowns and a long no-repeat memory picks from about twenty segment types. Each
segment is a small object: a key, a duration, a `setup()` that configures the shared state (`S`) and shows a panel, and
an optional `tick()`. The layout code gives the panel one third of the screen and centres the globe in the rest using a
camera view offset, fitting the camera so the highest orbit on screen stays in frame. Full-screen slides (company,
weather, headlines, infographics) dim the globe or replace it with generated artwork.

## Satellite point of view

A second WebGL renderer looks straight down from the chosen satellite with an always-lit globe texture. When online it
streams Esri World Imagery tiles for the footprint, assembles them into a texture patch projected onto the sphere, and
prefetches the tiles 45 and 100 seconds ahead along the ground track so they are ready when the satellite arrives.
A canvas HUD draws brackets, reticle, readouts and a scale bar over it.

## Ambience

Background sound is synthesised in the browser with the Web Audio API (pads, arpeggios, noise beds, pings, transition
cues) from a handful of presets, so there are no audio files and nothing to license.

## Refresh

`run.py` serves `site/`, refreshes the data at startup when it is more than a day old, repeats the daily refresh every
night at 03:30, and writes `site/build.json`. The page polls that file every ten minutes and reloads itself between
lobby segments when a new build appears. A Windows scheduled task can run `run.py --refresh-data` independently.

## Public hosting

`.github/workflows/site.yml` publishes `site/` plus the logo gallery to GitHub Pages at
https://chadburge.github.io/nro-orbit-watch/ on every push to main, every night at 10:30 UTC and on demand. The job runs
the daily refresh first so the hosted copy carries fresh elements, launches, weather and headlines, and falls back to the
committed snapshot if a download fails. Nothing is committed by the workflow, so the repository does not grow with the
data.

## Live layers and sensor looks

Aircraft, earthquakes and the on-demand satellite groups live in one block of `template.html` ("live layers, sensor looks
and the tactical overlay"). Aircraft are drawn on the overlay canvas as rotated glyphs (a dense civil cluster becomes a dot
map until you zoom in), earthquakes as magnitude-scaled rings, both only while the deck runs at real time. Extra satellite
groups are parsed from TLE text into ordinary objects (`extra: true`) and pushed into the same array as the rest, with
the point buffers grown on demand; they get no footprints or paths and the Starlink group moves on the Keplerian model so
ten thousand satellites can update together. Sensor looks render the scene into a texture and restyle it with one
full-screen shader; the HUD and detection boxes are overlay drawings, and the lobby mixes all of these in as slides.

## Sections: menu, Collection Planner, Orbit Designer, quiz, Learn

A second block of `template.html` ("sections") adds a start menu and four sections on top of the explorer. The menu
draws its tile previews on small canvases every frame instead of shipping screenshots. The Collection Planner computes
access windows by stepping each imaging satellite through the next 24 hours with `posAt` (SGP4) every 30 seconds and
testing the elevation of the satellite from each target; a window opens above 30° for the optical satellites and 25°
for the radars, keeps the moment of best elevation, and is marked unusable at night or under cloud for optical, or
outside a target's time window. `gameEval` scores a set of looks in time order: a satellite needs a slew gap between
looks (the later look of a conflicting pair is lost), each target pays full value up to the looks it wants with a
penalty for looks less than three hours apart, and extras pay little. The automated planner is greedy on marginal value
followed by iterated repair (drop a random share of the plan, rebuild with a little noise, keep when no worse), run in
24-millisecond slices so the page stays responsive; the same routine prepares the lobby's planning slide while the show
is doing something else. Playback filters the catalog down to the tasked satellites (`GAME.only`), runs the clock at
about a thousand times real time with positions updated every frame, and draws targets, lines of sight, rings and a
tally on the overlay. The Orbit Designer never touches the catalog: it keeps its own Keplerian element set, draws the
orbit, two ground tracks, the footprint and a marker on the overlay, and derives the readout (sun-synchronous
inclination from the J2 node rate, eclipse share from the beta angle, HQ passes by sampling). The quiz and Learn are
plain DOM over the data already in the page: Learn reuses `diagramSVG`, the infographic builders and the program,
site and fact content, with buttons that apply the same layer and filter changes the lobby's explainer slides make.

Scores go to `tools/scores-worker`, a Cloudflare Worker with one Workers KV list per board (`plan:<scenario>:<level>`
and `quiz`), best 25 kept; the page also keeps a copy in localStorage and falls back to it when the relay is out of
reach.
