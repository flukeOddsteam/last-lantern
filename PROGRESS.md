# PROGRESS

## Phase 0 · High-detail art review (approved)

Owner approved Phase 0. PR #1 merged into main at `9ce3d45`.

- ✅ Added the 256 px frame, 170 px standing target, y=232 baseline, 64 px tiles and 1× camera override.
- ✅ Generated and committed front, back and right-facing Dracari Lanternguard concept grids.
- ✅ Implemented grid slicing, background removal, centering, palette quantization, strip export and validation.
- ✅ Updated the day/night showcase for one whole-body character with independent material palette controls.
- ✅ Exported and validated all 200 frames across 11 clips and four facings, plus 44 directional GIFs.
- ✅ Stabilized neutral locomotion and added independent left and corrected rear art.
- ✅ Tested 88 clip, direction and lighting combinations in Chromium.
- [Phase 0 report](PHASE_0_REPORT.md) · [Concepts](docs/art/concepts/) · [Animated previews](docs/art/previews/)

## Phase 1 · Foundation implementation complete

- Part 1 · Workspace, persistence, Colyseus and account auth merged in PR #2 (`9278c7d`). Browser and HTTP integration tests exercise the account gateway.
- Part 2 · Playable Hearthhold merged in PR #3 (`3580ddb`). Character creation persists race, class, two body builds, six hairstyles, and independent hair, skin, eye, and outfit palette choices. Whole-body sprites use 256 px cells, 64 px tiles, and a 1× camera.
- Hearthhold has district buildings, 15 idle residents with portrait dialogue, server-validated movement and position saves, interpolated player rendering, and map/world/whisper chat. Chromium covers palette preview pixels, appearance persistence, NPC dialogue and two-player movement/chat.
- Part 3 · Shared 20-minute clock, personal lantern and Last Lantern dome, verified-moderator panel and slash commands, title and loading screens, persisted audio/graphics/keybind/language settings, and Thai/English chat filtering implemented.
- Acceptance · Verified two-player movement and filtered chat, position saves, reconnect, duplicate sign-in replacement, touch entry, settings persistence, and night light masks. [Phase 1 report](PHASE_1_REPORT.md).

- Visual follow-up · Full-window HUD, darker nights with emissive lights, blended terrain, larger buildings, and spaced NPCs.

## Phase 2 · Combat and first biome in progress

