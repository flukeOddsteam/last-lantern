# 11 — Modern visual overhaul: HD painted art + premium UI (owner direction, 1 Dec 2026)

**Status: highest-priority art direction. Overrides the pixel-art rules in 08 and 09 wherever they conflict. Keeps the gameplay, scale and HUD layout rules of 10.**

The owner's verdict on the current build: characters, maps and UI still look dated (retro pixel art on flat tiled ground, plain panels). Target: a **modern, premium, bright cute-fantasy MMO look** — the feel of current top mobile/web chibi MMORPGs: soft painterly or pre-rendered-3D-looking art, rich lighting, depth, glossy polished UI. Use generated concept art directly as game art ("cut-and-paste concept art" is explicitly allowed) as long as it is consistent and original. Never copy another game's characters, UI, icons, logos or maps.

## 1. New art style ("HD painted chibi")

- **No pixel art anymore.** Smooth, high-resolution, painterly / pre-rendered-3D-look illustration with soft cel shading, rim light, ambient occlusion, gentle gradients, clean silhouettes. Think "3D chibi rendered to 2D sprites".
- Proportions: chibi ~2.5 heads, big expressive eyes, soft rounded shapes, detailed costumes, readable silhouettes at small size.
- Palette: bright, saturated but harmonious; warm lantern orange vs cool blue/violet night stays the signature.
- Light direction: top-left key light, warm; cool fill; colored rim light near lanterns/magic.
- Resolution: author characters/monsters at **512×512 per frame** (bosses 1024), display downscaled with smooth filtering (linear + mipmaps), so they stay crisp at the spec-10 on-screen size (player ≈ 90–110 px at 1080p; also 2× for high-DPI/retina).
- Ground shadow (soft blurred ellipse) under every actor; slight outline only where needed for readability (no hard 1-px pixel outlines).

## 2. Characters, NPCs, monsters, bosses (frame-by-frame from generated art)

Same production rule as spec 10 §1, re-done in the new style:
1. **Reference sheet** per actor first (front / back / side / ¾ + face close-up + color callouts). This sheet is the identity lock: every later image is generated *from* it.
2. **Move-set key poses** generated from the reference (idle, walk/run, attack chain, skill/cast, hit, death, plus sit/emotes for players; boss phases + specials).
3. **In-betweens** generated from neighbouring keys so each clip reaches its frame count (idle 6–8, run 8, attack 8–10, cast 8–12, hit 3–4, death 8). Same design, colors, size, lighting on every frame. Looping clips keep a neutral face.
4. **Clean-up**: background removal with soft anti-aliased alpha edges (no halos), consistent scale and baseline, color-match pass to the reference.
5. 4 directions (down/up/side, left drawn separately when asymmetric). 8 directions for the player later if quality allows.
6. Never animate a single static image with transforms (squash/flash on hit allowed on top of real frames).
7. Redo in this order: player bodies (Lanternguard + Emberweaver, both genders/races used so far) → all Hearthhold NPCs (+ portraits for dialogue in the same style, 5 emotions) → Ember → 8 Whisperwood monsters → Grandmother Bark (both phases).

## 3. Maps / scenes ("painted world")

Replace flat tiled ground with painted scenery:
- **Painted ground layers**: generate large top-down ¾-view painted ground chunks (e.g. 2048×2048, seamless edges between neighbours) per area: grass with variation, dirt paths, stone plazas, water edges, cliffs. Blend with decals (flowers, pebbles, moss, puddles, roots).
- **Cut-out props**: every tree, house, fence, lamp, rock, mushroom, crate, cart, NPC stall is a separate generated image with alpha, y-sorted, with soft contact shadow. Large objects split into base + canopy/roof that fades when the player is behind it.
- **Depth & atmosphere**: soft drop shadows from props, ambient occlusion at bases, distance haze, drifting particles (fireflies, leaves, ash, embers), light shafts by day, volumetric-looking lantern glow at night, animated water, wind sway on grass/trees (shader or frame anims), clouds' moving shadows over the ground by day.
- **Post-processing** (WebGL, with a quality setting): color grading LUT per biome and day/night, bloom on emissives, vignette, soft shadow/light masks (already exists — keep and improve), optional slight depth-of-field on very top/bottom edges of the screen.
- Collision, spawns, portals, nodes stay authored in Tiled as object/polygon layers over the painted art.
- Hearthhold: the **Last Lantern is a huge brass centerpiece** (the biggest object in town, glowing dome), cozy busy camp-town feel, warm windows, smoke from chimneys, banners moving.
- Whisperwood: deep lush forest with layered canopy, glowing blue mushrooms, mist, streams.

## 4. UI / interface (premium skin)

The layout from spec 10 §3 stays; the **look** changes completely:
- Generate a consistent **UI kit** (as images, then 9-slice / CSS): window frames, title bars, tabs, buttons (normal/hover/pressed/disabled), slots, bars, tooltips, scroll bars, toggles, badges, close buttons, notification dots. Style: soft glassy panels with subtle gradients, warm gold/brass trims, rounded corners, inner glow, soft shadows, small lantern/ember motifs.
- **Icons**: one consistent painted icon set (skills, items, menus, currencies, status effects) — same lighting, outline weight and framing; rarity shown by the slot frame glow.
- **Typography**: modern Thai-friendly fonts (e.g. Kanit / Prompt / Noto Sans Thai for body, a decorative display font for titles), proper hierarchy, never browser-default look.
- **Motion**: every window/panel animates (scale+fade in, slide), buttons have hover glow and press bounce, numbers count up, bars animate, cooldown sweeps glow when ready, level-up and loot moments are celebratory.
- **HUD polish**: circular portrait with ornate frame and level badge, glossy HP/MP/stamina bars with damage trail, skill buttons as round gems with icon + glow ring, minimap in a decorative frame, quest tracker as clean cards, chat with soft glass background.
- Title screen and character creation get full illustrated backgrounds and a logo treatment.
- Desktop and phone layouts both polished (phone: thumb-friendly sizes, safe areas).

## 5. Process and gates (important: Codex quota is limited)

1. **Style test first (stop for owner approval):** produce `docs/art/style-v2/` with: one player character reference sheet + idle/run GIFs, one NPC with portrait, one monster with run/attack GIFs, one painted 1920×1080 mock of Hearthhold plaza (day + night) and one HUD/UI mock (desktop + phone). No code changes yet. Open a PR titled "Style v2 test" and **stop**.
2. After approval: vertical slice — Hearthhold plaza + first Whisperwood map fully converted in-game (art, lighting, UI kit). PR + stop.
3. Then convert the rest (remaining NPCs, monsters, boss, all 10 Whisperwood maps, all windows) in small PRs.
4. Every PR: before/after screenshots at 1920×1080 and phone (day/night), GIFs of new clips, FPS check (60 desktop / ≥30 mid phone), texture memory within budget (use compressed WebP/KTX2 atlases, lazy load per map).

## 6. Acceptance (owner's eye test)

- A screenshot should look like a current commercial mobile MMO, not a retro pixel game.
- Characters look consistent across all frames and directions (same face, costume, colors).
- No visible tiling repetition on the ground; scenes have depth (shadows, layers, atmosphere).
- UI looks custom-made and premium; nothing looks like a default web form or plain rectangle.
