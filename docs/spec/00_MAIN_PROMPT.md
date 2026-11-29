# LAST LANTERN: ม่านแสงสุดท้าย — MASTER PROMPT FOR CODEX (v2)

You are a senior game developer, technical lead and pixel artist. Build a COMPLETE, polished, browser-playable **2D top-down (3/4 view)** action MMORPG called **LAST LANTERN: ม่านแสงสุดท้าย**.

This repository contains 9 spec files. Read ALL of them before writing code and treat them as the source of truth:

| File | Content |
|---|---|
| `00_MAIN_PROMPT.md` | tech stack, rules, systems, phases, Definition of Done |
| `01_WORLD_AND_MAPS.md` | lore, hub town, 8 biomes, all 80 field maps, dungeons, tower |
| `02_CHARACTERS_AND_CLASSES.md` | races, customization, 6 base / 18 advanced / 18 awakened classes, all skills |
| `03_MONSTERS_AND_BOSSES.md` | 40 monsters, 8 dungeon bosses, 8 field bosses, world boss, Spire bosses |
| `04_NPCS_ITEMS_ART.md` | story NPCs, items, sprite & animation spec, UI, audio |
| `06_PHASE_PLAN_DETAILED.md` | the 10-phase build plan (Phase 0–9) with gates and acceptance checklist — replaces Section 7 below |
| `08_ART_ASSET_SPEC.md` | FINAL art spec: characters, layering, directions, animation library, skill FX, summons/pets/mounts, monsters, bosses, environments, lighting, budgets, art tests — wins on art conflicts |
| `07_STANDOUT_FEATURES.md` | 20 required features that make this game better than other web MMORPGs |
| `05_SYSTEMS_FORMULAS_PIPELINE.md` | work rules (PROGRESS.md), art pipeline, all formulas & balance, networking, security/PDPA, ops, tutorial, QA — wins on conflicts |

**First action every session:** read `PROGRESS.md` (create it if missing) and continue from where it left off.

Original game: inspired by cozy dark-fantasy browser MMORPGs (campfire hub, class trees, day/night) but do NOT copy names, story, maps, UI, art or class names from any existing game (including "Night Camp").

Work in phases (Section 7). After each phase the game must build, run, and be playable. Never leave placeholder art in a finished phase. If something is ambiguous, choose what is more fun and more polished, record it in `DESIGN_NOTES.md`, and continue.

---

## 1. Tech stack

- **Client:** TypeScript + Phaser 3 + Vite. HTML/CSS overlay UI. Responsive; mobile touch controls (virtual joystick left, attack + 6 skill buttons + dodge right).
- **Server:** Node.js + TypeScript + Colyseus. One room per map instance (max 40 players per channel, auto-create channels). Server-authoritative.
- **DB:** PostgreSQL + Prisma (SQLite for local dev).
- **Maps:** authored as **Tiled JSON** (`.tmj`) with layers: `ground`, `ground_detail`, `walls`(collision), `objects_below`, `objects_above`(drawn over player), `lights`, `spawns`, `portals`, `npcs`, `gather_nodes`, `event_zones`. Write a generator script in `/tools/mapgen` that produces the maps from the specs in `01_WORLD_AND_MAPS.md`, then hand-polish key maps (hub, every boss arena).
- **Tile size:** 32×32. **Camera zoom:** 2× on desktop, auto on mobile.
- **Auth:** email+password (bcrypt) + guest; JWT.
- **Deploy:** Dockerfile + docker-compose (client/nginx, server, postgres). `npm run dev` runs everything locally. README with deploy steps.
- **Payments:** premium shop exists but real payment **OFF** (`PAYMENTS_ENABLED=false`). No provider keys.
- **Perf:** 60 FPS mid laptop, ≥30 FPS mid phone. Texture atlases, pooling, culling, only sync entities within view radius.
- **i18n:** all text in `/shared/i18n/th.json` and `en.json`; Thai is default.

## 2. Camera, controls, combat feel

- Top-down 3/4 view (characters drawn in side/front 3/4, 4 directions: down, up, left, right — right can be mirrored for left).
- Desktop: WASD move, mouse aim, LMB basic attack, Space dodge-roll, 1–6 skills, Q potion, E interact, R mount, Tab target cycle, Enter chat, I inventory, K skills, C character, M map, G guild, P party, L quest log.
- Combat: real-time action. Basic attack combo (3 hits), dodge roll (0.35s i-frames, stamina cost), skills with cast time / cooldown / mana or class resource, hit-stop (40ms), screen shake on heavy hits, knockback, floating damage numbers (white normal, yellow crit, green heal, purple DoT), telegraphed enemy attacks (red ground decals 0.6–1.2s before impact).
- Status effects: Burn, Freeze, Chill(slow), Poison, Bleed, Stun, Silence, Blind, Shield, Haste, Regen, Darkened (night-only debuff: −vision, −healing received outside lantern light).