- Combat core (PR #6 merged at `91ec52d`) · Hearthhold training encounter with server-authoritative damage, a basic combo, dodge and stamina, resource and cooldown tracking, damage numbers, telegraphs, and safe respawn. The training hotbar exposes the starter Lanternguard and Emberweaver abilities.
- Remaining combat work · Skill tree UI, frame-based hitboxes, and dedicated combat animation coverage for other character combinations.
- Whisperwood · Playable routes 1-1 through 1-10 with server-validated portals, eight monster types, wood/herb gathering, timed lantern posts and teleport, night encounters, and the two-phase Grandmother Bark fight. [Day combat](docs/screenshots/whisperwood-day-combat.png) · [Night combat](docs/screenshots/whisperwood-night-combat.png) · [Grandmother Bark](docs/screenshots/whisperwood-grandmother-bark.png)
- Monster art · All eight Whisperwood monsters and both Grandmother Bark phases use generated idle, movement, attacks, skill, hit, death, and spawn cels. The sheet slicer aligns 1,209 cels in 31 direction/phase atlases. Twig Sprite has an independent left-facing set. [Source move-sets](docs/art/concepts/whisperwood-motion/) · [70 clip GIFs](docs/art/previews/whisperwood/)
- Phase 2.2 review · Rebalanced all nine monster silhouettes against the 170 px player. Moss Slime stands about 94 px and Grandmother Bark stands about 442 px (2.6× player height). Her eyes and lantern-fruits glow above darkness, four braziers light Elder Stump, and attack warnings draw above combat effects.
- Starter combat presentation · Both classes have cast, projectile or area, and impact sheets with elemental palettes. Ember Bolt has a timed projectile, and hits have a white flash and 42 ms of hit-stop. The HUD shows the character portrait, resource bars, skill cooldown sweeps, target health, and a minimap with the shared clock. Lit-post travel is available from the post interaction menu.
- Whisperwood terrain · Seeded grass and dirt variants mix along the routes. Flowers, pebbles, and roots break up repeated patterns.
- Phase 2.2 combat review · Lantern Taunt retains field monster focus for four seconds through incoming damage. Field attack and poison damage use the same ellipse geometry as the client warning.
- Spec 10 scale and camera · Player art is normalized to 92–95 visible px at the default 1920×1080 camera. Buildings stand 252 px tall and Grandmother Bark stands roughly 200–223 px tall across idle frames and facings. The camera follows with movement look-ahead, 0.75×–1.25× wheel/pinch zoom, and phone height fitting.
- Spec 10 HUD · Original circular frames and hotbar arc, contextual field actions, quest tracker and route guide, chat tabs, touch joystick, target and boss frames, and map and journal windows. Starter healing potions persist in the bag. Combat shows bitmap damage, crits, heals, combos, streaks, and Lantern Oil drops.
- Spec 10 screenshots · Hearthhold [day](docs/screenshots/spec10-hearthhold-1920-day.png) and [night](docs/screenshots/spec10-hearthhold-1920-night.png) at 1920×1080. Whisperwood combat [desktop day](docs/screenshots/spec10-whisperwood-1920-day.png), [desktop night](docs/screenshots/spec10-whisperwood-1920-night.png), [phone day](docs/screenshots/spec10-whisperwood-phone-day.png), and [phone night](docs/screenshots/spec10-whisperwood-phone-night.png). [Elder Stump](docs/screenshots/spec10-elder-stump-1920-night.png)
- HUD and map polish · An open bag updates potion quantities after use. All 12 starter skills have distinct action icons in their elemental palettes. On phones, the quest tracker, minimap, and chat fold into three buttons above the play area. Hearthhold and Whisperwood have winding routes, mixed prop groves, and open clearings.
- Polish screenshots · Hearthhold [day](docs/screenshots/polish-hearthhold-1920-day.png) and [night](docs/screenshots/polish-hearthhold-1920-night.png). Whisperwood combat [1920×1080 day](docs/screenshots/polish-whisperwood-1920-day.png), [1920×1080 night](docs/screenshots/polish-whisperwood-1920-night.png), [phone day](docs/screenshots/polish-whisperwood-phone-day.png), and [phone night](docs/screenshots/polish-whisperwood-phone-night.png). [Elder Stump](docs/screenshots/polish-elder-stump-1920-night.png)
- Progression · Whisperwood kills award gold, materials, equipment rolls, and experience through level 15. Level-ups add five points for manual or class-based automatic allocation. The character journal has a sortable 40-slot bag, gear paper-doll, item details, and stats. Pip, Ivo, and Maren buy and sell through server-validated shops. Death at level 10 or above costs 1% of the XP earned toward the next level, rounded down. Respawn uses the last activated post or Hearthhold with three seconds of protection.
- Progression data and art · [Item catalog, vendor stock and drop pools](shared/data/items.json) · [Formula constants and rarity rates](shared/data/balance.json) · [Item icon sheet](docs/art/progression-items.png). Oak, Herb, and other resource-node labels show on hover or within 140 world pixels.
- Progression screenshots · Desktop [shop](docs/screenshots/progression-shop-1920-day.png), [bag](docs/screenshots/progression-bag-1920-day.png), [equipment](docs/screenshots/progression-equipment-1920-day.png), [stats at night](docs/screenshots/progression-stats-1920-night.png), and combat [day with level-up](docs/screenshots/progression-combat-1920-day.png) and [night](docs/screenshots/progression-combat-1920-night.png). Phone [shop](docs/screenshots/progression-shop-phone-night.png), [bag](docs/screenshots/progression-bag-phone-night.png), [equipment](docs/screenshots/progression-equipment-phone-night.png), and combat [day](docs/screenshots/progression-combat-phone-day.png) and [night](docs/screenshots/progression-combat-phone-night.png).
- Progression verification · Server tests cover stat and XP formulas, rarity drops, inventory capacity and equipment swaps, vendor stock and discounts, and respawn protection. Chromium covers shop purchases, equipping, a Whisperwood kill and loot, manual and automatic allocation, and gear persistence across desktop and phone.
- Next Phase 2 work · Lantern donation and progression, persisted gathering and travel unlocks, Chapter 1 quests and onboarding, audio, and the balance simulator. Stop before Phase 3.
