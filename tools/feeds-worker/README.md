# Live feeds relay

The viewer's aircraft layer reads the public ADS-B aggregator at adsb.lol, which does not allow calls straight from a
browser page (no CORS headers). This Cloudflare Worker forwards the two requests the page makes, adds the CORS headers,
and caches each answer for ten seconds so a room full of viewers costs the aggregator one request every ten seconds.

Routes (all GET):

    /air/mil                       military aircraft airborne worldwide    -> adsb.lol /v2/mil
    /air/near/<lat>/<lon>/<nm>     everything within <nm> nautical miles   -> adsb.lol /v2/point/<lat>/<lon>/<nm> (250 max)

Deploy, once:

    npx wrangler login
    npx wrangler deploy

Put the printed address in `FEEDS_URL` in `build/template.html` and rebuild. Leaving `FEEDS_URL` empty switches the
aircraft layer off (the checkbox explains why). Earthquakes (USGS) and extra satellite groups (CelesTrak) need no relay;
those services allow browser calls directly.