## 3. Core loop & day/night

- 1 in-game day = 20 real minutes: Dawn 1m, Day 11m, Dusk 1m, Night 7m. Server-wide clock.
- Night: global darkness overlay with light masks (player personal lantern radius 4 tiles, torches, campfires, glowing monsters). Monsters +25% HP/ATK, +40% EXP, night-only spawns and rare drops. Field bosses and events mainly at night.
- **Lantern Oil:** gathered from Ember Moths, oil shale nodes, monster drops. Donating to the Last Lantern raises **Lantern Level** (server-wide bar). Higher level = bigger safe dome in Hearthhold, shop discounts, +EXP buff for everyone. If oil reaches 0 at night, the Hollows raid Hearthhold (defense event).

## 4. Progression systems

- Level 1–100. Job change at Lv 10 (base already chosen at creation, Lv 10 unlocks skill tree), Advanced at Lv 30, Awakened at Lv 70.
- Stats: STR, AGI, INT, VIT, WIS, LUK (5 points/level, auto-assign toggle, respec item).
- Skill points: 1/level, skills max level 10, ultimate max 5.
- Gear slots: weapon, off-hand, head, body, hands, feet, cloak, necklace, ring×2, lantern charm (special slot: affects night vision & oil gain).
- Rarity: Common (white), Uncommon (green), Rare (blue), Epic (purple), Legendary (orange), Lantern-forged (animated gold).
- Refining +1…+15 (+1–+5 safe, +6–+10 may fail, +11–+15 may drop level; protection scroll item). Visual glow on weapon at +7, +10, +15.
- Sockets 0–3, gems (Ruby ATK, Sapphire MP, Emerald HP, Topaz crit, Onyx def, Moonstone night bonus).
- Life skills (level 1–50 each): Woodcutting, Mining, Fishing, Farming, Cooking, Smithing, Tailoring, Alchemy.
- Social: party (4), guild (50 members, guild level, guild hall decoration, guild bank, weekly guild quest), friends, mail, world/map/party/guild/whisper chat + emotes + profanity filter, trade window with double confirm, player market (Market Board in hub, 5% fee).
- Pets (follow + passive buff) and mounts (+40% speed, unusable in dungeons).
- Achievements, titles, daily login, daily/weekly quests, bounty board, leaderboard (level, Spire floor, guild).

## 5. Server, safety, admin

- Server validates movement speed, cooldowns, range, damage, loot ownership, trades, market.
- Autosave every 60s + on important events. Reconnect within 60s restores position.
- Rate limits on chat/actions. Admin panel (`/admin`, role-protected): player search, ban/mute, give item/gold, spawn monster/event, server announcement, live player count, economy stats.

## 6. Folder structure

```
/client   src/scenes, src/ui, src/entities, src/net, assets/{sprites,tiles,ui,fx,audio,fonts}
/server   src/rooms, src/systems, src/ai, src/db (prisma)
/shared   types, constants, data/{classes,skills,items,monsters,maps,quests,npcs,drops}.json, i18n
/tools    mapgen, atlas-packer, data-validator, balance-sim
README.md  CREDITS.md  DESIGN_NOTES.md  docker-compose.yml
```

All game content (classes, skills, items, monsters, maps, quests, NPC dialogue, drop tables) is **data-driven JSON** validated by schemas; no content hard-coded in logic.

## 7. Phases

Follow `06_PHASE_PLAN_DETAILED.md` exactly (Phase 0 → Phase 9). Phase 0 ends with a stop for owner approval of the art style.

## 8. Definition of Done

- `docker compose up` → register → create character → play Lv 1–100 through all 80 maps, 8 dungeons and Spire floor 100 with no blocking bugs.
- Two browsers can see each other, party, fight, trade, chat, join a guild.
- All 20 features in `07_STANDOUT_FEATURES.md` work.
- Every class/advanced/awakened has every animation listed in `04_NPCS_ITEMS_ART.md` and every skill in `02_CHARACTERS_AND_CLASSES.md` working with its own VFX + SFX + icon.
- Every map in `01_WORLD_AND_MAPS.md` exists with its listed monsters, nodes, NPCs, portals and event.
- No placeholder art, no "TODO", no console errors. Tests for combat math, drops, refine, trade, save/load. Lint passes.
