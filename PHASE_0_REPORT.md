# Phase 0 · High-detail Dracari Lanternguard

**Owner visual approval pending.**

The current review covers one original Lanternguard. Its whole-body strips use 256 × 256 cells, an approximately 170 px standing silhouette, and a ground anchor at x=128, y=232. The showcase draws at 1× over 64 × 64 tiles. [Art style override](docs/spec/09_ART_STYLE_OVERRIDE.md)

## Review the art

- [Front concepts](docs/art/concepts/dracari_lanternguard_front.png) · [Back concepts](docs/art/concepts/dracari_lanternguard_back.png) · [Right-profile concepts](docs/art/concepts/dracari_lanternguard_side.png)
- [Whole-body runtime strips and sprite.json](public/art/dracari-lanternguard/) · [Source grids for generated in-betweens](docs/art/concepts/)
- [Idle](docs/art/previews/idle.gif) · [Walk](docs/art/previews/walk.gif) · [Run](docs/art/previews/run.gif) · [Jump/dodge](docs/art/previews/dodge.gif)
- [Combo 1](docs/art/previews/attack_1.gif) · [Combo 2](docs/art/previews/attack_2.gif) · [Combo 3 and shield bash](docs/art/previews/attack_3.gif)
- [Cast](docs/art/previews/cast.gif) · [Hit](docs/art/previews/hit.gif) · [Death](docs/art/previews/death.gif) · [Sit by campfire](docs/art/previews/sit.gif)

[Day screenshot](docs/screenshots/dracari-review-day.png) · [Night screenshot](docs/screenshots/dracari-review-night.png)

## Reproduce and inspect

Run `npm run art`, `npm run check`, and `npm run build`. Start the inspector with `npm run dev`. Choose a clip, select Front, Back, Right or Left, then toggle Day/Night. Pause and step through frames to inspect the shield, forelock, horns and tail. The four palette controls map selected hair, skin, eye and outfit swatches.

The slicer finds gutters near the expected grid lines, flood-clears perimeter white, aligns the subject to the ground anchor, and quantizes every pose to a common palette. It uses one scale per source raster after calibration to upright sample poses. Jump elevation is retained. See the single-sheet command and required layout format in [README.md](README.md).

## Visual review limits

- Left-facing strips mirror the right profile, so sword and shield handedness reverses. The back view carries the equipment placement shown in the generated concept and needs a handedness review.
- Generated frames preserve the design cues but can vary in armor details, proportions and limb placement. Inspect the loops and transitions before approving the direction.
- Whole-body recoloring maps color swatches. Materials that share a swatch can change together.
- The 64 px review tiles are derived from the earlier plaza samples. The environment remains a test scene for the character. On narrow screens the view crops the plaza edges and keeps the character pixels at 1×.

## Validation

- The animation validator checked 200 frames across 11 clips and four directions. All requested frame counts are present. It also checked PNG dimensions, the shared palette, binary alpha, standing bounds, mirror integrity and all 11 front-facing GIFs.
- Chromium exercised all 88 animation, direction and lighting combinations, including frame stepping. The inspector also passed palette-swap and touch checks. The production bundle built with Vite.
