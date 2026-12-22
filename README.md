# Procedural Terrain — Three.js capability proof

A small, self-contained Three.js/WebGL scene built as a capability proof for a
Visual Coding data-collection task (B1 series). It demonstrates the exact
package shape the full delivery will follow: original brief, licensed inputs,
runnable reference implementation, yes/no rubric, and a license audit file.

## What it shows

- Seeded procedural terrain: self-written value noise + fBm + ridge shaping,
  160×160-segment heightfield (~25,921 vertices), flat-shaded vertex-color
  biomes (deep water → sand → grass → forest → rock → snow).
- ~900 instanced low-poly pine trees placed only in the grass/forest band with
  slope rejection (two `InstancedMesh` draw calls total for all trees).
- Dynamic sun with soft shadows (2048px shadow map), hemisphere fill,
  ACES tone mapping, distance fog, animated translucent water plane.
- Orbit controls (drag / scroll / pan) with damping and distance limits.
- HUD overlay + live stats (seed, vertex count, tree count, draw calls,
  triangles) and a "Regenerate terrain" button that rebuilds from a new seed.

## Run it (clean environment)

No build step, no package install, no network needed: Three.js 0.160.0 is
vendored under `vendor/` (MIT, see LICENSES.md). Any static file server works:

```bash
cd clawhunt-b1-06-proof
python3 -m http.server 8000
# open http://localhost:8000/
```

Everything — terrain, trees, water, sky, UI — is
generated procedurally in code; there are no external model/texture assets.

## Verification performed

- `node --check main.js` — syntax valid.
- Served locally with `python3 -m http.server`; `index.html` and `main.js`
  both returned HTTP 200.
- Rendered headlessly with Chromium (SwiftShader WebGL): page loaded with no
  console errors, canvas produced a non-blank frame, HUD/stats populated
  (seed, vertex/tree counts, draw calls, triangles). Screenshot and run log
  are in `evidence/`.

## Example rubric (yes/no, mapped to features)

| # | Criterion | Pass condition |
|---|-----------|---------------|
| 1 | Scene renders | Canvas shows terrain, water, trees, sky in one frame, no console errors |
| 2 | Procedural terrain | Heightfield is generated from a seed in code, not a loaded model |
| 3 | Biome coloring | At least 4 distinct elevation bands visible (sand/grass/rock/snow or water) |
| 4 | Instancing | Trees render via InstancedMesh; total draw calls stay in single digits/low tens |
| 5 | Lighting & shadows | Directional sun casts visible soft shadows; tone mapping enabled |
| 6 | Controls | Drag orbits, scroll zooms, polar angle cannot go below the terrain |
| 7 | Regeneration | Button rebuilds terrain from a new seed without page reload |
| 8 | Clean-environment run | Runs from a plain static server with documented commands only |
| 9 | License coverage | Every shipped file/dependency is listed in LICENSES.md with training-use permission |
| 10 | Quantitative stats | HUD reports seed, vertex count, tree count, draw calls, triangles |

## Files

- `index.html` — page shell, HUD, import map
- `main.js` — noise, terrain, trees, water, lights, controls, render loop
- `LICENSES.md` — per-asset/dependency license audit
- `evidence/` — headless-render screenshot + run log
