# Loop Atlas

Reorder geographic stops for a shorter round trip. Paste coordinates to compare your original loop with the optimized route.

## Quick start

Download the repository, extract it and open `index.html` in a modern browser. Everything runs locally. No build, API key or network connection required.

## Input

Paste 2–100 lines without a header. Each line holds a name (no commas), latitude and longitude in decimal degrees.

```text
Library,39.30,-76.62
Park,39.32,-76.64
Museum,39.31,-76.61
```

The first stop is fixed. Numbers in the sketch follow the new visit order. Export GeoJSON to use the loop in a GIS. A local loop produces a closed `LineString`. Try these stops to see a `MultiLineString` split at ±180° on both legs, following [RFC 7946 §3.1.9](https://www.rfc-editor.org/rfc/rfc7946#section-3.1.9).

```text
West,10,179
East,16,-178
```

The split adds vertices at latitude 12°. The `properties.stops` list still contains only West, East and the return to West.

## Tradeoffs

The distance matrix uses the haversine formula with a 6,371 km radius. Up to 15 stops, Held–Karp dynamic programming minimizes the loop length in O(n² 2ⁿ) time. Larger inputs use up to 100 passes of 2-opt starting from the supplied order. This keeps the original route as an upper bound but can miss the optimum.

The sketch uses a local projection centered on the starting latitude. When stops are close together, numbered labels shift apart and thin lines point back to the stops. Match each number to the visit list below the sketch. Only the labels move. Distances and GeoJSON use the original coordinates. Long arcs may look distorted. GeoJSON uses straight segments in longitude and latitude, so its interpolated crossings approximate the great-circle route. Use for geographic comparison, not turn-by-turn navigation.

## Tests

Run `node --test test.cjs` with Node.js 20 or later. The numerical routines in `app.js` can also be imported directly from Node.

Built with OpenAI Codex.
