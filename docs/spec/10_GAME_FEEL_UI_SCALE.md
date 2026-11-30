# 10 — Game feel: frame-by-frame animation, modern UI, world scale (owner direction, 30 Nov 2026)

This file overrides 04 §5 (UI), 08/09 where they conflict on animation production, on-screen scale and HUD. Target feel: a modern, bright, polished **mobile/web MMORPG** (cute chibi characters in a big open world, many players on screen, juicy combat). Do NOT copy any existing game's UI art, icons, logos, layout assets or characters — build our own in the LAST LANTERN style.

## 1. Every animated thing is frame-by-frame from generated key art

Applies to player characters, NPCs, every monster, every boss, summons, pets and mounts.

1. **Concept first:** generate a move-set sheet (same character, same scale, same baseline, white background) for each actor: idle, move, attack (wind-up → hit → recovery), skill/cast, hit, death, spawn; bosses add one sheet per phase + special attacks.
2. **Slice and clean** with `tools/art/sheet-slicer`: background removal, baseline alignment, one fixed scale per actor, palette lock.
3. **In-betweens:** generate the missing frames from the key poses so each clip reaches its frame count (idle 4–6, move 6–8, attack 6–8, skill 8–10, hit 3, death 6–8). Same design, colors and size on every frame; looping clips keep a neutral face.
4. **Never fake animation** by squashing, rotating, bobbing or sliding a single static image. A static pose with tweened transforms is not acceptable for any actor (small squash/flash on hit is allowed *on top of* real frames).
5. Directions: down, up, right, left (left drawn separately when asymmetric: weapons, shields, handedness).
6. Validate with the existing checks (frame counts, baseline, palette, loop stability) and add GIF previews per clip to `docs/art/previews/`.

## 2. World scale and camera

The current view shows characters far too large relative to the world. Target the reference feel: **small characters in a big world**.

- On a 1920×1080 screen the player character should be about **90–110 px tall** (≈ 1/10 of screen height); the view shows roughly 30–36 tiles wide.
- Keep the high-detail 256 px source art, but render characters/monsters at a fixed **0.5 scale** (integer downscale, crisp) and scale the world, props and buildings to match: a house ≈ 2–3× character height, trees ≈ 2–4×, bosses 2–4× (giant bosses bigger).
- Camera: smooth follow with slight look-ahead, zoom range 0.75×–1.25× (mouse wheel / pinch), default 1×.
- Maps must feel large: wide open areas, landmarks visible from afar, paths, props in clusters; 15–40 players on screen must still read clearly.
- Mobile: same scale rules, auto-fit by screen height.

## 3. Modern game HUD (replace the current web-form UI completely)

No HTML-form look (no plain rectangles, default selects, number inputs, text-only bars). Build a game HUD with its own art (rounded glossy panels, soft shadows, icon buttons, bright accent colors + LAST LANTERN lantern-orange):

- **Top-left:** circular portrait with level badge, HP bar (green), MP bar (blue), stamina/resource bar; buff/debuff icons row.
- **Top-center:** target frame (portrait, name, level, HP bar) when something is targeted; boss bar with name and phase pips during boss fights; event timer/banner when an event runs.
- **Top-right:** minimap (circular or rounded-square) with player arrow, party, monsters, portals, quest markers, day/night clock; small icon buttons under it (map, quest, bag, settings).
- **Left edge:** collapsible quest tracker; quick icons (auto-path, mount, camera, emotes).
- **Bottom-left:** virtual joystick on mobile; on desktop the space shows chat.
- **Bottom-center:** chat panel — semi-transparent, collapsible, tabs (World/Map/Party/Guild), world announcements highlighted.
- **Bottom-right:** big circular basic-attack button, 6 circular skill buttons arranged in an arc around it, each with icon, **cooldown sweep and number**, resource-cost dimming; dodge button; potion quick-slot; target-lock button.
- **Combat feedback:** large stylized damage numbers (bitmap font, white normal, yellow/orange crit with bigger size, green heal, purple DoT), combo counter, kill streak banner, level-up burst, loot pop with rarity glow.
- **Interaction:** context buttons appear near the player (Talk, Gather, Light lantern, Travel) instead of text instructions; lantern-post Travel opens a styled map menu.
- All windows (bag, equipment, skills, quests, map, shop) are styled game windows with tabs, icon grids and item tooltips; open/close with animation.
- Responsive: desktop (mouse/keyboard hotkeys shown on buttons) and mobile (touch sizes ≥ 44 px).

## 4. Acceptance (every PR touching gameplay/visuals)

- Screenshots at 1920×1080 and a phone size, day and night, showing the HUD and a fight with several monsters.
- GIF of each new actor clip.
- No actor animated from a single static frame.
- Character height on screen within the §2 range.
