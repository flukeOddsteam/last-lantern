# 06 — DETAILED PHASE PLAN (replaces Section 7 of 00_MAIN_PROMPT.md)

This plan was reviewed 10 times per phase with these lenses:
(1) completeness vs spec 01–05, (2) dependency order, (3) art workload, (4) multiplayer/server, (5) mobile, (6) balance/economy, (7) UX/onboarding, (8) retention & fun, (9) testability, (10) risk & scope.
Problems found in the old 7-phase plan and fixed here:
- Old Phase 1 required the full customization art before any gameplay existed → art bottleneck. Now: style + base body first (Phase 0), full customization in Phase 3.
- Advanced classes (Lv 30) were scheduled after biomes 3–8 were built, so Lv 30+ content could not be tested with the right classes → moved before biome 3.
- Old Phase 4 (6 biomes + all quests + all life skills) was far too large → split into 3 phases.
- Arena PvP, Hearthhold Defense event, cutscenes, Guild Hall and Personal Farm were never assigned to a phase → now assigned.
- Tests, admin tools, audio and i18n were left to the end → now done continuously in every phase.
- Save/load, reconnect and anti-cheat basics were missing from Phase 1 → added.

## Rules for EVERY phase

- Ends with: game builds, runs with `npm run dev` and `docker compose up`, playable, no console errors, all tests green, `PROGRESS.md` + `PHASE_X_REPORT.md` updated with screenshots.
- Every new feature ships with: Thai + English text, SFX, icons, final art (no placeholders), mobile controls working, data-validator passing, unit tests for its logic, admin command to test it (e.g. `/give`, `/level`, `/tp`, `/spawn`, `/time night`).
- Performance check at the end of every phase (FPS scene + bundle size).
- Do not start the next phase while a "Gate" item is ⬜.

---

## Phase 0 — Art direction & base body (GATE: owner approval)

Deliverables:
- `STYLE_BIBLE.md` + palettes (8 biomes, 6 classes, UI).
- Base body type A + B + Stonekin body layer: full body animation library from 08 §3, down/up/right (+mirror rules 08 §2.3), final quality.
- Shared FX library basics (08 §6.4: hit sparks, slash arcs, dust, magic circles for fire + holy).
- `/tools/palette-check`, `/tools/anim-check`, `/tools/size-check`, `/tools/combo-check` (08 §16).
- Lanternguard full reference sheet + full animation set on base body (proof of layering).
- 1 sample hair, 1 sample race part (Dracari horns + tail + wings) layered and animated correctly.
- Hearthhold sample tiles + Last Lantern prop + campfire (animated), 1 Whisperwood tile sample.
- `/tools/atlas-packer` and `/tools/layer-check` working.
- A static "art showcase" web page showing all of the above animating, with day and night lighting.
Gate: stop and wait for the owner to approve the look before Phase 1.

## Phase 1 — Foundation

- Monorepo, TypeScript strict, ESLint/Prettier, Vitest, Playwright, GitHub Actions CI.
- Server: Colyseus, Prisma schema (accounts, characters, inventory, equipment, quests, skills, guild placeholders, settings), autosave, reconnect, duplicate-login kick, server-side movement validation, rate limits.
- Auth: register/login/guest/email verify (console in dev)/password reset/logout.
- Basic character creation (race Human + Dracari, body, 6 hair, 4 colors, Lanternguard/Emberweaver choice).
- Hearthhold built fully (layout from 01, all NPC sprites idle, dialogue system with portraits, NPCs that are not yet functional say "coming soon" lines in-character).
- Movement, collision, camera, 4-dir anims, other players with interpolation, name tags, chat (world/map/whisper), emotes (wave, sit).
- Day/night clock + lighting + personal lantern + Last Lantern dome.
- Admin panel v1 + slash commands, structured logging, `/health`.
- Title screen, settings (audio/graphics/keybinds/language), loading screen.
- Tests: auth, movement validation, save/load. E2E: register → enter hub → move → chat.

## Phase 2 — Combat core & first biome

- Combat system: basic combo, dodge, stamina, skills, cooldowns, resources, status effects, hitboxes per frame, hit-stop, knockback, telegraphs, damage numbers.
- Lanternguard + Emberweaver complete (all base skills + passives + skill tree UI).
- Whisperwood maps 1-1 → 1-10 with all monsters (AI types), gather nodes (woodcutting + herb only), lantern posts (light/respawn/teleport), hidden chests, night events (Moth Swarm, Lost Caravan, Shade Rift).
- Field boss Grandmother Bark.
- EXP/level 1–15, stats + auto-assign, inventory, equipment paper-doll, potions, drops, gold, NPC shops (Pip, Ivo, Maren), death penalty + respawn.
- Lantern Oil + donation + Lantern Level + buffs.
- Main story Chapter 1 quests (Ember sidekick, Captain Garrick tutorial, Solenne) + quest tracker + quest arrow + daily quest board v1.
- New player experience (05 §H) complete.
- Audio: hub + Whisperwood day/night music, all SFX for this content.
- Balance-sim v1 for Lv 1–15. Tests: damage formula, drops, quest state machine. E2E: create → kill monster → loot → equip.

