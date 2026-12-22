# LICENSES

Every file and dependency in this package, with source and license.
All licenses below permit AI training use and derivative rewriting.

| Item | Source | License | AI training / rewriting |
|------|--------|---------|------------------------|
| `index.html`, `main.js`, `README.md` (all scene code, noise implementation, UI) | Written from scratch for this package | Released by the author for this delivery | Explicitly permitted, including training and rewriting |
| Terrain heightfield, biome colors, trees, water, sky | Generated procedurally at runtime by `main.js` — no external assets | Same as code above | Explicitly permitted |
| Three.js `0.160.0` (`vendor/three.module.js`, `vendor/addons/controls/OrbitControls.js`, license text in `vendor/THREE-LICENSE`) | Vendored from https://cdn.jsdelivr.net/npm/three@0.160.0/ · upstream https://github.com/mrdoob/three.js | MIT — https://github.com/mrdoob/three.js/blob/dev/LICENSE | MIT permits use, copying, modification, and distribution with attribution; no restriction on AI training |

No third-party models, textures, fonts, or audio are used. No asset with
ambiguous rights ships in this package; anything that could not be verified
as CC0/permissive was replaced with a procedural, self-created equivalent.
