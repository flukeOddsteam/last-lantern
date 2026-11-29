# Phase 0 · Art direction and base bodies

**Owner visual approval pending.**

The Phase 0 showcase runs as a static Vite site. It renders layered, palette-indexed PNG sprite assets with per-frame anchors and facing-specific depth order. Its inspector supports 79 clips, 311 frame positions per body and facing, three body shapes, four directions, sample hair, Dracari parts, Lanternguard armor and selectable FX.

## Review the art

| Review | PNG |
|---|---|
| Standing proportions and selected action poses | [Type A](docs/art/a.png) · [Type B](docs/art/b.png) · [Stonekin](docs/art/stonekin.png) |
| Lanternguard and Dracari turnaround | [Reference sheet](docs/art/lanternguard.png) |
| Paving, grass, forest ground, Last Lantern, campfire and glowcaps | [Environment](docs/art/environment.png) |
| Seven-element hit sparks and arcs, dust, fire and holy magic circles | [Shared FX](docs/art/shared-fx.png) |
| 200 seeded samples across available bodies, directions and parts | [Combinations](docs/art/combos.png) |

[Style bible and pixel rules](docs/art/STYLE_BIBLE.md) · [Complete packed sprites and frame metadata](public/art/)

![Hearthhold and Whisperwood by day](docs/screenshots/phase-0-day.png)

![The same scene at night](docs/screenshots/phase-0-night.png)

[40-character stress scene](docs/screenshots/phase-0-crowd.png) · [Landscape touch layout](docs/screenshots/phase-0-mobile.png)

## Reproduce

Follow the dependency setup in [README.md](README.md), then run `npm run dev`. Select **Stonekin**, **Left**, and **Slash Heavy** to inspect sword and shield depth. Toggle **Dracari layers** to compare split and solid capes. Switch to **Night** and select a shared effect to inspect its readability.

Run `npm run art`, `npm run check`, and `npm run build` to regenerate, validate and build the showcase. `docker compose up --build` serves the production build. The cloud build used its trusted CA bundle through the optional `npm_ca` build secret.

## Acceptance

| # | Check | Result |
|---|---|---|
| 1 | Every Phase 0 art deliverable is represented | Base bodies, Lanternguard and Dracari layers, hair, environment tiles and props, FX and day/night showcase are present. |
| 2 | Showcase runs independently | Vite serves committed PNGs and frame metadata. |
| 3 | Art consistency | Palette, layer, animation and size checks passed. The 200-combination grid is available for visual review. |
| 4 | Multiplayer and reconnect | Phase 1. The crowd scene draws 40 local actor samples. |
| 5 | Mobile landscape and performance | Emulated touch and layout passed in Chromium. The 40-character scene measured 60 FPS during the headless cloud sample. Physical device FPS remains unmeasured. |
| 6 | Balance and economy | Phase 2 and later. |
| 7 | First-use comprehension | Inspector controls are labeled and usable with keyboard and touch. Owner review pending. |
| 8 | Visual interaction | Switching to Night reveals the lantern’s warm pool of light beside the glowcaps. Frame stepping shows how shield and wings overlap during attacks. |
| 9 | Build and validation | Art tools, production build and Chromium checks against Vite and Docker passed with zero console errors. The production JS and CSS total 10.37 kB before compression, plus about 4.7 MiB of sprites and metadata. Gameplay data and boss-fight evidence belong to later phases. |
| 10 | Known review limits | Pose keys and body-specific fits were authored in Python. Pixel, anchor and coverage checks run automatically. Silhouettes, transitions and overall art direction need owner judgment. |

The renderer uses Canvas 2D and a static asset library for this phase. Shared art covers the Phase 0 subset in 06. Broader effects in 08 §6.4 and gameplay audio follow their gameplay phases. Lighting uses a darkness mask, local colored lights and emissive passes over shared day and night tiles. The tree shadows are stylized, and automatic device sizing can resample the scene at fractional display widths.