## Phase 3 — All base classes, parties, first dungeon, full customization

- Ashwind Ranger, Duskblade, Dawnkeeper, Drakeborn (claws + halberd) complete.
- Party system (invite, shared EXP, loot rules, party frames, party chat), friends list, block/report.
- Rootheart Burrow dungeon (Normal + Hard), instance system, dungeon UI, Rootking Gnarl.
- Full character customization (all 6 races, 30 hair, colors, faces, accessories, starter outfits for all classes), wardrobe + dye (Mimi), mirror.
- Element reaction system between players (see 07 §2).
- Tests: party EXP split, instance lifecycle. E2E: 2 browsers party up and clear dungeon floor 1 with admin god-mode.

## Phase 4 — Biomes 2–3, refining, advanced classes

- Ashen Fields (2-1…2-10) + The Great Kiln + Cinder Shepherd; Frostmere (3-1…3-10) + Rimeheart Cavern + Queen Hailene's Echo; biome mechanics (ember vents, frostbite meter, slippery ice, wind push).
- Chapters 2–3 (Kael introduced).
- Job Master + job-change cutscene; **all 18 Advanced classes** with outfits, skills, FX.
- Blacksmith: refining, sockets, gems, repair; protection scroll; refine glow visuals.
- Life skills: Mining, Smithing, Tailoring.
- Bounty board, Unlit Ritual + Ghost Market events.
- Mail system (needed for rewards).
- Balance-sim Lv 1–36.

## Phase 5 — Biomes 4–6, cozy systems, pets & mounts

- Sunken Marsh, Copper Canyons, Crystal Hollows with all maps, mechanics (deep water, poison mist, rail carts, geysers, resonating crystals, light bridges), field bosses, dungeons; safe towns (Igloo Hamlet, Gearwork Town).
- Chapters 4–6 (Kael becomes ally).
- Fishing (minigame), Farming (personal farm plot instance, crops, animals), Cooking (buff food), Alchemy.
- Pets (10+, follow + passive) and mounts (rideable, not in dungeons), Stables NPC.
- Camp Tent housing (07 §5).
- Balance-sim Lv 1–72.

## Phase 6 — Biomes 7–8, awakened classes, endgame events

- Ruined Capital Solara + Veil's Edge, all maps, mechanics (Veil corruption braziers, permanent night, gravity rifts, void floor, Mirror Self), field bosses, dungeons.
- Chapters 7–8, both endings (07 §11).
- **All 18 Awakened classes** + ultimates + job-change cutscenes.
- World boss Hollow Leviathan (40 players), Hearthhold Defense event (Lantern Level 0).
- Balance-sim Lv 1–100.

## Phase 7 — Hollow Spire, Arena, leaderboards

- Spire 100 floors (room templates, elite rooms, bosses every 10 floors incl. Twin Wardens, Mirror of You, The Black Sun), checkpoints, weekly leaderboard, rewards.
- Arena PvP 1v1 & 3v3 (normalized stats, matchmaking by rating, seasons, cosmetic rewards).
- Leaderboards (level, Spire, Arena, guild, fashion).

## Phase 8 — Social & economy

- Guilds (create, ranks, permissions, guild bank, guild level, weekly guild quests, Guild Hall instance with decoration), Guild Expeditions (07 §9).
- Trade window, Market Board (search, filters, price history, fee), gold sinks verified by economy-sim.
- Achievements, titles, daily login, collection book (monster cards).
- Premium shop (cosmetics only), PAYMENTS_ENABLED=false, Season Pass free track + cosmetic premium track (disabled payment).
- Mentor system, Wishing Lanterns, Photo mode, Fashion contest (07).

## Phase 9 — Polish & launch readiness

- Full balance pass (balance-sim + economy-sim), difficulty tuning, drop tuning.
- Mobile UX pass on real phone sizes, PWA, accessibility options, gamepad.
- Performance pass + load test (200 bots, 10 min).
- Privacy Policy, Terms, account deletion/export, moderation tools, backup script, maintenance mode, version reload.
- Trailer-ready "showcase" mode (free camera, hide UI).
- Final QA: full playthrough Lv 1–100 with admin speed tools; every item in 01–07 checked ✅ in `PROGRESS.md`.
- Docker deploy guide + VPS guide.

---

## Per-phase acceptance checklist template (copy into PHASE_X_REPORT.md)

| # | Check | Result |
|---|---|---|
| 1 | Every spec item for this phase exists in game | |
| 2 | Nothing depends on a later phase to work | |
| 3 | All art final, consistent with style bible, layer-check passes | |
| 4 | Works with 2+ players, server authoritative, reconnect OK | |
| 5 | Playable on mobile (touch, landscape, 30 FPS) | |
| 6 | balance-sim within target pacing, no infinite gold/item exploit | |
| 7 | New player can understand it without reading docs | |
| 8 | Fun check: describe the most fun moment added this phase | |
| 9 | Unit + E2E + data-validator green | |
| 10 | Known risks/bugs listed with plan | |
