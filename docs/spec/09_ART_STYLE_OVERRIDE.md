# 09 · High-detail character art override

This document takes precedence over conflicting geometry, rendering and character production rules in [08_ART_ASSET_SPEC.md](08_ART_ASSET_SPEC.md).

| Property | Rule |
|---|---|
| Character cell | 256 × 256 px |
| Standing height | Approximately 170 visible pixels |
| Foot baseline | y = 232, zero-based inclusive |
| Character origin | x = 128 on the ground baseline |
| Tile size | 64 × 64 px |
| Camera | 1×, one art pixel per world pixel |

Use one pixel density across the scene, with nearest-neighbor sampling. Keep the baseline as the ground origin when a character crouches, sits, falls or leaves the ground.

Draw glossy anime eyes, a dark colored outline, and soft cel shading in readable pixel clusters. Use the original Dracari Lanternguard design as this direction's first review asset. Keep armor shapes, face, horns, tail, wings, palette and equipment consistent throughout a move-set.

Export whole-body animation strips per class and outfit rather than assembling clothes as separate layers. Customization uses material palette swaps for hair, skin, eyes and outfit colors. Keep the default look as the review reference. Draw front, back, right, and an independent left view for shield users. The sword stays in the character’s right hand and the lantern shield in her left, including in rear view. Use one neutral face and stable equipment cels through locomotion. Expression changes are reserved for attacks, hit, death, and sit.

Concept grids use white backgrounds. Runtime strips use transparency. Save each horizontal strip as `<animation>_<direction>.png` with a `sprite.json` manifest. The manifest stores frame size, ground anchor, nominal height, tile size, zoom, frame counts and playback speeds. Export day and night from the same sprite pixels; the scene supplies lighting. Retain other 08 requirements where compatible with this override.

The single-character review covers idle (4), walk (6), run (6), dodge (5), three attacks (4 each), cast (6), hit (2), death (6) and sit (3). A jump key pose is included in the jump/dodge review sequence. Gate further characters and Phase 1 on owner visual approval.
