# Phase 0 · High-detail Dracari Lanternguard

**Owner visual approval pending.**

The current review covers one original Lanternguard. Its whole-body strips use 256 × 256 cells, an approximately 170 px standing silhouette, and a ground anchor at x=128, y=232. The showcase draws at 1× over 64 × 64 tiles. [Art style override](docs/spec/09_ART_STYLE_OVERRIDE.md)

## Review the art

- [Front concepts](docs/art/concepts/dracari_lanternguard_front.png) · [Back concepts](docs/art/concepts/dracari_lanternguard_back.png) · [Right-profile concepts](docs/art/concepts/dracari_lanternguard_side.png) · [Independent left concepts](docs/art/concepts/dracari_lanternguard_left.png)
- [Whole-body runtime strips and sprite.json](public/art/dracari-lanternguard/) · [Source grids for generated in-betweens](docs/art/concepts/)
- [Idle](docs/art/previews/idle.gif) · [Walk](docs/art/previews/walk.gif) · [Run](docs/art/previews/run.gif) · [Jump/dodge](docs/art/previews/dodge.gif)
- [Combo 1](docs/art/previews/attack_1.gif) · [Combo 2](docs/art/previews/attack_2.gif) · [Combo 3 and shield bash](docs/art/previews/attack_3.gif)
- [Cast](docs/art/previews/cast.gif) · [Hit](docs/art/previews/hit.gif) · [Death](docs/art/previews/death.gif) · [Sit by campfire](docs/art/previews/sit.gif)

[Day](docs/screenshots/dracari-review-day.png) · [Night](docs/screenshots/dracari-review-night.png) · [Left facing](docs/screenshots/dracari-review-left.png) · [Rear facing](docs/screenshots/dracari-review-back.png)

## Reproduce and inspect

Run `npm run art`, `npm run check`, and `npm run build`. Start the inspector with `npm run dev`. Choose a clip, select Front, Back, Right or Left, then toggle Day/Night. Pause and step through frames to inspect the shield, forelock, horns and tail. The four palette controls map selected hair, skin, eye and outfit swatches.

The slicer finds gutters near the expected grid lines, flood-clears perimeter white, aligns the subject to the ground anchor, and quantizes every pose to a common palette. It uses one scale per source raster after calibration to upright sample poses. Jump elevation is retained. See the single-sheet command and required layout format in [README.md](README.md).

## PR #1 continuity pass

- Idle, walk, and run share one closed-mouth neutral cel per direction. The horns, hair, face, upper armor, wings and shield use the same pixels across those loops. Breathing moves the cel and stride changes the boot poses. Cast and dodge reuse that same neutral guard.
- Left strips use separately generated left artwork, with the sword held on the near right arm and the shield on the far left. Rear concepts were redrawn with the lantern shield on screen left and sword on screen right. Rear hit and death use the corrected neutral cel through the fall so the original swapped equipment does not reappear.
- [Left run](docs/art/previews/run_left.gif) · [Rear run](docs/art/previews/run_up.gif) · [Left shield bash](docs/art/previews/attack_3_left.gif) · [Rear shield bash](docs/art/previews/attack_3_up.gif)

## Visual review limits

- Attack, sit, and the non-rear reaction clips still use individually drawn action cels. Check their equipment contours during large changes in silhouette. The exact pixel-continuity check covers locomotion.
- Whole-body recoloring maps color swatches. Materials that share a swatch can change together.
- The 64 px review tiles are derived from the earlier plaza samples. The environment remains a test scene for the character. On narrow screens the view crops the plaza edges and keeps the character pixels at 1×.

## Validation

- The animation validator checked 200 frames across 11 clips and four directions. All requested frame counts are present. It also checked PNG dimensions, the shared palette, binary alpha, standing bounds, independent left art, identical registered upper-body pixels through locomotion, and all 44 directional GIFs.
- Chromium exercised all 88 animation, direction and lighting combinations, including frame stepping. The inspector also passed palette-swap and touch checks. The production bundle built with Vite.

## Phase 2 follow-up art

Whisperwood uses the approved monster key-pose designs. The runtime cels use nearest-neighbor transforms of those designs for idle, move, attack, hit, death and spawn. [Concepts](docs/art/concepts/whisperwood-monsters.png) · [Animation strips](docs/art/whisperwood/)

[Grandmother Bark emissive strips](docs/art/whisperwood/grandmother-bark/) · [Starter combat FX and icons](docs/art/combat/)

## Spec 10 replacement animation sheets

Whisperwood’s nine actor designs now have generated frame-by-frame move-sets. Grandmother Bark has separate phase sheets and Twig Sprite has a separately drawn left-facing wand hand. [Generated sheets](docs/art/concepts/whisperwood-motion/) · [Palette-locked atlases](docs/art/whisperwood/) · [Per-clip GIFs](docs/art/previews/whisperwood/)

## Phase 2 item art

[Progression item icon sheet](docs/art/progression-items.png) · [32 px runtime icons](public/art/items/)

## Chapter 1 art

[Opening storyboard](docs/art/chapter/opening-board.webp) · [Ember key frames](docs/art/chapter/ember-keyframes.png) · [Runtime sheet](docs/art/chapter/ember.png) · [Float clip](docs/art/previews/ember-float.gif) · [Talk clip](docs/art/previews/ember-talk.gif)

## Style v2 motion sheets

[Lanternguard idle](docs/art/style-v2/lanternguard-idle-cels.webp) · [Lanternguard run](docs/art/style-v2/lanternguard-run-cels.webp) · [Gloam Wolf run](docs/art/style-v2/gloam-wolf-run-cels.webp) · [Gloam Wolf attack](docs/art/style-v2/gloam-wolf-attack-cels.webp)


## Style v2 vertical slice motion

- Lanternguard · [Attack](docs/art/style-v2/player-attack-cels.webp) · [Hit](docs/art/style-v2/player-hit-cels.webp) · [Death](docs/art/style-v2/player-death-cels.webp) · [Rear idle](docs/art/style-v2/player-idle-back-cels.webp) · [Rear run](docs/art/style-v2/player-run-back-cels.webp)
- Gloam Wolf · [Idle](docs/art/style-v2/wolf-idle-cels.webp) · [Hit](docs/art/style-v2/wolf-hit-cels.webp) · [Death](docs/art/style-v2/wolf-death-cels.webp) · [Rear idle](docs/art/style-v2/wolf-idle-back-cels.webp) · [Rear run](docs/art/style-v2/wolf-run-back-cels.webp)
- Elder Solenne · [Idle](docs/art/style-v2/solenne-idle-cels.webp)
- Emberweaver · [Idle](docs/art/style-v2/mage-idle-cels.webp) · [Run](docs/art/style-v2/mage-run-cels.webp) · [Cast](docs/art/style-v2/mage-attack-cels.webp) · [Hit](docs/art/style-v2/mage-hit-cels.webp) · [Death](docs/art/style-v2/mage-death-cels.webp)
- Supporting actors · [Ember](docs/art/style-v2/ember-idle-cels.webp) · Moss Slime [idle](docs/art/style-v2/slime-idle-cels.webp) and [move](docs/art/style-v2/slime-run-cels.webp) · Twig Sprite [idle](docs/art/style-v2/twig-idle-cels.webp) and [move](docs/art/style-v2/twig-run-cels.webp)
- [Loop previews](docs/art/previews/vertical-slice-v2/)
