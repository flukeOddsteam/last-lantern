# Last Lantern art direction

The [high-detail override](../spec/09_ART_STYLE_OVERRIDE.md) sets the current character and tile geometry. The original Phase 0 samples and measurements below document the earlier direction.

Hearthhold holds warm ochre, weathered timber and oxidized brass against a violet dusk. Whisperwood answers with damp teal shadows and turquoise glowcaps. Keep luminous pixels scarce so the Last Lantern remains the strongest point of light.

| Material | Treatment |
|---|---|
| Skin | Plum outline, warm shadow, rose midtone, peach upper-left light |
| Steel | Blue-black silhouette, slate planes, muted turquoise highlights |
| Cloth | Dark wine folds with rust-orange planes and a fine ochre hem |
| Brass | Brown outline, copper midtone and candle-yellow highlights |
| Ground | Large flat color clusters and small irregular seams. Reserve contrast for props and characters. |

One art pixel equals one world pixel. Use integer zoom, nearest-neighbor filtering and 32 px tiles. Characters stand about 64 px tall in a 128 px cell, centered on x=64 with the sole on y=112. The head takes about 45% of the standing height. Put eyes beneath a single brow line, hide them on rear views, and use one visible eye in profile. Keep outlines one pixel wide on lit edges and let adjacent cast shadows join the outline on the underside. Reserve partial alpha for lights and FX.

[Biome, class and UI palette files](../../assets/palettes/) include all eight biomes, Hearthhold, six class accents, UI and production ramps. The Lanternguard wears blue steel over brown cloth with an ember cape, a lantern pauldron and a left-hand tower shield. Dracari wings use wine-colored membranes and gold horn tips. The Stonekin sample uses the same standing height with broader armor and faceted grey skin.

See the [Lanternguard turnaround](lanternguard.png) and [environment sheet](environment.png) for material and proportion references. Day and night share pixels. Night adds a cool grade, localized warm light and emissive accents.
