# LAST LANTERN: ม่านแสงสุดท้าย — FULL CODEX PROMPT (all 9 spec files combined)

This single file contains all spec files 00–08 in order. Where a section says 'see file 0X', it refers to the section with that number below. Save each section as its own file in the repo if you prefer (file names are in the headings).


<!-- ===================== FILE: 00_MAIN_PROMPT.md ===================== -->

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


<!-- ===================== FILE: 01_WORLD_AND_MAPS.md ===================== -->

# 01 — WORLD & MAPS

## Lore summary

The sun went out 300 years ago ("The Dimming / ยุคดับแสง"). A living darkness called **The Veil (ม่านมืด)** swallowed the kingdoms; anything it touches becomes a **Hollow (ร่างกลวง)**. The last survivors carried the final flame of the old Sun Temple inside a giant brass lantern — **The Last Lantern (โคมสุดท้าย)** — and built the camp town **Hearthhold (ป้อมเตาผิง)** around it. The cult **The Unlit (ลัทธิไร้แสง)** wants to extinguish the Lantern so the Veil can complete the "Long Night". Players are **Wicks (ผู้ถือไส้ตะเกียง)**: people who can carry a spark of the Lantern inside themselves and venture into the dark.

Main story goal: recover the 8 **Sun Shards (เศษตะวัน)**, one per biome boss, and reignite the sun at the top of the Hollow Spire.

## Map conventions

- Tile 32×32. Field map sizes: S = 60×45 tiles, M = 90×65, L = 120×90. Boss arenas 40×40.
- Every field map: 2–4 portals (edges/caves), 3–6 monster spawn zones (8–20 monsters total), 6–15 gather nodes, at least 1 lantern post (checkpoint + respawn + light zone, players can light it with 5 oil for a 10-min safe zone), 1 hidden chest, 1 night event zone.
- Each biome has: unique tileset, palette, ambient particles, day music + night music, 1 field boss (spawns at night on the map marked ★), 1 dungeon entrance (map marked ⛩).
- Level brackets shown as Lv.
- Night event types: **Shade Rift** (portal spawns waves for 3 min), **Lost Caravan** (escort NPC to lantern post), **Moth Swarm** (catch Ember Moths for oil), **Unlit Ritual** (stop cultists before timer ends), **Ghost Market** (rare wandering merchant).

---

## HUB — Hearthhold (ป้อมเตาผิง) — L size, safe zone

Circular camp town on a hill, wooden palisade walls, tents + wooden houses, warm orange light, falling ash particles, the giant brass **Last Lantern** in the center plaza (animated flame, light dome radius scales with Lantern Level).

Districts and NPCs (see `04` for NPC details):
- **Lantern Plaza (center):** Last Lantern (donate oil, view Lantern Level), Elder Solenne (main quest), Quest Board, Bounty Board, notice board (events), fountain of warm water, big campfire with log seats (sit = 3× HP/MP regen, players can roast marshmallows emote).
- **Forge Row (east):** Brann the blacksmith (refine, socket, repair), Ivo the weaponsmith (shop), Maren the armorer (shop).
- **Market Lane (south):** Market Board (player market), Pip the general goods merchant (potions, oil, scrolls), Lady Corvina (premium cosmetics shop), Banker Otto (storage).
- **Guild Row (west):** Guild Registrar Hale, guild hall doors (instanced), Job Master Seraphine (class change, respec).
- **Tailor & Wardrobe (north-west):** Mimi the tailor (dye, outfits, wardrobe), mirror (change hairstyle).
- **Farmstead (north-east):** player farm plots (instanced personal 6×6 plot), Granny Fern (farming), Old Rook (fishing pond + fishing NPC), cooking hearth (Chef Basil).
- **Stables (south-east):** Wren (mounts & pets).
- **Watchtower & Gate (south):** Captain Garrick (defense events, combat tutorial), exit portal to Whisperwood.
- **Teleport Lantern Circle:** teleport to any lantern post the player has lit before.

At Lantern Level 0 at night, the **Hearthhold Defense** event triggers: waves attack from the 4 gates.

---

## BIOME 1 — Whisperwood (ป่ากระซิบ) — Lv 1–12

Palette: deep greens, teal shadows, glowing blue mushrooms, fireflies. Ambient: falling leaves. Mechanic: **Whispering trees** — at night some trees are disguised Treelings that wake up when you come close.
Music: soft acoustic guitar + flute (day), music box + low strings (night).

| # | Map (EN / TH) | Lv | Size | Layout & features | Monsters | Nodes | Night event |
|---|---|---|---|---|---|---|---|
| 1-1 | Lantern Gate Path / ทางประตูโคม | 1–2 | S | Dirt road from Hearthhold gate, fences, tutorial signs | Moss Slime, Twig Sprite | Oak, Herb | Moth Swarm |
| 1-2 | Mossy Clearing / ลานมอส | 2–3 | M | Open clearing, fallen logs, small pond | Moss Slime, Burrow Rabbit | Oak, Herb, Fishing spot | Lost Caravan |
| 1-3 | Firefly Creek / ลำธารหิ่งห้อย | 3–4 | M | River cuts map in two, 2 wooden bridges | Burrow Rabbit, Creek Toad | Reed, Fishing spot, Copper | Moth Swarm |
| 1-4 | Old Hunter's Camp / แคมป์นายพรานเก่า | 4–5 | M | Ruined tents, lantern post, NPC Hunter Tobin | Twig Sprite, Thornback Boar | Oak, Herb, Chest | Shade Rift |
| 1-5 | Mushroom Hollow / โพรงเห็ด | 5–6 | M | Giant glowing mushrooms, bounce mushrooms (jump pads) | Spore Cap, Creek Toad | Glowcap, Herb | Ghost Market |
| 1-6 | Thornbramble Maze / เขาวงกตหนาม | 6–8 | L | Hedge maze of thorns, hidden chest at center | Thornback Boar, Spore Cap | Berry bush, Oak | Shade Rift |
| 1-7 | Whispering Grove / ป่าเสียงกระซิบ | 7–9 | L | Dense old trees, fog, disguised Treelings | Treeling, Twig Sprite | Elderwood, Herb | Unlit Ritual |
| 1-8 | Wolfden Ridge / สันเขาถ้ำหมาป่า | 8–10 | M | Rocky slope, caves | Gloam Wolf, Thornback Boar | Copper, Iron | Shade Rift |
| 1-9 | Rootheart Path / ทางสู่รากหัวใจ ⛩ | 9–11 | M | Giant roots, dungeon entrance to **Rootheart Burrow** | Treeling, Gloam Wolf | Elderwood, Glowcap | Lost Caravan |
| 1-10 | Elder Stump / ตอไม้ผู้เฒ่า ★ | 10–12 | L | Huge cut stump arena in center, stone ring | Gloam Wolf, Treeling | Elderwood, Chest | Field boss **Grandmother Bark** |

## BIOME 2 — Ashen Fields (ทุ่งเถ้าถ่าน) — Lv 12–24

Palette: grey ash, burnt orange, dead wheat gold, red embers. Ambient: drifting ash + ember particles. Mechanic: **Ember vents** — stepping on them burns, but they can be used to light lantern posts free.
Music: dusty western strings (day), drums + crackling fire (night).

| # | Map | Lv | Size | Layout & features | Monsters | Nodes | Night event |
|---|---|---|---|---|---|---|---|
| 2-1 | Scorched Road / ถนนไหม้ | 12–13 | M | Burned carts on road, broken fences | Ash Crow, Cinder Rat | Charcoal, Wheat | Lost Caravan |
| 2-2 | Dead Wheat Farms / ไร่ข้าวตาย | 13–14 | L | Fields of dead wheat (hide in tall grass), farmhouses | Scarecrow Hollow, Cinder Rat | Wheat, Herb, Chest | Moth Swarm |
| 2-3 | Windmill Hill / เนินกังหันลม | 14–16 | M | Broken windmill (climbable interior) | Ash Crow, Scarecrow Hollow | Charcoal, Iron | Unlit Ritual |
| 2-4 | Ember Vents / ปล่องถ่านแดง | 15–17 | M | Glowing vents grid, lava cracks | Ember Imp, Cinder Rat | Oil shale, Sulfur | Shade Rift |
| 2-5 | Burnt Village / หมู่บ้านมอดไหม้ | 16–18 | L | Ruined village, NPC Survivor Lina, well | Ashen Villager, Ember Imp | Charcoal, Chest | Lost Caravan |
| 2-6 | Smoldering Orchard / สวนผลไม้คุกรุ่น | 17–19 | M | Burning apple trees | Ash Crow, Ember Imp | Fire apple, Herb | Moth Swarm |
| 2-7 | Cinder Quarry / เหมืองเถ้า | 18–20 | L | Terraced quarry, mine carts | Slag Golem, Cinder Rat | Iron, Coal, Oil shale | Shade Rift |
| 2-8 | Pyre Field / ทุ่งกองฟอน | 19–21 | M | Old funeral pyres, Unlit cult camp | Unlit Acolyte, Ashen Villager | Charcoal | Unlit Ritual |
| 2-9 | Kiln Gate / ประตูเตาเผา ⛩ | 20–22 | M | Giant brick kiln entrance to **The Great Kiln** | Slag Golem, Ember Imp | Coal, Sulfur | Shade Rift |
| 2-10 | Blackened Crossroads / ทางแยกไหม้ดำ ★ | 22–24 | L | Four-way crossroads with dead giant tree | Unlit Acolyte, Slag Golem | Chest | Field boss **The Cinder Shepherd** |

## BIOME 3 — Frostmere (ทะเลสาบน้ำแข็ง) — Lv 24–36

Palette: white, ice blue, pale lavender, aurora green in the sky at night. Ambient: snow. Mechanic: **Frostbite meter** — fills slowly outside lantern/campfire light; full = Chill. Slippery ice floors.
Music: celesta + choir (day), cold wind + solo violin (night).

| # | Map | Lv | Size | Layout & features | Monsters | Nodes | Night event |
|---|---|---|---|---|---|---|---|
| 3-1 | Frozen Pass / ช่องเขาเยือกแข็ง | 24–25 | M | Narrow snowy pass, avalanche traps | Snow Hare, Frost Wisp | Pine, Silver | Lost Caravan |
| 3-2 | Pinewhite Woods / ป่าสนขาว | 25–27 | L | Snowy pine forest, hunter cabin | Snow Hare, Icefang Wolf | Pine, Herb (frostleaf) | Moth Swarm |
| 3-3 | Mirror Lake / ทะเลสาบกระจก | 26–28 | L | Huge frozen lake, ice fishing holes, slippery | Frost Wisp, Lake Seal Hollow | Ice fishing, Crystal ice | Ghost Market |
| 3-4 | Igloo Hamlet / หมู่บ้านอิกลู | 27–29 | M | Friendly village of Snowfolk NPCs, shop | (safe) | Pine | none (safe map) |
| 3-5 | Glacier Steps / บันไดธารน้ำแข็ง | 28–30 | M | Terraced ice cliffs, ice slides | Icefang Wolf, Rime Golem | Silver, Crystal ice | Shade Rift |
| 3-6 | Aurora Plateau / ที่ราบแสงเหนือ | 29–31 | L | Open plateau, aurora sky, standing stones | Aurora Moth, Frost Wisp | Starfrost flower | Moth Swarm |
| 3-7 | Frozen Shipwreck / ซากเรือน้ำแข็ง | 30–32 | M | Ship trapped in ice, explorable deck | Drowned Sailor, Lake Seal Hollow | Chest, Silver | Unlit Ritual |
| 3-8 | Howling Cliffs / หน้าผาหอน | 31–33 | M | Windy cliffs (wind pushes players) | Icefang Wolf, Yeti Cub | Silver, Mithril | Shade Rift |
| 3-9 | Crystal Cave Mouth / ปากถ้ำคริสตัล ⛩ | 32–34 | M | Cave entrance to **Rimeheart Cavern** | Rime Golem, Yeti Cub | Crystal ice, Mithril | Shade Rift |
| 3-10 | Throne of Snow / บัลลังก์หิมะ ★ | 34–36 | L | Ruined ice palace courtyard | Rime Golem, Drowned Sailor | Chest | Field boss **Queen Hailene's Echo** |

## BIOME 4 — Sunken Marsh (บึงจมดิ่ง) — Lv 36–48

Palette: murky green, purple swamp water, yellow bioluminescent flowers. Ambient: rising bubbles, fog. Mechanic: **Deep water** slows movement; **poison mist** zones move with the wind.
Music: banjo + frogs (day), heavy bass + swamp ambience (night).

| # | Map | Lv | Size | Layout & features | Monsters | Nodes | Night event |
|---|---|---|---|---|---|---|---|
| 4-1 | Boardwalk Entry / ทางไม้เข้าบึง | 36–37 | M | Wooden boardwalks over swamp | Bog Frog, Mire Leech | Reed, Swamp herb | Lost Caravan |
| 4-2 | Lily Pad Lake / บึงบัว | 37–39 | L | Giant lily pads as stepping platforms | Bog Frog, Lantern Fish | Lotus, Fishing spot | Moth Swarm |
| 4-3 | Stilt Village / หมู่บ้านเสาสูง | 38–40 | M | Village on stilts, NPC Witch Morra (alchemy) | Mire Leech, Marsh Bandit | Swamp herb, Chest | Unlit Ritual |
| 4-4 | Rotting Grove / ป่าเน่า | 39–41 | L | Dead trees in water, poison mist | Rot Shambler, Spore Cap (marsh var.) | Rotwood, Mushroom | Shade Rift |
| 4-5 | Croc Bayou / ร่องจระเข้ | 40–42 | M | Narrow channels, crocodile ambush spots | Muck Croc, Bog Frog | Fishing spot, Reed | Shade Rift |
| 4-6 | Drowned Temple Yard / ลานวัดจม | 41–43 | L | Half-sunk temple, statues | Drowned Monk, Rot Shambler | Old bronze, Chest | Unlit Ritual |
| 4-7 | Will-o'-Wisp Fen / หนองผีกระสือแสง | 42–44 | M | Wisps lure players to fake paths | Fen Wisp, Muck Croc | Lotus, Moonmoss | Ghost Market |
| 4-8 | Leech King Pools / สระราชาปลิง | 43–45 | M | Many small pools, leech swarms | Mire Leech, Marsh Bandit | Swamp herb | Moth Swarm |
| 4-9 | Sunken Gate / ประตูจม ⛩ | 44–46 | M | Underwater stairs to **The Drowned Cathedral** | Drowned Monk, Fen Wisp | Old bronze, Moonmoss | Shade Rift |
| 4-10 | Mother Bog / บึงแม่ ★ | 46–48 | L | Huge circular bog, islands | Muck Croc, Rot Shambler | Chest | Field boss **Old Mother Mire** |

## BIOME 5 — Copper Canyons (หุบผาทองแดง) — Lv 48–60

Palette: copper orange, rust red, turquoise oxidized metal, brass machinery. Ambient: dust + steam. Mechanic: **Rail carts** (ride for fast travel), **steam geysers** (launch players).
Music: steampunk percussion + harmonica (day), clockwork + low brass (night).

| # | Map | Lv | Size | Layout & features | Monsters | Nodes | Night event |
|---|---|---|---|---|---|---|---|
| 5-1 | Rust Gulch / ร่องสนิม | 48–49 | M | Canyon floor, broken robots | Scrap Beetle, Dust Coyote | Copper, Scrap | Lost Caravan |
| 5-2 | Rail Junction / ชุมทางราง | 49–51 | L | Rail tracks network, ridable carts | Scrap Beetle, Bandit Gunner | Copper, Iron, Scrap | Shade Rift |
| 5-3 | Gearwork Town / เมืองเฟือง | 50–52 | M | Gnome-like Tinker NPC town, shops (safe) | (safe) | — | none |
| 5-4 | Steam Geysers / น้ำพุไอร้อน | 51–53 | M | Geysers launch to high ledges | Steam Wraith, Dust Coyote | Sulfur, Copper | Moth Swarm |
| 5-5 | Canyon Bridges / สะพานหุบเขา | 52–54 | L | Rope bridges between mesas | Canyon Harpy, Bandit Gunner | Iron, Chest | Shade Rift |
| 5-6 | Abandoned Mine / เหมืองร้าง | 53–55 | L | Dark tunnels (needs lantern), minecart puzzles | Tunnel Mole, Scrap Beetle | Gold, Mithril, Oil shale | Unlit Ritual |
| 5-7 | Clocktower Mesa / ผาหอนาฬิกา | 54–56 | M | Giant broken clocktower | Clockwork Sentinel, Canyon Harpy | Scrap, Gear core | Ghost Market |
| 5-8 | Red Dunes / เนินทรายแดง | 55–57 | L | Sand dunes, sandstorm effect | Dune Worm, Dust Coyote | Cactus, Copper | Shade Rift |
| 5-9 | Foundry Gate / ประตูโรงหล่อ ⛩ | 56–58 | M | Entrance to **The Brass Foundry** | Clockwork Sentinel, Tunnel Mole | Gold, Gear core | Shade Rift |
| 5-10 | Copper Colossus Valley / หุบยักษ์ทองแดง ★ | 58–60 | L | Valley with a giant fallen statue | Clockwork Sentinel, Dune Worm | Chest | Field boss **Colossus Unit-0** |

## BIOME 6 — Crystal Hollows (โพรงคริสตัล) — Lv 60–72

Palette: dark navy, glowing pink/cyan/violet crystals. Underground. Ambient: sparkle dust. Mechanic: **Resonating crystals** — hitting them gives temporary buffs or triggers light bridges; total darkness except crystal light (day/night shown via crystal brightness).
Music: glass harmonica + synth pads.

| # | Map | Lv | Size | Layout & features | Monsters | Nodes | Night event |
|---|---|---|---|---|---|---|---|
| 6-1 | Glittering Descent / ทางลงระยิบ | 60–61 | M | Spiral path going down | Crystal Bat, Shard Crab | Quartz, Amethyst | Moth Swarm |
| 6-2 | Geode Gardens / สวนจีโอด | 61–63 | L | Huge open geodes, crystal flowers | Shard Crab, Gem Slime | Amethyst, Crystal flower | Ghost Market |
| 6-3 | Echoing Halls / โถงเสียงก้อง | 62–64 | L | Sound puzzles (ring crystals in order) | Echo Phantom, Crystal Bat | Quartz, Chest | Shade Rift |
| 6-4 | Underground Lake / ทะเลสาบใต้พิภพ | 63–65 | M | Glowing lake, raft crossing | Abyss Eel, Gem Slime | Fishing spot, Pearl | Unlit Ritual |
| 6-5 | Mineral Mines / เหมืองแร่วิเศษ | 64–66 | L | Dwarf-like Delver NPC outpost (safe zone corner) | Tunnel Mole (crystal var.), Shard Crab | Mithril, Adamant | Lost Caravan |
| 6-6 | Prism Bridge / สะพานปริซึม | 65–67 | M | Light-beam bridges via crystals | Prism Sentinel, Echo Phantom | Prism shard | Shade Rift |
| 6-7 | Fungal Depths / ใต้ดินเห็ดยักษ์ | 66–68 | L | Giant glowing fungus forest | Spore Titan, Gem Slime | Glowcap, Moonmoss | Moth Swarm |
| 6-8 | Amethyst Spires / ยอดแหลมอเมทิสต์ | 67–69 | M | Vertical crystal pillars | Crystal Bat, Prism Sentinel | Amethyst, Adamant | Unlit Ritual |
| 6-9 | Heart Vein / เส้นเลือดหัวใจ ⛩ | 68–70 | M | Pulsing red crystal veins, entrance to **The Geode Heart** | Abyss Eel, Spore Titan | Heart crystal | Shade Rift |
| 6-10 | Starfall Chamber / ห้องดาวตก ★ | 70–72 | L | Cavern with a fallen star crater | Prism Sentinel, Echo Phantom | Chest | Field boss **Vespera the Shardmother** |

## BIOME 7 — Ruined Capital "Solara" (นครโซลาร่าที่ล่มสลาย) — Lv 72–86

Palette: faded gold, white marble, purple Veil corruption, broken stained glass. Ambient: drifting purple motes. Mechanic: **Veil corruption zones** — stand inside too long = stacking Darkened; cleansed by lighting the city's great braziers (group objective).
Music: grand orchestral remnants, out-of-tune organ at night.

| # | Map | Lv | Size | Layout & features | Monsters | Nodes | Night event |
|---|---|---|---|---|---|---|---|
| 7-1 | Fallen Gate / ประตูเมืองพัง | 72–73 | M | Collapsed city gate, barricades | Hollow Soldier, Veil Hound | Marble, Iron | Lost Caravan |
| 7-2 | Market Ruins / ซากตลาด | 73–75 | L | Overturned stalls, hidden cellars | Hollow Merchant (mimic), Veil Hound | Chest×2, Silk | Ghost Market |
| 7-3 | Sunken Plaza / ลานจมดิน | 74–76 | L | Plaza collapsed into sinkhole, broken sun statue | Hollow Soldier, Gargoyle | Marble, Gold | Shade Rift |
| 7-4 | Royal Gardens / สวนหลวง | 75–77 | L | Overgrown topiary, fountains, corrupted roses | Thorned Maiden, Gargoyle | Royal rose, Herb | Moth Swarm |
| 7-5 | Cathedral of Dawn / มหาวิหารรุ่งอรุณ | 76–78 | L | Huge cathedral interior, stained glass lighting | Fallen Cleric, Hollow Knight | Holy relic | Unlit Ritual |
| 7-6 | Library of Embers / หอสมุดถ่านไฟ | 77–79 | M | Floating books, bookshelf maze | Living Tome, Fallen Cleric | Ancient page, Chest | Ghost Market |
| 7-7 | Sewers of Solara / ท่อระบายใต้เมือง | 78–80 | L | Dark sewer tunnels, water channels | Rat King's Brood, Veil Slime | Scrap, Oil shale | Shade Rift |
| 7-8 | Clockwork Barracks / ค่ายทหารกลไก | 79–81 | M | Old army barracks, training dummies | Hollow Knight, Clockwork Sentinel Mk-II | Gold, Gear core | Unlit Ritual |
| 7-9 | Palace Steps / บันไดพระราชวัง ⛩ | 80–83 | M | Grand stairs to **The Eclipsed Palace** dungeon | Hollow Knight, Gargoyle | Marble, Holy relic | Shade Rift |
| 7-10 | Sun Temple Ruins / ซากวิหารตะวัน ★ | 83–86 | L | Original home of the Lantern flame | Fallen Cleric, Thorned Maiden | Chest | Field boss **Sir Aldric the Unlit** |

## BIOME 8 — Veil's Edge (ขอบม่านมืด) — Lv 86–100

Palette: near-black purples, inverted colors, white void cracks, floating islands. Ambient: reverse falling particles (float upward). Mechanic: **Permanent night** (the day/night cycle does not reach here); **gravity rifts** and **void floor** that must be lit by placing lantern charges.
Music: distorted choir, reversed piano.

| # | Map | Lv | Size | Layout & features | Monsters | Nodes | Night event (always) |
|---|---|---|---|---|---|---|---|
| 8-1 | Last Light Outpost / ฐานแสงสุดท้าย | 86–87 | M | Final player outpost with NPCs, safe zone + combat edge | Veil Hound (elite), Shade | Void crystal | Shade Rift |
| 8-2 | Shattered Road / ถนนแตกสลาย | 87–89 | L | Road broken into floating chunks | Shade, Void Stalker | Void crystal, Starmetal | Lost Caravan |
| 8-3 | Floating Isles / หมู่เกาะลอยฟ้า | 88–90 | L | Islands linked by grapple points | Void Ray, Shade | Starmetal, Skyfeather | Moth Swarm |
| 8-4 | Inverted Forest / ป่ากลับหัว | 89–91 | L | Trees hanging upside down from sky | Hollow Treant, Void Stalker | Voidwood | Shade Rift |
| 8-5 | Mirror Wastes / ทะเลทรายกระจก | 90–92 | L | Reflective ground, mirror clones of players | Mirror Self (copies player class), Shade | Mirror shard | Unlit Ritual |
| 8-6 | Unlit Cathedral / วิหารไร้แสง | 91–93 | L | Cult headquarters | Unlit High Priest, Unlit Zealot | Chest×2 | Unlit Ritual |
| 8-7 | Gravity Falls / น้ำตกแรงโน้มถ่วงกลับ | 92–94 | M | Waterfalls flowing upward, gravity rifts | Void Ray, Hollow Treant | Starmetal | Shade Rift |
| 8-8 | Memory Fields / ทุ่งความทรงจำ | 93–95 | L | Ghost images of the old world before the Dimming (story map) | Memory Wraith, Shade | Sunflower seed (rare) | Ghost Market |
| 8-9 | Spire Base / ฐานหอคอย ⛩ | 94–97 | M | Base of the **Hollow Spire** + dungeon **The Veil Core** | Void Stalker, Unlit Zealot | Void crystal | Shade Rift |
| 8-10 | Horizon of Night / ขอบฟ้าราตรี ★ | 97–100 | L | Edge of the world, black sun in sky | Memory Wraith, Void Ray | Chest | Field boss **Nyx, Herald of the Veil** |

---

## Dungeons (instanced, party 1–4, 15–25 min, 3 mini-bosses + final boss)

| Dungeon | Biome | Lv | Theme / layout | Final boss |
|---|---|---|---|---|
| Rootheart Burrow / โพรงรากหัวใจ | 1 | 10+ | Tunnels inside a giant tree's roots, root walls that open when lit | **Rootking Gnarl** |
| The Great Kiln / เตาเผายักษ์ | 2 | 22+ | Brick furnace levels, rising lava floor sections | **Forgemother Pyra** |
| Rimeheart Cavern / ถ้ำหัวใจน้ำแข็ง | 3 | 34+ | Ice cave, slide puzzles, frozen adventurers | **Glacius the Frozen Wyrm** |
| The Drowned Cathedral / มหาวิหารจมน้ำ | 4 | 46+ | Flooded church, water level changes | **Bishop Bellow** |
| The Brass Foundry / โรงหล่อทองเหลือง | 5 | 58+ | Conveyor belts, presses, steam pipes | **Overseer K-7** |
| The Geode Heart / หัวใจจีโอด | 6 | 70+ | Crystal maze, light-beam puzzle | **Prismara the Living Gem** |
| The Eclipsed Palace / พระราชวังสุริยคราส | 7 | 83+ | Throne halls, ballroom of ghosts, royal crypt | **King Helion the Eclipsed** |
| The Veil Core / แกนม่านมืด | 8 | 97+ | Abstract void, platforms that vanish | **The Veil Incarnate** |

Each dungeon: Normal + Hard (Hard = +60% stats, better drops, unlocks after clearing Normal). Weekly-reset first-clear bonus.

## Hollow Spire (หอคอยกลวง) — endgame, Lv 60+ to enter

- 100 floors, solo or party. Floor = procedurally assembled from room templates of all 8 biomes (themes rotate every 10 floors in biome order, floors 81–100 mix all + Veil).
- Every 5th floor: elite room. Every 10th floor: boss (see `03`). Floor 100: **The Black Sun**.
- Timer per floor run, weekly leaderboard, checkpoints every 10 floors, unique cosmetic rewards every 10 floors.

## Special instanced maps

- **Guild Hall** (decoratable interior, furniture from crafting).
- **Personal Farm Plot** (6×6 tiles, crops grow in real time, animals: chicken, sheep).
- **Arena (PvP)** — opt-in 1v1 and 3v3, Lv 30+, separate balanced stats, season ranking.


<!-- ===================== FILE: 02_CHARACTERS_AND_CLASSES.md ===================== -->

# 02 — CHARACTERS & CLASSES

## 1. Character creation screen

Full-screen scene: player character stands next to a campfire at night, live preview animating `idle`, buttons to preview `walk`, `attack`, `cast`, `sit`. Rotate preview 4 directions. Random button. Name check (2–16 chars, Thai/English allowed, unique, profanity filter).

Steps: **Race → Body → Face → Hair → Outfit → Class → Name**.

### Races (cosmetic + small passive, any race can be any class)

| Race (EN/TH) | Look | Unique parts | Passive |
|---|---|---|---|
| Human / มนุษย์ | Normal ears | — | +5% EXP |
| Dracari / ดราคาริ (dragon-blooded) | Dragon horns, scaled tail, small wings, clawed hands & feet, slit pupils, scale patches on cheeks/arms | 12 horn styles, 6 wing styles, 6 tail styles, claw on/off | +5% fire/ice resist, +3% ATK |
| Kitsune-kin / จิ้งจอกจิต | Fox ears, 1–3 fluffy tails | 8 ear styles, tail count 1–3, tail tip color | +5% crit, +5% move speed at night |
| Lumen / ลูเมน (light-fae) | Long pointed ears, glowing freckles, small light halo particles | 6 glow patterns, halo on/off | +10% personal light radius, +5% healing |
| Nekoling / เนโกะลิง (cat-folk) | Cat ears, thin tail | 8 ear styles, tail styles | +8% dodge, +10% fishing |
| Stonekin / หินก้อนน้อย (small sturdy folk) | Short stout, earthy skin tones, crystal growths | 6 crystal styles, beard options | +8% HP, +10% mining |

### Customization options (all must be layered sprites aligned on every animation frame)

- Body: type A / type B (same height; Stonekin uses its own stocky body layer, see 08 §2.1), skin tone (12 incl. fantasy blue/grey/lavender).
- Face: 16 eye shapes, 24 eye colors + heterochromia, 10 eyebrows, 10 mouths, blush on/off, face marks (scar, freckles, tattoo, scales).
- Hair: 30 hairstyles (short, long, twin-tails, ponytail, braid, wavy long, messy, bob, hime cut, side-tail, spiky…), 32 colors + gradient (2-color) option, hair highlight.
- Starter outfits: 6 per class (shown below) + 6 neutral; dyeable (2 dye channels).
- Accessories: hats, hair pins, glasses, earrings, eyepatch, masks, scarves.
- Voice set: 4 (affects attack/hurt SFX).

Character art target: chibi pixel art like premium mobile pixel RPGs — head ~45% of height, big shiny eyes with 2 highlights, soft 3-step shading, clean dark outline (not pure black, use dark tint of each color), bouncing hair/tail/wing secondary motion.

---

## 2. Class system overview

- 6 base classes (chosen at creation) → Lv 30 choose 1 of 3 Advanced → Lv 70 that Advanced becomes its Awakened form.
- Each base: 6 skills. Advanced: +6 skills. Awakened: +3 skills + 1 Ultimate. Every class has a passive tree (20 nodes).
- Every class must have: unique weapon sprite set, unique resource bar UI, unique attack animation set, unique starter outfit, 4-directional sprites.
- Skill format below: **Name (TH)** — type — effect. Numbers are starting values (skill Lv 1); scale +10%/level. CD = cooldown.

---

## 3. LANTERNGUARD / ผู้พิทักษ์โคม — Tank

- Weapon: one-handed sword + tower shield with a small lantern hanging on it.
- Starter outfit: steel breastplate over brown tunic, orange cape, lantern-shaped pauldron.
- Resource: **Resolve** (0–100), gained when taking/blocking damage, spent on skills.
- Stats focus: VIT, STR. Basic combo: slash, slash, shield bash.

| Skill | Type | Effect |
|---|---|---|
| Shield Bash (กระแทกโล่) | active | Dash 2 tiles, 120% dmg, stun 1s. CD 8s |
| Lantern Taunt (ยั่วยุแสงโคม) | active | Lantern flares, taunts enemies in 5 tiles for 4s. CD 12s |
| Bulwark (ป้อมปราการ) | toggle | Raise shield: −60% frontal damage, −50% move speed, drains Resolve |
| Ember Cleave (ฟันถ่านไฟ) | active | 180° slash 160% dmg + Burn. 20 Resolve |
| Guardian Light (แสงผู้คุ้มครอง) | active | Shield 15% max HP to self and party in 4 tiles. CD 25s |
| Unbreakable (ไม่มีวันแตกหัก) | passive | +10% max HP, below 30% HP gain 20% damage reduction |

### Advanced (Lv 30)
**Bastion Warden / ผู้คุมปราการ** — pure tank, heavy full plate, giant door-like shield.
- Fortress Stance — become immovable, reflect 20% dmg.
- Chain Pull — hook pulls target to you.
- Iron Wall — place a wall of shield light blocking projectiles 6s.
- Rally Cry — party +15% DEF, +10% ATK 10s.
- Earthshaker — slam, 3-tile AoE stun 1.5s.
- Last Stand — passive: once per 120s survive lethal hit with 1 HP + 3s invulnerable.

**Flame Paladin / อัศวินเปลวศักดิ์สิทธิ์** — off-tank/healer hybrid, white-gold armor, flaming sword.
- Holy Brand — sword ignites, attacks heal party 5% of damage.
- Sunstrike — pillar of fire from sky on target area.
- Consecrate — ground circle: allies regen, enemies Burn.
- Judgment — big single-target 300% + Silence.
- Aegis of Dawn — party immune to Darkened 8s.
- Radiant Heart — passive: +20% healing done, light radius +2.

**Iron Oathkeeper / ผู้รักษาคำสัตย์เหล็ก** — counter-attack tank, dark iron armor, chains.
- Riposte — parry window 0.4s, counter 250%.
- Oath Chains — link to an ally, take 30% of their damage.
- Vengeance — next attack deals bonus = damage taken last 5s.
- Shackle — root enemies in line 2s.
- Iron Rain — hurl 5 shields in a fan.
- Grudge — passive: each hit taken +2% ATK (max 20%).

### Awakened (Lv 70)
- **Bastion Warden → Aegis Colossus / ยักษาโล่ทอง**: Titan Guard (absorb all party damage 3s), Gravity Shield (pull all enemies), Unyielding Aura; **Ultimate: Citadel of the Last Light** — summon a giant lantern fortress for 10s, party inside invulnerable to 80% damage.
- **Flame Paladin → Sunforged Saint / นักบุญหลอมตะวัน**: Solar Wings (fly-dash), Divine Pyre, Rebirth Flame (revive ally); **Ultimate: Second Dawn** — fake sunrise on the map for 8s: allies heal, Hollows take massive damage.
- **Iron Oathkeeper → Chainbound Warlord / ขุนศึกโซ่ตรวน**: Execution Chain, Iron Maiden, Blood Oath; **Ultimate: Thousand Chains** — chains from ground root and crush all enemies in 8 tiles.

---

## 4. EMBERWEAVER / ผู้ถักไฟถ่าน — AoE Mage

- Weapon: wooden staff with a floating ember crystal; spellbook on belt.
- Starter outfit: deep red hooded robe with orange embroidery, ember-shaped hairpin, short cape.
- Resource: **Mana** + **Heat gauge** (0–100; fire spells add Heat; at 100 = Overheat: +30% dmg 5s then cooldown lock 3s).
- Basic combo: 3 small fire bolts.

| Skill | Type | Effect |
|---|---|---|
| Ember Bolt (กระสุนถ่าน) | active | Fast fire projectile 140%, +10 Heat |
| Flame Ring (วงแหวนเปลว) | active | Ring of fire around self 4 tiles, knockback. CD 10s |
| Fire Wall (กำแพงไฟ) | active | Line of fire 6 tiles, 5s, Burn |
| Blink (เคลื่อนวาบ) | active | Teleport 5 tiles. CD 9s |
| Meteor Seed (เมล็ดอุกกาบาต) | active | Delayed 1.2s meteor 3-tile AoE 280%. CD 14s |
| Vent Heat (ระบายความร้อน) | active | Consume all Heat for an explosion scaling with Heat |

### Advanced
**Pyre Sage / ปราชญ์กองฟอน** — max fire, red-black robe, phoenix feathers.
- Inferno — channel flamethrower cone.
- Phoenix Familiar — summon phoenix that shoots fire.
- Combustion — detonate all Burns on enemies.
- Lava Pool — ground lava 6s.
- Heat Mastery — passive Overheat lasts longer.
- Firestorm — rain fire on large area 4s.

**Frost Hymnist / นักขับขานน้ำแข็ง** — ice + control, white-blue robe, ice crystal staff.
- Frost Lance — piercing ice spear + Chill.
- Glacial Prison — freeze target 2.5s.
- Blizzard — big AoE slow + dmg 6s.
- Ice Mirror — decoy clone that taunts.
- Shatter — frozen enemies take 200% bonus.
- Cold Heart — passive Heat gauge becomes **Chill gauge**: at 100 next spell freezes all hit.

**Storm Scholar / นักปราชญ์พายุ** — lightning, scholar coat, floating books, goggles.
- Chain Lightning — bounces 5 targets.
- Static Field — zone that zaps enemies inside.
- Thunderclap — stun nova.
- Ball Lightning — slow orb pulling enemies.
- Overcharge — next 3 spells cast instantly.
- Conduction — passive: crits chain to nearby enemy.

### Awakened
- **Pyre Sage → Phoenix Archon / อาร์คอนนกเพลิง**: Phoenix Form (fly & burn trail), Rebirth (self-revive once), Solar Flare; **Ultimate: Sunfall** — giant meteor that turns the map orange, 1000% AoE.
- **Frost Hymnist → Winter Diva / ราชินีเหมันต์**: Aria of Ice (song buff for party), Frozen Waltz (dash freezing path), Avalanche; **Ultimate: Eternal Winter** — freeze every enemy on screen 3s then shatter.
- **Storm Scholar → Tempest Sovereign / จักรพรรดิพายุ**: Sky Tear, Thunder Dragon, Magnetic Storm; **Ultimate: Judgment of Heaven** — 12 lightning strikes auto-target enemies.

---

## 5. ASHWIND RANGER / พรานลมเถ้า — Ranged DPS

- Weapon: recurve bow with feather charms; quiver on back.
- Starter outfit: green-grey hooded cloak, leather vest, arm guard, scarf blowing in wind.
- Resource: **Focus** (regenerates when not moving, spent by skills). Basic combo: 3 quick arrows, 3rd pierces.

| Skill | Type | Effect |
|---|---|---|
| Power Shot (ยิงทรงพลัง) | charge | Hold up to 1.5s, up to 300% pierce |
| Multishot (ยิงกระจาย) | active | 5 arrows in fan |
| Roll Back (ม้วนถอย) | active | Backflip 4 tiles + 1 shot. CD 8s |
| Ember Arrow (ลูกศรถ่านไฟ) | active | Fire arrow lights the area (night utility) + Burn |
| Hunter's Mark (ตราพราน) | active | Mark target: +20% dmg taken 8s |
| Eagle Eye (ตาเหยี่ยว) | passive | +2 range, +8% crit |

### Advanced
**Hawkeye / ตาเหยี่ยว** — sniper, long coat, hawk companion perched on shoulder.
- Snipe (huge range 400%), Hawk Dive (hawk attack), Piercing Wind (line), Steady Aim (stand still = +crit), Headshot (execute <20% HP), Volley Rain.

**Trapsmith / ช่างกับดัก** — traps & gadgets, goggles, tool belt, crossbow.
- Bear Trap (root), Flame Mine, Net Launcher, Spring Trap (launch enemies), Clockwork Turret, Rig Explosives (detonate all traps).

**Beast Caller / ผู้เรียกสัตว์** — pet master, fur cape, antler headband, spirit wolf companion (permanent pet with own HP).
- Spirit Wolf (summon/command), Pack Howl (summon 2 extra wolves 10s), Owl Scout (reveal area), Bear Roar (taunt via bear spirit), Feral Bond (share buffs with pet), Stampede.

### Awakened
- **Hawkeye → Skypiercer / ผู้เจาะฟ้า**: Wind Wings Jump, Star Arrow, Comet Barrage; **Ultimate: Arrow of the First Dawn** — one arrow crossing the whole screen, 1500%.
- **Trapsmith → Grand Artificer / ปรมาจารย์ช่างกล**: Mech Suit (short), Drone Swarm, Tesla Coil; **Ultimate: Doomsday Workshop** — 6 turrets + mines deploy at once.
- **Beast Caller → Wildheart Sovereign / เจ้าแห่งพงไพร**: Spirit Ride (ride wolf), Primal Fusion (merge with pet, melee form), Call of the Forest; **Ultimate: Great Spirit Beast** — summon giant glowing stag spirit that tramples the area.

---

## 6. DUSKBLADE / ดาบสนธยา — Burst Assassin

- Weapon: twin curved daggers; throwing knives.
- Starter outfit: dark purple short jacket with hood, half-mask scarf, shorts/pants with belts, thigh straps.
- Resource: **Combo Points** (1–5, built by basic attacks, spent by finishers) + Energy.

| Skill | Type | Effect |
|---|---|---|
| Shadow Step (ก้าวเงา) | active | Teleport behind target. CD 7s |
| Twin Fang (เขี้ยวคู่) | builder | 2 fast stabs, +1 CP |
| Throwing Knives (มีดบิน) | active | 3 knives fan, +1 CP |
| Eviscerate (ผ่าเฉือน) | finisher | 100% + 80%/CP |
| Smoke Veil (ม่านควัน) | active | Smoke cloud: invisible 3s. CD 18s |
| Night Predator (นักล่ารัตติกาล) | passive | +15% dmg at night, +10% move speed |

### Advanced
**Shadowstep / ผู้ก้าวเงา** — teleport assassin, black-and-red outfit.
- Shadow Clone, Phantom Rush (dash through 5 enemies), Mark of Death (delayed burst), Vanish, Backstab mastery (passive), Thousand Cuts.

**Venom Dancer / นางรำพิษ** — poison dancer, flowing purple-green dance outfit with veils, curved poison daggers.
- Toxic Waltz (spin AoE poison), Venom Coat, Serpent Strike, Miasma Cloud, Plague Burst (detonate poisons), Graceful Step (passive dodge → poison).

**Moon Reaper / ผู้เก็บเกี่ยวจันทรา** — crescent scythe-daggers, silver hair accessories, moon motifs.
- Crescent Slash (moon-shaped wave), Lunar Leap, Eclipse Mark, Moonlight Veil, Reap (execute + reset CD), Tidal Moon (passive stronger at night).

### Awakened
- **Shadowstep → Nightmare Phantom / ภูตฝันร้าย**: Shadow Realm, Puppet Shadows, Dread Gaze; **Ultimate: Midnight Massacre** — blink to every enemy on screen once.
- **Venom Dancer → Queen of Thorns / ราชินีหนาม**: Rose Garden Dance, Black Lotus, Thorn Whip; **Ultimate: Blooming Death** — giant poison flower blooms, all poisons tick 5× faster.
- **Moon Reaper → Lunar Executioner / เพชฌฆาตจันทรา**: Blood Moon, Moon Gate, Silver Orbit; **Ultimate: Fall of the Moon** — giant crescent moon slams the area.

---

## 7. DAWNKEEPER / ผู้เฝ้ารุ่งอรุณ — Healer / Support

- Weapon: holy bell staff (ringing animation) + incense censer.
- Starter outfit: white and gold priest robe, sun emblem, flower crown or veil.
- Resource: **Mana** + **Dawn charges** (3 orbs that regen; empower heals).

| Skill | Type | Effect |
|---|---|---|
| Sacred Chime (ระฆังศักดิ์สิทธิ์) | active | Heal target ally 20% max HP |
| Halo Bolt (กระสุนรัศมี) | active | Light projectile, heals ally it passes |
| Blessing (พร) | buff | Party +10% ATK/DEF 60s |
| Purify (ชำระ) | active | Remove debuffs incl. Darkened |
| Sanctuary (เขตศักดิ์สิทธิ์) | active | Healing circle 6s. CD 20s |
| Guiding Light (แสงนำทาง) | passive | Party light radius +2, +10% healing received |

### Advanced
**Sunpriest / นักบวชตะวัน** — main healer: Mass Heal, Revive, Sunbeam Link (heal over time), Dawn Shield, Holy Nova, Grace (passive overheal → shield).
**Chime Oracle / ผู้ทำนายกระดิ่ง** — buffer/debuffer with bells floating around: Haste Bell, Silence Toll, Time Chime (reset 1 ally CD), Fate Reading (crit buff), Requiem (enemy weaken), Harmony (passive song buffs stack).
**Lantern Saint / นักบุญโคมไฟ** — light summoner with floating lanterns: Spirit Lanterns (orbiting healers), Lantern Ward (portable light zone), Wisp Guardians, Flame of Hope, Soul Lantern (store HP for later), Beacon (passive lanterns stronger at night).

### Awakened
- **Sunpriest → Seraph of Dawn / เซราฟแห่งรุ่งอรุณ**: Six Wings, Miracle, Divine Intervention; **Ultimate: Morning Star** — full heal + revive whole party + 5s invulnerability.
- **Chime Oracle → Chronobell Seer / ผู้หยั่งรู้ระฆังกาลเวลา**: Rewind (return party HP to 3s ago), Slow Time Field, Prophecy; **Ultimate: Toll of Eternity** — freeze time for enemies 4s.
- **Lantern Saint → Keeper of the Thousand Lights / ผู้รักษาพันแสง**: Lantern Festival, Spirit Procession, Hearthflame; **Ultimate: Sky Lanterns** — hundreds of lanterns rise, healing allies and burning Hollows.

---

## 8. DRAKEBORN / สายเลือดมังกร — Bruiser (dragon fighter)

- Weapon: dragon claws (gauntlets) OR halberd (player chooses weapon style; both have full anims).
- Starter outfit: dragon-scale crop armor with gold trims, wrap skirt/pants, fur collar; class always shows draconic glow on horns/tail (if race is not Dracari, gets ethereal spirit horns + tail).
- Resource: **Dragon Rage** (fills by dealing damage; at 100 can enter Dragon Form for 10s: bigger sprite with wings spread, +40% dmg).

| Skill | Type | Effect |
|---|---|---|
| Claw Rend (กรงเล็บฉีก) | active | 3-hit claw combo, Bleed |
| Tail Sweep (สะบัดหาง) | active | 360° tail spin knockback |
| Dragon Leap (กระโจนมังกร) | active | Jump to location, landing shockwave |
| Breath (ลมหายใจมังกร) | channel | Cone breath (element = chosen Drake Aspect: fire/ice/storm/void) |
| Scale Armor (เกราะเกล็ด) | buff | +30% DEF 8s, reflects 10% |
| Draconic Blood (เลือดมังกร) | passive | Lifesteal 5%, +10% Rage gain |

### Advanced
**Wyrm Knight / อัศวินไวเวิร์น** — halberd lancer, dragon-head helmet, dives from the sky: Sky Dive, Wyrm Lance Thrust, Wing Gust, Dragoon Jump (2-stage), Spear Wall, Wyvern Bond (passive: summon wyvern mount in combat).
**Scale Shaman / หมอผีเกล็ดมังกร** — dragon caster-fighter hybrid with dragon totems and tribal paint: Dragon Totem, Elemental Scales (swap element), Ancestral Roar, Rune Claw, Drake Spirits, Scale Bond (passive party +resist).
**Abyss Drake / มังกรห้วงลึก** — void dragon berserker, black-purple scales, glowing violet eyes: Void Breath, Abyssal Grip, Devour (heal by eating Hollows), Rift Claw, Berserk, Abyss Heart (passive: lower HP = more dmg).

### Awakened
- **Wyrm Knight → Dragonlord / จ้าวแห่งมังกร**: Dragon Rider, Heaven Lance, Royal Wyrm Guard; **Ultimate: Descent of the Elder Dragon** — giant dragon crashes onto the area.
- **Scale Shaman → Primordial Drakemother / มารดามังกรบรรพกาล**: Hatch Drakelings, Primal Elements, Dragon Song; **Ultimate: Elemental Dragon Storm** — 4 elemental dragons sweep across the screen.
- **Abyss Drake → Void Leviathan / เลวีอาธานแห่งความว่าง**: Void Form, Event Horizon, Consume Light; **Ultimate: Abyssal Apocalypse** — black hole pulls and erases enemies.

---

## 9. Class visual requirements summary

For every base class, advanced class and awakened class make a **distinct outfit/silhouette** (armor, colors, weapon upgrade visuals), not just palette swaps. Advanced/Awakened change happens via a short job-change cutscene (light pillar + outfit transform animation + title text).


<!-- ===================== FILE: 03_MONSTERS_AND_BOSSES.md ===================== -->

# 03 — MONSTERS & BOSSES

Rules for all monsters:
- Sprite: 64×64 frames (small) or 96×96 (large), 4 directions (or 2 + mirror), animations: idle 4, move 6, attack 4–6, hit 2, death 6 (+ spawn 4 for night spawns).
- Night variant = darker palette + glowing eyes + purple aura particles (+25% HP/ATK).
- AI types: **Passive** (attacks only if hit), **Aggro** (attacks on sight, radius 5 tiles), **Pack** (calls allies within 8 tiles), **Ranged kiter**, **Ambusher** (hidden until close), **Caster**, **Charger** (telegraphed dash).
- Every attack with damage > 15% player HP must be telegraphed with a red ground decal.
- Drops: gold, materials of that biome, equipment of the biome's level range, card/collection item (1%), Lantern Oil (night only).

## Biome 1 — Whisperwood

| Monster (TH) | Look | AI / attacks | Notable drops |
|---|---|---|---|
| Moss Slime (สไลม์มอส) | Green jelly with moss & tiny flower on top | Passive; bounce hit | Slime gel, Moss |
| Twig Sprite (ภูตกิ่งไม้) | Tiny stick creature with leaf hair | Aggro; throws acorns (ranged) | Twig, Acorn |
| Burrow Rabbit (กระต่ายโพรง) | Chubby rabbit, small horn | Ambusher (pops out of hole); headbutt | Rabbit fur, Carrot |
| Creek Toad (คางคกลำธาร) | Fat blue toad | Tongue pull + leap | Toad skin |
| Thornback Boar (หมูป่าหลังหนาม) | Boar with thorny vines on back | Charger | Boar tusk, Raw meat |
| Spore Cap (เห็ดสปอร์) | Walking mushroom with angry face | Releases poison spore cloud | Glowcap, Spores |
| Treeling (ต้นไม้น้อย) | Small walking tree, glowing eyes in bark | Ambusher at night; root spike line | Elderwood, Sap |
| Gloam Wolf (หมาป่าสนธยา) | Dark grey wolf with teal glowing marks | Pack; bite + howl buff | Wolf pelt, Fang |

**Field boss — Grandmother Bark (ยายเปลือกไม้)**, map 1-10, 192×192 sprite. Ancient tree-woman with lantern-like fruits. 
Phase 1: root spikes in lines, summons Treelings. Phase 2 (<50%): fruits fall as bombs, sweeping branch arm (jump/dodge). Drops: Barkheart Staff, Sapling pet (rare), Sun Shard fragment quest item.

**Dungeon boss — Rootking Gnarl (ราชารากไม้กนาร์ล)**: giant root beast with a glowing heart core. Arena: roots wall closes in. P1 root whip combos; P2 heart exposed, players must light 4 braziers to stun him; P3 enrage, roots erupt across floor in pattern. Drops: Whisperwood set (Rare/Epic), **Sun Shard 1**.

## Biome 2 — Ashen Fields

| Monster | Look | AI / attacks | Drops |
|---|---|---|---|
| Ash Crow (อีกาเถ้า) | Grey crow with ember eyes | Flying, swoop dive | Ash feather |
| Cinder Rat (หนูถ่าน) | Rat with glowing ember back | Pack; bite, fire trail | Rat tail, Charcoal |
| Scarecrow Hollow (หุ่นไล่กากลวง) | Living scarecrow, pumpkin-lantern head | Ambusher in fields; scythe sweep | Straw, Pumpkin |
| Ember Imp (อิมพ์ถ่านแดง) | Small red imp with flame tail | Caster; fireball, teleports | Imp horn, Ember core |
| Ashen Villager (ชาวบ้านเถ้า) | Hollow human silhouette, grey with cracks | Slow aggro, grab | Old coin, Cloth |
| Slag Golem (โกเล็มตะกรัน) | Rock golem with molten cracks | Slow; ground slam AoE | Iron, Slag core |
| Unlit Acolyte (สาวกไร้แสง) | Hooded cultist with black candle | Caster; darkness orb, heals allies | Black candle, Cult page |

**Field boss — The Cinder Shepherd (คนเลี้ยงแกะเถ้าถ่าน)**: tall thin figure with burning crook staff leading flaming sheep. Sheep charge in lines; staff spin; P2 sets the field on fire (safe spots shift).
**Dungeon boss — Forgemother Pyra (มารดาเตาหลอมไพร่า)**: 4-armed molten woman at a giant anvil. Hammer slams leave lava pools; bellows wind push; P2 floor becomes lava except moving platforms. **Sun Shard 2**.

## Biome 3 — Frostmere

| Monster | Look | AI / attacks | Drops |
|---|---|---|---|
| Snow Hare (กระต่ายหิมะ) | White fluffy hare | Passive, fast | White fur |
| Frost Wisp (ภูตเยือกแข็ง) | Floating ice spirit | Ranged ice shards, Chill | Frost essence |
| Icefang Wolf (หมาป่าเขี้ยวน้ำแข็ง) | White wolf, ice crystal mane | Pack; freezing bite | Ice fang |
| Lake Seal Hollow (แมวน้ำกลวง) | Seal with hollow eyes | Slides on ice, bodyslam | Blubber, Fish |
| Rime Golem (โกเล็มน้ำค้างแข็ง) | Ice block golem | Ice pillar AoE | Crystal ice |
| Aurora Moth (ผีเสื้อแสงเหนือ) | Big moth with aurora wings | Passive, drops Lantern Oil ×3 at night | Aurora dust |
| Drowned Sailor (กะลาสีจมน้ำ) | Frozen skeleton sailor with anchor | Anchor throw & pull | Old rope, Chest key |
| Yeti Cub (ลูกเยติ) | Small cute angry yeti | Snowball throw, roll attack | Yeti fur |

**Field boss — Queen Hailene's Echo (เงาราชินีเฮเลน)**: ghostly ice queen. Ice mirrors spawn clones (hit the real one), hail rain, freezing waltz dash.
**Dungeon boss — Glacius the Frozen Wyrm (กลาเซียส มังกรน้ำแข็ง)**: ice dragon. Ice breath cone, tail swipe, P2 flies and freezes floor (slippery) while dropping icicles; P3 shards orbit. **Sun Shard 3**.

## Biome 4 — Sunken Marsh

| Monster | Look | AI / attacks | Drops |
|---|---|---|---|
| Bog Frog (กบบึง) | Purple frog with yellow spots | Poison spit | Frog leg |
| Mire Leech (ปลิงโคลน) | Fat black leech | Latch on (drain HP until dodge) | Leech oil |
| Lantern Fish (ปลาตะเกียง) | Anglerfish with glowing lure, walks on fins | Lure stuns if looked at too long | Lure light (oil) |
| Marsh Bandit (โจรบึง) | Human bandit with crossbow, rain cloak | Ranged kiter, throws nets | Gold, Bandit badge |
| Rot Shambler (ซากเน่าเดิน) | Swamp zombie with plants growing | Slow, vomit poison | Rotwood |
| Muck Croc (จระเข้โคลน) | Mossy crocodile | Ambusher in water; death roll | Croc hide |
| Drowned Monk (พระจมน้ำ) | Robed hollow monk with prayer beads, dripping water | Caster; water orbs, silence | Old bronze, Prayer beads |
| Fen Wisp (ผีไฟหนอง) | Green will-o'-wisp | Lures, explodes | Wisp light |

**Field boss — Old Mother Mire (แม่บึงเฒ่า)**: giant witch-toad with a hut on her back. Tongue grabs, spawns tadpoles, poison rain, P2 sinks and resurfaces at random islands.
**Dungeon boss — Bishop Bellow (บิชอปเบลโลว์)**: bloated drowned bishop with giant bell. Bell toll shockwaves (rings), water level rise/fall, summons drowned choir. **Sun Shard 4**.

## Biome 5 — Copper Canyons

| Monster | Look | AI / attacks | Drops |
|---|---|---|---|
| Scrap Beetle (ด้วงเศษเหล็ก) | Metal beetle with copper shell | Roll charge | Scrap, Copper |
| Dust Coyote (หมาป่าฝุ่น) | Thin coyote, bandana | Pack, hit-and-run | Coyote pelt |
| Bandit Gunner (โจรปืน) | Cowboy-style bandit with musket | Ranged, grenade | Gunpowder, Gold |
| Steam Wraith (ภูตไอน้ำ) | Ghost made of steam | Steam burst, invisible in geysers | Steam core |
| Canyon Harpy (ฮาร์ปี้หุบเขา) | Bird-woman with copper feathers | Flying dive, feather barrage | Harpy feather |
| Tunnel Mole (ตุ่นอุโมงค์) | Giant mole with miner helmet | Burrow ambush | Mithril, Mole claw |
| Clockwork Sentinel (ทหารกลไก) | Brass robot knight with key in back | Shield block, laser | Gear core, Brass |
| Dune Worm (หนอนเนินทราย) | Huge sand worm | Emerges under player (telegraph), swallow | Worm tooth |

**Field boss — Colossus Unit-0 (ยักษ์กลไกยูนิต-0)**: giant brass golem waking up. Rocket fists, laser sweep, P2 weak core opens on back (climb via steam geyser).
**Dungeon boss — Overseer K-7 (ผู้คุมงาน K-7)**: spider-legged factory robot. Conveyor belts move players, crusher presses, summons drones; P3 overheat — vent steam to damage it. **Sun Shard 5**.

## Biome 6 — Crystal Hollows

| Monster | Look | AI / attacks | Drops |
|---|---|---|---|
| Crystal Bat (ค้างคาวคริสตัล) | Bat with gem wings | Flying, sonic screech (blind) | Quartz |
| Shard Crab (ปูเศษผลึก) | Crab with crystal shell | Block front, claw snap | Amethyst |
| Gem Slime (สไลม์อัญมณี) | Translucent slime with gems inside | Splits on death | Random gem |
| Echo Phantom (ภูตเสียงสะท้อน) | Ghost with tuning-fork shape | Sound waves, teleports | Echo essence |
| Abyss Eel (ปลาไหลห้วงลึก) | Glowing eel in lake | Shocks from water | Pearl, Eel skin |
| Prism Sentinel (ผู้พิทักษ์ปริซึม) | Floating crystal guardian | Beam that refracts | Prism shard |
| Spore Titan (ยักษ์สปอร์) | Giant fungal brute | Slam, spore explosion | Glowcap, Titan spore |

**Field boss — Vespera the Shardmother (เวสเปอร่า มารดาผลึก)**: crystal spider queen. Crystal webs, eggs hatch Crystal Bats, light-beam rotation (hide behind pillars).
**Dungeon boss — Prismara the Living Gem (พริสมาร่า อัญมณีมีชีวิต)**: shapeshifting gem with 4 color forms (red fire, blue ice, green poison, yellow lightning); players must reflect beams with mirrors to break each form. **Sun Shard 6**.

## Biome 7 — Ruined Capital Solara

| Monster | Look | AI / attacks | Drops |
|---|---|---|---|
| Hollow Soldier (ทหารกลวง) | Hollow armor with spear, purple glow inside | Spear thrust, formation | Marble, Iron |
| Veil Hound (สุนัขม่านมืด) | Shadow dog, purple flame | Pack, phase dash | Veil essence |
| Hollow Merchant (พ่อค้ากลวง) | Looks like merchant stall (mimic) | Ambusher; bites | Gold ×3, Chest loot |
| Gargoyle (การ์กอยล์) | Stone gargoyle | Stone form (invulnerable) → dive | Stone heart |
| Thorned Maiden (หญิงสาวกุหลาบหนาม) | Elegant hollow lady in rose dress | Thorn whip, rose petals AoE | Royal rose, Silk |
| Fallen Cleric (นักบวชตกสวรรค์) | Priest with broken halo | Dark heal enemies, curse | Holy relic |
| Hollow Knight (อัศวินกลวง) | Large plate armor, greatsword | Combo slashes, parry | Hollow steel |
| Living Tome (ตำรามีชีวิต) | Flying book with teeth | Casts random elemental spells | Ancient page |
| Rat King's Brood (ฝูงหนูราชา) | Swarm of rats | Swarm AoE | Rat tail |
| Veil Slime (สไลม์ม่านมืด) | Black-purple slime | Corruption puddles | Veil gel |
| Clockwork Sentinel Mk-II | Upgraded silver/gold sentinel | Laser + shield bash | Gear core+ |

**Field boss — Sir Aldric the Unlit (เซอร์อัลดริก ผู้ไร้แสง)**: fallen royal knight, former Lantern guardian, black flame sword. Duel-style boss, story cutscene; P2 summons Hollow Knights, P3 darkness covers arena (only player light).
**Dungeon boss — King Helion the Eclipsed (ราชาเฮลิออน ผู้ถูกบดบัง)**: king with eclipse crown on throne. Sun/Moon phases alternate (light vs dark mechanics: stand in light during dark phase), solar sword rain, royal guard summon. **Sun Shard 7**.

## Biome 8 — Veil's Edge

| Monster | Look | AI / attacks | Drops |
|---|---|---|---|
| Shade (เงา) | Humanoid shadow with white eyes | Melee, drains light radius | Void crystal |
| Void Stalker (นักล่าความว่าง) | Long-limbed shadow beast | Invisible ambusher | Void claw |
| Void Ray (ปลากระเบนความว่าง) | Flying manta of stars | Dive, star bombs | Skyfeather, Starmetal |
| Hollow Treant (ต้นไม้กลวงยักษ์) | Inverted dead tree giant | Root cage | Voidwood |
| Mirror Self (ตัวตนกระจก) | Copy of the player (same class/outfit, inverted colors) | Uses player's own skills | Mirror shard |
| Unlit Zealot (นักบวชคลั่งไร้แสง) | Masked cultist warrior | Self-sacrifice explosion | Cult relic |
| Unlit High Priest (มหาปุโรหิตไร้แสง) | Tall priest with black-sun staff | Elite caster, summons Shades | Black sun sigil |
| Memory Wraith (วิญญาณความทรงจำ) | Ghost of old-world citizens (sepia colored) | Sad wail (silence), phase | Memory fragment |

**Field boss — Nyx, Herald of the Veil (นิกซ์ ผู้ประกาศม่านมืด)**: winged dark angel. Wing feather storms, black sun orbs, P2 gravity flip. Story: reveals the Unlit leader.
**Dungeon boss — The Veil Incarnate (ม่านมืดจุติ)**: huge abstract mass of darkness with many eyes. Platforms vanish, players must carry lantern orbs to keep platforms lit; P3 eats light: whole party shares a single light. **Sun Shard 8**.

## World boss — The Hollow Leviathan (เลวีอาธานกลวง)

Every 3rd in-game night, appears in a random biome's ★ map. Giant skeletal whale swimming through the air of darkness. Up to 40 players. Mechanics: tail slam lines, darkness waves (stand near lit lantern posts), weak-point spines on its back. Server-wide announcement, damage leaderboard, everyone who participated ≥2% gets loot.

## Hollow Spire bosses (every 10 floors)

| Floor | Boss | Notes |
|---|---|---|
| 10 | Grandmother Bark (Spire version) | Remixed mechanics |
| 20 | Forgemother Pyra (Spire) | + lava waves |
| 30 | Glacius (Spire) | + permanent slippery floor |
| 40 | Bishop Bellow (Spire) | + double bells |
| 50 | **The Twin Wardens (แฝดผู้คุมหอ)** | Original: light twin + dark twin, must kill within 5s of each other |
| 60 | Overseer K-7 (Spire) | |
| 70 | Prismara (Spire) | |
| 80 | King Helion (Spire) | |
| 90 | **Mirror of You (กระจกแห่งตัวเจ้า)** | Copies the whole party |
| 100 | **The Black Sun (ตะวันดำ)** | Final boss: the dead sun corrupted by the Veil. 4 phases: (1) solar flares, (2) eclipse darkness, (3) the 8 Sun Shards orbit — players must re-light them, (4) reignition — sun turns gold. Victory cutscene: dawn returns over Hearthhold. Unlocks title "ผู้จุดตะวัน / Sunkindler" and server-wide day for 1 hour. |


<!-- ===================== FILE: 04_NPCS_ITEMS_ART.md ===================== -->

# 04 — NPCS, ITEMS, ART, UI, AUDIO

## 1. Story & key NPCs (each needs portrait 256×256 for dialogue + in-world sprite with idle/talk anims)

| NPC (TH) | Role | Look | Personality |
|---|---|---|---|
| Elder Solenne (ผู้เฒ่าโซเลนน์) | Keeper of the Lantern, main quest giver | Old woman, long white braided hair, lantern staff, gold-orange robes | Warm, wise, hides that she is the last Sun Temple priestess |
| Captain Garrick (กัปตันแกร์ริก) | Guard captain, combat tutorial | Big man, eyepatch, scarred armor, orange cloak | Gruff but kind, loud laugh |
| Seraphine (เซราฟีน) | Job Master | Elegant woman, silver hair, robe with 6 class emblems | Calm, mysterious |
| Brann (แบรนน์) | Blacksmith (refine) | Stonekin, huge beard, soot, hammer | Grumpy perfectionist |
| Pip (พิพ) | General merchant | Small Nekoling boy with big backpack | Energetic, sells "everything" |
| Mimi (มิมิ) | Tailor / wardrobe | Kitsune-kin girl, measuring tape scarf, pins in hair | Fashion-obsessed |
| Granny Fern (ยายเฟิร์น) | Farming | Tiny old Lumen, straw hat | Sweet, gives snacks |
| Old Rook (ตาร็อค) | Fishing | Old man with pipe and fishing hat | Tells tall tales |
| Chef Basil (เชฟบาซิล) | Cooking | Round cheerful chef | Loves spicy food |
| Wren (เรน) | Stables / pets | Tomboy girl with bird on head | Talks to animals |
| Lady Corvina (เลดี้คอร์วีน่า) | Premium cosmetics | Gothic lady with crow feathers | Dramatic, theatrical |
| Banker Otto (นายธนาคารอ็อตโต้) | Storage | Monocle, tidy suit | Counts everything |
| Hale (เฮล) | Guild registrar | Young clerk with glasses, stacks of papers | Nervous |
| **Ember (เอมเบอร์)** | Companion sidekick through main story | Small floating flame spirit with cute face | Cheerful, guides tutorial, comments on story |
| **Kael (เคล)** | Rival Wick, recurring | Young swordsman, black hair, red scarf, Duskblade | Cocky rival → becomes ally in Biome 5 |
| **Lyra Ashveil (ไลร่า แอชเวล)** | Leader of the Unlit (revealed Biome 8) | Former Sun Temple priestess, black veil, white hair, black-sun staff | Believes the Long Night ends suffering — tragic villain; Solenne's sister |

Biome local NPCs: Hunter Tobin (1-4), Survivor Lina (2-5), Snowfolk Chief Ulla (3-4), Witch Morra (4-3), Tinker Gizmo (5-3), Delver Thorin (6-5), Ghost Librarian Ophel (7-6), Outpost Commander Vale (8-1).

## 2. Main story (60 quests, 8 chapters)

Each chapter = 7–8 quests: arrive at biome → help local NPC → investigate Unlit activity → night event quest → field boss → dungeon → Sun Shard cutscene returning to Hearthhold (Lantern Level jumps, new hub decorations).
- Ch1 Whisperwood: Ember joins, Rootking Gnarl.
- Ch2 Ashen Fields: meet Kael; Unlit burned the village.
- Ch3 Frostmere: echo of Queen Hailene reveals old kingdom history.
- Ch4 Sunken Marsh: Drowned Cathedral relates to Sun Temple.
- Ch5 Copper Canyons: Kael becomes ally; Colossus built to carry the sun.
- Ch6 Crystal Hollows: learn Sun Shards are pieces of the sun.
- Ch7 Solara: Sir Aldric's fall; Elder Solenne's secret.
- Ch8 Veil's Edge: Lyra revealed; Veil Core; climb Spire to the Black Sun.
All dialogue written in Thai (with English translation file). Use short lines, emotion portraits (normal/happy/sad/angry/surprised).

## 3. Items

- Weapon types (25): sword, shield, greatsword, mace, staff, wand, spellbook, orb, bow, crossbow, throwing knives, dagger, twin daggers, scythe-dagger, bell staff, censer, holy tome, claws, halberd, spear, gauntlets, fishing rod, pickaxe, axe, sickle.
- Each biome: 1 armor set per class archetype (6 sets × 8 biomes = 48 sets) with set bonuses; dungeon sets (Epic) and boss Legendary weapons with unique effects (e.g. Barkheart Staff: summons root on crit).
- Consumables: HP/MP potions (5 tiers), Lantern Oil, Torch (temporary light), Teleport Scroll, Revive Feather, food buffs (20 recipes), elixirs (alchemy, 15 recipes).
- Materials per biome from node/drop tables in `01`/`03`.
- Generate ≥1,000 items from data tables + name/affix generator; every item has an icon (32×32) — icons can be composed from base shapes + palette per rarity/biome, but must look hand-pixeled.

## 4. Sprite & animation spec (most important for visual quality)

> The complete and final art spec is `08_ART_ASSET_SPEC.md` (body animation library, layering, directions, FX, monsters, bosses, environments, budgets). The table below is a summary; 08 wins on any difference.

### Player characters
- Frame 128×128, transparent PNG, feet baseline at y=112 in every frame, character centered.
- 4 directions: down, up, right (left = mirror). Each direction has the full set:

| Animation | Frames | FPS | Notes |
|---|---|---|---|
| idle | 4 | 6 | breathing, hair/tail/wings sway |
| walk | 6 | 10 | |
| run | 6 | 12 | |
| jump/dodge-roll | 4 | 14 | + dust puff |
| attack_1/2/3 | 4 each | 14 | per weapon type |
| cast | 6 | 12 | magic circle under feet |
| skill_special | 6 | 12 | per class |
| hit | 2 | 10 | white flash |
| death | 5 | 8 | |
| sit (campfire) | 3 | 4 | last frame eyes closed, loop breathing |
| gather (chop/mine/fish/farm) | 4 each | 8 | |
| emote (wave, cheer, dance, cry, sleep, laugh) | 4–8 | 8 | |
| mount idle/run | 4/6 | 8/12 | |

- Layered rendering order: back accessories (wings, tails back, cape back) → body → legs/shoes → outfit bottom → outfit top → arms → weapon → head → face (eyes/mouth) → hair back/front → ears/horns → hat/accessory → front effects.
- Every layer exported per animation frame with the exact same canvas so layers align perfectly. Write a `/tools/atlas-packer` that packs layers into atlases + JSON.
- Style: chibi (2.2 heads tall), big glossy eyes (2 highlights), 3-tone cel shading, light source top-left, colored dark outline, rim light at night from lantern (orange) and moon (blue).

### Monsters & bosses
See `03`. 64/96 px monsters, 192–256 px bosses, each with telegraph-friendly wind-up frames.

### Effects
Separate sheets 64–256 px: slashes (per element), projectiles, explosions, magic circles (fire/ice/storm/holy/void/nature), heal sparkles, shields, buffs auras, level-up pillar, job-change pillar, footstep dust, water splash, snow puff, lantern glow sprites, damage number font (bitmap).

### Environment
- 8 biome tilesets (32×32) with autotile terrain (Tiled wangsets): ground, path, water edge, cliffs, walls; 60+ decor props per biome; animated tiles (water, lava, grass sway, torches, crystals).
- Parallax/background layers for each biome's sky (day/night variants), fog overlay.
- Hub buildings drawn as large hand-made props.

## 5. UI

- Style: dark wood + brass frames, parchment panels, orange lantern glow accents; Thai font: Noto Sans Thai or a commercial-OK Thai pixel font (fallback). UI scale setting.
- HUD: HP/MP/resource bars with portrait (top-left), minimap (top-right) with day/night clock + Lantern Level, skill bar (bottom), quest tracker (right), chat (bottom-left), party frames.
- Windows: inventory (grid, tabs, sort), equipment paper-doll, stats, skill tree (visual node tree per class), quest log, world map (click to view biomes + lit lantern posts), guild, friends, mail, market, refine (animation + sound + success/fail effect), wardrobe, settings, achievements.
- Dialogue box with portrait, typewriter text, choices.
- Loading screen with art + tips (Thai).
- Title screen: animated Hearthhold at night, Lantern glowing, logo "LAST LANTERN: ม่านแสงสุดท้าย".

## 6. Audio

- Music (loopable OGG): title, Hearthhold day/night, each biome day/night (16 tracks), dungeon, boss, final boss, victory, Spire.
- SFX: UI clicks, footsteps per surface, every skill, hits per material, monster voices, ambient per biome, lantern crackle, refine success/fail, level up, job change fanfare.
- Generate procedurally or use CC0 sources; list every file and license in `CREDITS.md`.


<!-- ===================== FILE: 05_SYSTEMS_FORMULAS_PIPELINE.md ===================== -->

# 05 — FORMULAS, ART PIPELINE, NETWORK, OPS, LEGAL, QA, WORKFLOW

This file fills gaps in 00–04. If anything conflicts, this file wins.

---

## A. Working rules for Codex (multi-session)

1. Keep `PROGRESS.md` at repo root: current phase, checklist of every item in the phase (✅/⬜), known bugs, next steps. Update it at the end of every session. At the start of every session, read `PROGRESS.md` first.
2. Keep `ASSET_MANIFEST.md`: every sprite sheet / tileset / sound, its status (planned / draft / final), file path.
3. Never delete or rewrite working systems without reason; commit in small steps with clear messages.
4. At the end of each phase produce `PHASE_X_REPORT.md`: what was built, screenshots (save to `/docs/screenshots`), how to test, what is left.
5. If a task is too large for one session, finish a smaller complete slice rather than leaving broken half-work.

## B. Art production pipeline (visual consistency)

1. **Style bible first** (`/docs/art/STYLE_BIBLE.md` + images): palette files (`.gpl` / `.hex`) per biome and per class, outline rules, shading rules, proportion guide (head 45%, 2.2 heads tall), eye template, light direction top-left.
2. **Master base body**: create one base body (type A and type B) with all animations × 4 directions first. All outfits, hair, races parts are drawn **on top of this base** using the same frame grid. Do not start outfits until the base is approved.
3. **Reference sheet per class** (front/side/back + weapon) before animating.
4. **Turnaround & approval checkpoint**: after the base body + 1 full class (Lanternguard) are done, stop and show a screenshot sheet in `PHASE_1_REPORT.md` for approval of the look.
5. Layer alignment test: `/tools/layer-check` renders every outfit/hair/race part on the base body for every frame and fails if any pixel misaligns at anchor points (head, hands, feet).
6. Pixel rules: no anti-aliased blurry edges, no mixed pixel sizes, nearest-neighbor scaling only, no gradients except FX.
7. If image generation tools are used, output must be cleaned to the palette and the pixel grid (quantize + manual fix), then pass the same consistency checks. Do not ship inconsistent AI-looking sprites.
8. Asset counts: see `08_ART_ASSET_SPEC.md` §14 (216 skills with icon + FX, ≈65 monsters, 21 bosses, ~600 props, etc.).

## C. Formulas (put all constants in `/shared/data/balance.json`)

- **EXP to next level:** `floor(50 * L^2.2 + 100*L)`. Monster EXP: `round(8 * Lm^1.6)`; −10% per level the player is above the monster (min 10%), +5% per level below (max +25%).
- **Target pacing:** Lv 30 ≈ 6 h, Lv 70 ≈ 40 h, Lv 100 ≈ 120 h of play. `/tools/balance-sim` must verify this.
- **Stats → derived:**
  - MaxHP = 100 + VIT×12 + L×15 (+ class modifier: tank ×1.3, healer ×0.9, mage ×0.85)
  - MaxMP = 50 + WIS×8 + INT×3 + L×5
  - ATK (physical) = STR×2 + weaponATK; MATK = INT×2.2 + weaponMATK
  - DEF = VIT×1.2 + armorDEF; MDEF = WIS×1.2 + armorMDEF
  - Crit% = 5 + LUK×0.3 + AGI×0.1 (cap 75%); CritDmg = 150% + LUK×0.5%
  - Attack speed / cast speed = 1 + AGI×0.004 (cap 2.0)
  - Dodge% = AGI×0.15 (cap 40%)
- **Damage:** `dmg = ATK × skill% × (1 + bonus%) × (100 / (100 + DEF_after_pen)) × crit × element × random(0.95–1.05)`; minimum 1. Element chart: Fire > Ice > Storm > Fire; Holy ⇄ Void (both ×1.5 vs each other); Nature (poison, roots, beasts) neutral. Cross-element party reactions: see 07 §2.
- **Healing:** `heal = MATK × skill% × (1 + healBonus%)`, −50% while Darkened outside light.
- **Monster stats:** HP = `40 × Lm^1.45`, ATK = `6 × Lm^1.25`; elite ×3 HP; field boss ×40 HP; dungeon boss ×60 HP (scaled +60% per extra party member).
- **Drop rates:** normal equipment 4%, Rare 0.8%, Epic 0.1% (bosses: guaranteed Rare, Epic 25%, Legendary 2%). Party loot: round-robin for equipment, personal loot for materials. Pity counter for Legendary on dungeon bosses (guaranteed after 40 clears).
- **Refine success:** +1~+5 100%, +6 90%, +7 80%, +8 70%, +9 60%, +10 50%, +11 40%, +12 30%, +13 20%, +14 12%, +15 6%. Each refine +5% of base weapon ATK (+10% from +11).
- **Party EXP:** shared within 20 tiles; bonus +10% per member; split evenly if level gap ≤ 10.
- **Death penalty:** lose 1% of current-level EXP (no level-down, none below Lv 10), respawn at last lit lantern post or Hearthhold, 3s spawn protection. Gear never drops on death.
- **Lantern Level:** 0–10. Each level needs `5,000 × (level+1)` oil (scale by online players). Burns 2% of current oil per in-game night. Level buffs: +2% EXP per level, shop −1% per level, dome radius +2 tiles per level.
- **Inventory:** 40 slots start, expandable to 120 (gold + achievements, not only premium). Storage 60 → 200.
- **Gold sinks:** refining, repairs, teleports, market fee, guild upgrades, housing furniture, dye.
- **Stamina:** 100, dodge costs 25, regen 20/s after 0.5s.

## D. Networking details

- Server tick 20 Hz; client renders at 60 FPS with interpolation (100 ms buffer) for other entities; local player client-side prediction + server reconciliation.
- Hit detection on server using hitboxes defined in data (per animation frame "active frames").
- Interest management: only send entities within 20 tiles. Delta-compressed state (Colyseus schema).
- Target: 200 concurrent players on one server, 40 per map channel; horizontal scaling via Redis presence (Colyseus `RedisPresence` + `RedisDriver`) documented for later.
- Handle disconnect/reconnect, AFK kick after 30 min in hub, duplicate login (kick old session).
- Load test script with headless bots (`/tools/loadtest`) simulating 200 players moving/fighting/chatting.

## E. Accounts, security, legal (Thailand + global)

- Email verification, password reset by email (SMTP configurable via env; dev uses console log), guest → upgrade to full account without losing progress.
- Optional login with Google later (leave hooks, disabled).
- Passwords bcrypt cost 12; JWT short-lived + refresh token; HTTPS only in production; CSRF/XSS protection; input validation on every message; SQL via Prisma only.
- **Privacy Policy + Terms of Service pages (Thai + English)** compatible with Thailand PDPA: what data is collected, account deletion button (deletes all personal data), data export request.
- Chat report button + block player; moderation log.
- Age notice: in-game purchases (when enabled later) require parent consent if under 20 (Thai legal age) — just show the notice for now.
- No pay-to-win: premium shop sells only cosmetics, pets (cosmetic), extra character slots, convenience (storage). No stats, no refine boosts for real money. Gacha boxes NOT used (drop rates rules differ by country).
- Bot/cheat detection: flag impossible input rates, server-side movement checks, automatic temporary kick + admin log.

## F. Operations

- Environment config via `.env` (example file provided, no secrets committed).
- Structured logs (pino), error tracking hook (Sentry DSN optional), `/health` endpoint.
- Daily automatic DB backup script + restore guide.
- Version number shown on title screen; client auto-detects new version and asks to reload.
- Maintenance mode flag with in-game countdown message.
- Hosting guide in README: one VPS (4 vCPU / 8 GB) with docker-compose + Caddy/Nginx HTTPS; CDN for static assets.

## G. Client details

- Supported browsers: latest Chrome, Edge, Safari (macOS + iOS), Firefox; Android Chrome.
- Mobile: landscape lock prompt, PWA (installable, offline title screen only), safe-area insets, auto-quality.
- Asset loading: preload hub + current biome only; lazy-load other biomes; loading progress bar.
- Graphics settings: low (no lighting masks/particles reduced), medium, high.
- Accessibility: UI scale, colorblind-safe damage colors option, screen shake toggle, flash reduction, subtitles for cutscenes, remappable keys, gamepad support (Xbox/PS layout).
- Saves of UI layout and keybinds per account.

## H. New player experience (first 15 minutes)

1. Title → create account or Play as Guest.
2. Character creation (Section 02).
3. Opening cutscene (30 s, skippable): the sun dies, the Lantern is carried to Hearthhold.
4. Wake up by the campfire; Ember (sidekick) appears and teaches movement, talking to NPCs.
5. Captain Garrick: combat tutorial on dummies (basic attack, dodge, 2 skills).
6. Elder Solenne: first quest — collect 5 Lantern Oil in map 1-1, light a lantern post, return and donate (teaches day/night + oil).
7. Reach Lv 5 within ~10 min, unlock party/chat tips, quest arrow guides to 1-2.
Tooltips appear only once; tutorial can be skipped for 2nd characters.

## I. QA & testing

- Unit tests (Vitest): formulas, drop tables, refine, inventory ops, trade, market, quest state machine.
- Integration tests: server rooms with mock clients.
- E2E tests (Playwright): register → create char → move → kill monster → loot → equip → chat; run in CI.
- Data validator: every map references existing monsters/NPCs/items; every skill has icon/FX/SFX; every item has icon; every i18n key exists in th + en.
- Visual regression: snapshot of character creation and hub.
- Performance budget check: bundle size, FPS test scene with 50 monsters + 40 players.

## J. Definition of Done additions

- `PROGRESS.md` shows all phases ✅.
- Data validator, unit, integration and E2E tests pass in CI (GitHub Actions workflow included).
- Load test: 200 bots for 10 minutes without server crash, average tick < 25 ms.
- Privacy Policy, Terms, account deletion working.


<!-- ===================== FILE: 06_PHASE_PLAN_DETAILED.md ===================== -->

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


<!-- ===================== FILE: 07_STANDOUT_FEATURES.md ===================== -->

# 07 — STANDOUT FEATURES (what makes LAST LANTERN better than other browser MMORPGs)

Goal: players should say "I've never seen this in a web game". Every feature here is required (phase shown in 06).

## 1. Light is the core gameplay, not decoration
- Real 2D light & shadow: characters, trees and walls cast shadows from lanterns/torches; at night the screen outside light is truly dark.
- Personal lantern has fuel (refilled with oil); upgrading the lantern charm increases radius and gives perks.
- Light interacts with combat: Hollows are weaker inside light (−15% dmg), some enemies only visible in light, Duskblade gets stealth in darkness, healers stronger in light.
- Light puzzles in dungeons (mirrors, crystals, carrying lantern orbs).

## 2. Party element reactions (combo system)
When skills of different elements hit the same target within 3s, a reaction triggers with its own big VFX:
- Fire + Ice = **Steam Burst** (AoE blind), Fire + Storm = **Overload** (explosion), Ice + Storm = **Superconduct** (−DEF), Holy + Void = **Eclipse** (huge damage), Nature (poison/roots) + Fire = **Wildfire** (spreading burn), Ice + Nature = **Frostbloom** (root).
- Shows reaction name text + party combo counter. Encourages mixed parties and makes group play feel special.

## 3. Living Hearthhold that grows with the server
- Hub visually evolves with server progress: each Sun Shard returned and each Lantern Level adds new buildings, decorations, NPCs, music layers and a brighter sky.
- Server-wide goals (oil donations, world boss kills) unlock town upgrades for everyone; progress bar shown on the Lantern.
- First guild/party to clear each boss gets names engraved on the **Hall of Embers** monument in the plaza (per season).

## 4. Weather × Day/Night
- Weather per biome: rain (fire −, storm +, puddles reflect light), snow, fog (vision −), ash storm, aurora (rare drops +), meteor shower (rare event: collect Star Fragments).
- Weather + night combos create rare spawns (e.g. foggy night in Whisperwood → Mist Stag rare elite).

## 5. Camp Tent housing
- Every player owns a personal tent area in Hearthhold Camp Fields (instanced): place furniture, campfire, trophies from bosses, pets roam, garden.
- Visit friends' tents, leave a "like" and a guestbook note; weekly top tents shown.
- Furniture crafted from life skills → strong reason to gather.

## 6. Deep dress-up & self-expression
- Wardrobe separate from stats (wear any look), 2-channel dyes, saved outfit presets, outfit share code (copy someone's look if you own the pieces).
- **Photo mode**: hide UI, poses (20), expressions, filters, frames, stickers, save PNG; works with friends in the shot.
- Weekly **Fashion Contest** with a theme; players vote; winners get title + exclusive dye.

## 7. Ember companion that grows with you
- Ember (sidekick spirit) levels up with story progress: changes form 4 times, gains small abilities (auto-loot radius, light boost, reminder hints), can wear cosmetic hats, reacts to events with short Thai voice lines/text bubbles.

## 8. Wishing Lanterns (asynchronous social)
- Players can release a small lantern anywhere with a short message from a safe word list + free text (filtered) — e.g. "hidden chest here", "boss is weak to fire", "you can do it!".
- Others see them floating, can "warm" (like) them; most liked lanterns last longer and give the writer oil.
- Great for a warm community feel even when playing solo.

## 9. Guild Expeditions (PvE guild competition)
- Weekly: Hollow Fortresses appear on the world map; guilds send parties to capture them (timed PvE objectives), guild with the most fortresses that week gets a guild-hall banner and guild buff.
- No forced PvP — friendly competition.

## 10. Mentor system
- Lv 70+ players can mentor new players: bonus EXP for both, mentor tokens for cosmetics, mentor badge. Reduces newbie churn.

## 11. Story with choices and two endings
- Key choices in Chapters 6–8 (spare or fight Sir Aldric's spirit, trust Lyra or not) → ending A "Second Dawn" or ending B "The Gentle Night" (Lyra redeemed). Both get unique cutscene + title; NG+ style replay of final chapter on another character.

## 12. Boss design quality
- Every boss has: intro cutscene with name card, 2–4 phases, unique music, readable telegraphs, at least one mechanic that uses the game's light system, and a "hard mode" twist. Boss AI never feels like a stat sponge.

## 13. Instant play & cross-device
- From link to playing in under 30 seconds (guest mode, small first download < 15 MB, stream the rest).
- Same account on PC and mobile, UI adapts automatically; continue exactly where you stopped.

## 14. Fair monetization (trust = long-term players)
- Cosmetics only. No stats, no gacha, no energy limits, no pay-to-skip. Free Season Pass track gives real rewards. Write this promise on the website and in-game.

## 15. Camp Workers (light offline progress)
- Recruit rescued NPC survivors (from Lost Caravan events) as Camp Workers; while offline they gather small amounts of materials (cap 12 h). Gives a reason to log in daily without auto-play bots.

## 16. Seasonal & Thai-flavored festivals
- Loy Krathong festival (ลอยกระทง): float krathong-lanterns on Hearthhold river, special night event + cosmetics.
- Songkran (สงกรานต์): water-fight minigame in the hub, summer outfits.
- Halloween "Night of a Thousand Hollows", New Year sky-lantern fireworks.
- Events defined as data so new ones can be added without code changes.

## 17. Collection & discovery
- Monster card book (each monster has a lore card with drop chance), world map fog-of-war reveal, hidden areas, secret NPCs, lore books scattered (Library of Embers), "discover all" achievements and titles.

## 18. Quality-of-life that most web MMORPGs lack
- Auto-path to quest target (click on quest), loot magnet, smart inventory sort, compare tooltips, item lock, one-click sell junk, build loadouts (skills + gear presets), damage meter for parties, combat log, dungeon finder (auto-party), cross-channel friend join.

## 19. Creator-friendly
- Streamer mode (hide names/chat), spectator camera in Arena, replay of last boss fight (store inputs/positions for 5 min), share-to-social screenshot cards.

## 20. Accessibility & low-end friendly
- Works on cheap phones and old laptops (low mode), colorblind presets, reduced flashing, UI scale, full remap, gamepad, subtitles. These are rare in web games and widen the audience.


<!-- ===================== FILE: 08_ART_ASSET_SPEC.md ===================== -->

# 08 — ART ASSET SPEC: CHARACTERS, SKILL FX, ENVIRONMENTS, MONSTERS (reviewed ×10)

This file is the final authority for all art. It overrides art details in 02, 03, 04 and 05 where they differ.

## 0. Review log — 10 rounds, findings and fixes

| Round | Lens | Problems found | Fix (section) |
|---|---|---|---|
| 1 | Asset count completeness | Skill icon/FX count said ~150, real count is 216 skills (36 base + 108 advanced + 72 awakened incl. ultimates). Pets and mounts had no names/list. Summons and transformations had no sprites listed. NPC portraits/emotions not counted. | §5, §7, §8, §9, §14 |
| 2 | Style consistency | No size relation between character, tile and monster. No rule for pixel scale, so assets could mix pixel densities. | §1 |
| 3 | Animation coverage | Only one `skill_special` animation per class but each class has 12–22 skills; transformations (Dragon Form, Phoenix Form, Mech Suit, Void Form, Primal Fusion…) had no animations. | §3, §4, §5 |
| 4 | Directions | Mirroring right→left breaks asymmetric items (eyepatch, side-tail, heterochromia, shield arm, scars). Weapon/shield draw order changes by direction but was not defined. | §2.3, §2.4 |
| 5 | Layer compatibility | "Height small/normal" and short Stonekin would break every outfit layer. Wings clash with capes; horns/ears clash with hats; tails clash with long coats/skirts; mounts hide legs. | §2.1, §2.5 |
| 6 | Readability in a crowded MMO | 40 players casting at once would hide enemy telegraphs. No element color language. Ally vs enemy AoE not distinguished. Flying monsters had no ground shadow (cannot tell position). | §6 |
| 7 | Scale & collision | Bosses like Colossus Unit-0, Hollow Leviathan, The Black Sun do not fit 256×256. No hitbox/footprint data for monsters/props. | §10, §11 |
| 8 | Lighting & day/night | Night variants as fully redrawn sprites = double workload. Shadow-casting light (07 §1) needs occluder shapes on props. Light sources need emissive layers. | §12, §13 |
| 9 | Performance | No atlas size limit, no texture memory budget, no FX particle budget, no "reduce other players' effects" option. | §15 |
| 10 | Production feasibility & QA | Outfit × body × anim × direction explodes in count; needs modular outfit parts and an automated checker; no acceptance test for art. | §2.2, §16 |

---

## 1. Global pixel & scale rules

- One pixel scale for the whole game: **1 art pixel = 1 world pixel**, camera uses integer zoom only (2×, 3×). Never scale sprites by non-integer factors (except UI icons rendered in UI layer and the far-background parallax).
- Tile = 32×32 px.
- **Player character visible height ≈ 64 px (2 tiles)** inside a 128×128 frame (extra space for weapons, wings, tails, FX). Feet baseline y = 112, horizontal center x = 64. Head ≈ 45% of the visible height (chibi 2.2 heads).
- Monster size classes (visible height): Tiny 24–32 px (frame 64), Small 32–48 (frame 64), Medium 48–80 (frame 96), Large 80–128 (frame 160), Boss 128–224 (frame 256), Giant boss: multi-part (see §11).
- Outline: 1 px, colored dark tint of the local color (never pure #000 except in Void biome). Light source top-left. Shading 3 steps + 1 highlight. Max 4 shades per material.
- Palettes: every asset must use colors from its palette file (`/assets/palettes/*.hex`); validator rejects off-palette pixels (alpha 0/255 only; semi-transparency only in FX and glow layers).

## 2. Player character construction

### 2.1 Base bodies
- **Two base bodies only: Type A and Type B**, same height. No height slider.
- Stonekin: same frame and height, but uses its own **stocky body layer** (wider torso/limbs drawn on the same anchor points) + beard/crystal layers. All outfits must be tested on the Stonekin body by layer-check; if an outfit cannot fit, it provides a Stonekin variant layer (flag `stonekinVariant: true`).
- Anchor points per frame stored in JSON: `head`, `neck`, `chest`, `hip`, `hand_L`, `hand_R`, `foot_L`, `foot_R`, `back` (wings/cape), `tail_root`, `weapon_grip`, `weapon_tip`. Weapons, wings, tails, ears, horns, hats are positioned by anchors + rotation, so they do not need to be redrawn per outfit.

### 2.2 Modular layer parts (to keep workload possible)
Outfits are split into parts that are drawn per base body × animation × direction:
`shoes`, `legs`, `torso`, `gloves`, `cape/coat_tail` (back + front pieces), `helmet/hat`. Hair = `hair_back` + `hair_front`. Race parts = `ears`, `horns`, `tail`, `wings`, `face_marks`.
Weapons are single sprites per weapon (several angles: 8 rotations pre-rendered) attached to `weapon_grip` anchor and animated by the body animation's grip rotation curve.
A full outfit = combination of parts; mixing parts from different outfits is allowed (wardrobe).

### 2.3 Directions
- Draw **down, up, right**. Left = mirror of right **only for parts flagged `mirrorSafe: true`**.
- Asymmetric parts (eyepatch, side-tail, single earring, heterochromia, scars, shield arm, single pauldron) must provide a separate `left` sprite or set `mirrorSafe: false` with explicit left frames.
- Shield always on left arm in-world: in right-facing view shield is near side; in left-facing view shield is far side → requires explicit left frames for shield users (Lanternguard family).
- Up direction: face/eyes hidden; hair_back becomes the visible front layer.

### 2.4 Draw order per direction (back → front)
- **Down:** wings, tail, cape_back, hair_back, weapon (if held behind), body, shoes, legs, torso, gloves, weapon (held front), head, face, hair_front, ears/horns, hat, front FX.
- **Up:** front FX(below), weapon(front), body, legs, torso, gloves, head, face(hidden), hair_front, hair_back, hat, ears/horns, cape_back, wings, tail.
- **Right/Left:** far arm + far weapon, tail, wings(far), body, legs, torso, near arm + near weapon, head, face, hair, ears/horns, hat, wings(near).
Store the order per animation frame when a pose needs an exception (e.g. sword swing passing behind head).

### 2.5 Compatibility rules
- Hats have `earMode`: `hide` (ears hidden), `holes` (ears shown through), `on-top`; and `hornMode`: `hide`, `holes`. Every hat must support Dracari horns and Kitsune/Neko ears (holes or alternative sprite).
- Capes/coats with wings: wings draw over the cape and the cape uses a "split" back sprite when wings are equipped.
- Tails go through skirts/coats via a `tail_hole` mask; long coats provide a tail-cut variant.
- Mounted: legs/shoes hidden, `rider` pose set (idle, run, attack, cast) per direction; rider anchored to mount's `seat` anchor per frame.
- Dragon Form and other transformations replace the whole character sprite (see §4) but keep hair color, skin tone and dye colors via palette swap.

## 3. Body animation library (all classes share; frames per direction)

| ID | Use | Frames | Notes |
|---|---|---|---|
| idle | standing | 4 | secondary motion on hair/tail/cape |
| idle_combat | weapon ready | 4 | |
| walk / run | move | 6 / 6 | |
| dodge_roll | dodge | 5 | |
| jump_leap | leap skills | 6 | rise / air / land |
| slash_light_1/2/3 | basic combos 1h/dual | 4 each | |
| slash_heavy | big swing | 6 | wind-up 2 frames |
| slash_spin | 360° | 6 | |
| thrust | spear/dagger thrust | 5 | |
| slam | ground slam | 6 | |
| bash | shield bash / dash hit | 5 | |
| block / guard_hold | shield or parry | 2 + loop 2 | |
| bow_shot / bow_charge_hold / bow_multishot | ranged | 5 / loop 3 / 5 | |
| throw | knives, bombs, traps | 5 | |
| cast_forward | projectile spell | 6 | |
| cast_up | sky/meteor spell | 6 | |
| cast_ground | circle/zone spell | 6 | |
| channel_loop | beams, breath, songs | loop 4 | |
| buff_self / buff_party | buffs | 6 | |
| summon | summon pets/turrets | 6 | |
| ring_bell / swing_censer | Dawnkeeper family | 6 | |
| claw_combo | Drakeborn claws | 6 | |
| breath | dragon breath | loop 4 | |
| ultimate_pose | all ultimates | 10 | dramatic, used with cut-in |
| hit / knockdown / getup | damage | 2 / 4 / 4 | |
| death | | 6 | |
| sit / sleep | campfire | 3 / loop 2 | |
| gather_chop / mine / fish_cast + fish_wait + fish_pull / farm_hoe / farm_water / cook | life skills | 4–6 each | |
| emotes: wave, cheer, dance(8), cry, laugh, bow, clap, sleep, sit_chair, point, heart, angry | social | 4–8 each | |
| pose_01…20 | photo mode | 1 each | static poses |
| job_change | class change cutscene | 12 | |

≈ 230 frames per direction per body. Every outfit part must be drawn for every frame (outfit parts are smaller and simpler than the body, so this stays manageable with templates).

### 3.1 Skill → body animation mapping (base skills; same rules for advanced/awakened)
Each skill in data has `bodyAnim`, `fx`, `sfx`, `icon`.

| Class | Skill → bodyAnim |
|---|---|
| Lanternguard | Shield Bash→bash, Lantern Taunt→buff_self, Bulwark→guard_hold, Ember Cleave→slash_heavy, Guardian Light→buff_party, Unbreakable→(passive, aura FX) |
| Emberweaver | Ember Bolt→cast_forward, Flame Ring→cast_ground, Fire Wall→cast_ground, Blink→dodge_roll (with vanish FX), Meteor Seed→cast_up, Vent Heat→buff_self |
| Ashwind Ranger | Power Shot→bow_charge_hold+bow_shot, Multishot→bow_multishot, Roll Back→dodge_roll+bow_shot, Ember Arrow→bow_shot, Hunter's Mark→throw, Eagle Eye→passive |
| Duskblade | Shadow Step→dodge_roll (vanish/appear FX), Twin Fang→slash_light_1, Throwing Knives→throw, Eviscerate→slash_spin, Smoke Veil→throw, Night Predator→passive |
| Dawnkeeper | Sacred Chime→ring_bell, Halo Bolt→cast_forward, Blessing→buff_party, Purify→ring_bell, Sanctuary→cast_ground, Guiding Light→passive |
| Drakeborn | Claw Rend→claw_combo / slash_heavy (halberd), Tail Sweep→slash_spin, Dragon Leap→jump_leap+slam, Breath→breath, Scale Armor→buff_self, Draconic Blood→passive |

Rule for the other 180 skills: dashes→bash/dodge_roll, AoE around self→slam/slash_spin, sky strikes→cast_up, zones→cast_ground, beams/songs/breath→channel_loop, summons→summon, buffs→buff_*, finishers/executes→slash_heavy or thrust, ultimates→ultimate_pose + cut-in. Validator fails if a skill has no `bodyAnim`.

## 4. Transformation sprites (full replacement, 4 directions, own anim set: idle, move, attack×2, skill, hit, revert)

| Form | Class | Size |
|---|---|---|
| Dragon Form (Rage 100) | Drakeborn all | 160 frame, wings spread; 4 aspect palettes (fire/ice/storm/void) |
| Phoenix Form | Phoenix Archon | 160, fire bird-human hybrid, trail particles |
| Mech Suit | Grand Artificer | 160, brass mech with player head visible in cockpit |
| Primal Fusion | Wildheart Sovereign | 128, wolf-hybrid beast form |
| Void Form | Void Leviathan | 160, shadow serpent-dragon |
| Six Wings (Seraph) | Seraph of Dawn | overlay wings layer 6 wings, not full replacement |
| Solar Wings | Sunforged Saint | overlay wings |
| Wind Wings | Skypiercer | overlay wings |
| Shadow Realm | Nightmare Phantom | palette shader + afterimage FX (no new sprite) |

## 5. Summons, companions, pets, mounts

**Combat summons** (64–128 frame, idle/move/attack/spawn/despawn, 4 dir unless noted):
Phoenix Familiar, Spirit Wolf (permanent pet with full anims + hit/death), Pack Wolves (palette variant), Hawk (flying, 2 dir), Owl Scout, Bear Spirit, Great Spirit Stag (256), Clockwork Turret, Tesla Coil, Drone (flying), Bear Trap/Flame Mine/Spring Trap/Net (props with trigger anim), Dragon Totem, Drakelings (3 element palettes), 4 Elemental Dragons (ultimate, screen-crossing, 256), Spirit Lanterns, Wisp Guardians, Ice Mirror clone (player sprite + ice shader), Shadow Clone / Puppet Shadows (player sprite + shadow shader), Wyvern mount (combat), Iron Wall / Lantern Ward (props), Citadel of the Last Light (large prop 256 with build-up anim), Giant Elder Dragon (ultimate fly-in, 384 multi-part).

**Ember companion** — 4 growth forms (48 → 64 → 80 → 96 px), idle/float/happy/sad/surprised/talk/sleep + cosmetic hat anchor.

**Pets (12):** Sapling (tree sprout), Moss Slimelet, Ember Fox Kit, Snow Bunny, Mini Yeti, Lantern Fish (floating), Clockwork Beetle, Crystal Bat, Baby Wyvern, Owl, Lotus Frog, Star Moth. Each: idle, walk, happy, sleep, 2 dir + mirror; evolves once (palette + accessory) at pet level 20.

**Mounts (8):** Ember Wolf, Frost Stag, Marsh Strider (giant frog), Brass Strider (mech chicken), Crystal Tortoise, Lantern Bird (flying-look, ground move), Shadow Panther, Sun Drake (endgame). Each: idle, walk, run, jump, 4 dir, `seat` anchor per frame, rider pose set from §2.5.

## 6. Skill FX spec & readability

### 6.1 Element color language (everyone learns it fast)
| Element | Core | Edge | Spark | Shape language |
|---|---|---|---|---|
| Physical | white | pale grey | white stars | sharp arcs |
| Fire | yellow-white core → orange | red | embers | flicker, upward |
| Ice | white core → cyan | deep blue | snowflake shards | crystals, angular |
| Storm | white → yellow | violet | zigzag bolts | jagged, fast |
| Holy | white → gold | warm yellow | soft halos, feathers | circles, rays |
| Void | black core → purple | magenta | inverted sparks (dark) | swirls, cracks |
| Nature/Poison | lime → green | dark green/purple bubbles | leaves, bubbles | organic, drips |

### 6.2 Each skill FX package
- `cast` (at hand/staff/feet), `projectile` or `area` (with loop), `impact` (per target), optional `trail`, `lingering` (zones), and `icon` (32×32 + 64×64).
- Sprite-sheet FX (4–12 frames, additive blend for glow parts) + particle emitter config JSON (count, life, speed, color ramp). Ultimates add: 0.8s cut-in banner with character portrait, screen tint, short camera zoom — **only for the caster and their party**; other players see a smaller version.
- Element reactions (07 §2) each have unique impact FX 128–192 px + reaction name text.

### 6.3 Readability rules (MMO crowd)
- **Enemy telegraphs always draw on top of all player FX**, red/orange with pulsing edge and fill-progress; never use red in player FX ground decals.
- Ally ground zones: outlined in soft team color (blue/green) with low fill alpha (≤25%).
- Settings: "Other players' effects: Full / Reduced (40% alpha, no particles) / Minimal (impacts only)". Default Reduced in crowded maps (>15 players visible).
- Flying units and jumping players: drop shadow ellipse on ground at real position + altitude offset for sprite.
- Hit flash: target flashes white 1 frame; crits add a bigger spark + stronger hit-stop.
- Damage numbers: bitmap font, colors from 00 §2, stack and fade, own crits larger.

### 6.4 Shared FX library (must exist before class FX)
Hit sparks (7 elements × 3 sizes), slash arcs (light/heavy/spin × 7 elements), dust (step/land/dodge), water splash, snow puff, ash puff, magic circles (7 elements × ground/vertical), buff aura loops (ATK/DEF/speed/regen/shield), debuff icons above head (14 status effects), level-up pillar, job-change pillar, revive, teleport in/out, loot sparkle per rarity, refine success/fail/break, lantern light-up, oil pickup.

## 7. Icons
- Skills 216 (+ passive node icons ~ 120), items ≥ 1,000, status 14, UI ~80, currencies, achievements ~150 badges. 32×32 base (64×64 for skill tree/tooltips). Rarity frame drawn by UI, not in icon.

## 8. NPC art
- 24 NPCs (16 key + 8 biome locals) + generic villagers (Snowfolk ×4, Tinkers ×4, Delvers ×3, Hearthhold villagers ×8, Unlit cultists ×4 non-combat).
- In-world: idle, talk (gesture), walk (for wandering ones), 2–4 dir.
- Portraits 256×256 bust: normal, happy, sad, angry, surprised (+ "serious" for Solenne, Lyra, Kael; + "smug" for Kael). Lyra has veiled and unveiled versions.

## 9. Monster production spec

All monsters (03) need: idle 4, move 6, attack 4–6 per attack type, hit 2, death 6, spawn 4. Small/medium: down/up/right(+mirror). Night variant = **shader** (palette darkening + emissive eye/aura layer drawn once), not redraw. Elite variant = shader + crown/aura FX.

Special animations required:
| Monster | Extra |
|---|---|
| Burrow Rabbit, Tunnel Mole, Dune Worm | burrow_in, burrowed (dirt mound moving), burrow_out |
| Treeling, Hollow Merchant | disguised (static prop matching biome tree / market stall), wake_up |
| Gargoyle | stone_form (invulnerable), awaken |
| Gem Slime | split (spawns 2 small) |
| Mire Leech | latch_on (attached to player sprite anchor), drop_off |
| Muck Croc, Abyss Eel, Lantern Fish | submerged (eyes/ripples only), emerge |
| Ash Crow, Canyon Harpy, Crystal Bat, Void Ray, Frost Wisp, Fen Wisp | flying (altitude + ground shadow), dive |
| Spore Cap, Rot Shambler | spore_release (FX) |
| Scarecrow Hollow | hidden_in_wheat variant |
| Steam Wraith | fade_in/out (alpha) |
| Clockwork Sentinel / Mk-II, Hollow Knight | block, parry_flash |
| Mirror Self | uses player's layered sprite + "mirror" shader (invert hue, glass highlights) |
| Unlit Zealot | sacrifice_explode |
| Aurora Moth | flutter + oil drop |

Hitbox/footprint data per monster (circle/capsule) in `monsters.json`; footprint shadow ellipse size per size class.

## 10. Boss production spec

| Boss | Frame/size | Phase visuals |
|---|---|---|
| Grandmother Bark | 256 | P2: fruits glow, cracks open in bark |
| Rootking Gnarl | 256 + root props | P2: heart core exposed (separate emissive layer); P3: red roots |
| Cinder Shepherd | 192 + sheep (64) | P2: staff ablaze, field fire overlay |
| Forgemother Pyra | 256 (4 arms) | P2: molten skin brighter; anvil prop |
| Queen Hailene's Echo | 192 + clones (shader) | P2: crown shards orbit |
| Glacius | 256 ground + flying sprite (shadow) | P2 airborne, P3 shard orbit FX |
| Old Mother Mire | 256 | sink/resurface anim, hut on back animated |
| Bishop Bellow | 256 + bell prop | P2: bell cracked |
| Colossus Unit-0 | **multi-part** 384+: torso, 2 arms, head, back core | arms independently animated, back core opens |
| Overseer K-7 | 256 spider robot | P3 overheat glow |
| Vespera | 256 crystal spider | P2 eggs, beam |
| Prismara | 192 × 4 color forms | form shift anim between forms |
| Sir Aldric | 160 (duel scale) | P2 black flame aura, P3 darkness |
| King Helion | 256 + throne | sun/moon forms (palette + crown swap) |
| Nyx | 256 winged | P2 gravity-flip (upside-down render) |
| The Veil Incarnate | multi-part blob 384 + eyes (separate animated sprites) | phases add eyes, shrink light |
| Hollow Leviathan (world boss) | **giant multi-segment** (head 384, 8 body segments, tail) moving along a path in the sky layer; hittable weak-point spines | segments break off visually |
| Twin Wardens | 192 ×2 (light/dark) | |
| Mirror of You | party copies via shader | |
| The Black Sun | **background/sky boss** 512+ in parallax layer + hittable "solar core" sprites in arena | 4 phases: flare, eclipse, shards orbit (8 shard sprites), reignition gold |

Every boss also needs: name card art (portrait crop), intro anim (4–12 frames), defeat anim, telegraph decals for every attack.

## 11. Environment / scene assets

### 11.1 Tileset rules
- Per biome: autotile terrain via Tiled wangsets (ground A, ground B, path, water/lava/void edge, cliff top/face/edge, wall), 47-tile blob sets; animated tiles (water 4f, lava 6f, grass sway 4f, torch 4f, crystals 6f, void cracks 6f).
- **Y-sorting** for all objects by their base point. Tall objects (trees, buildings, pillars) split into `base` (collision, below) and `canopy/top` (above player); canopy and roofs **fade to 40% alpha when the player is behind them**.
- Interiors (houses, cathedral, mines) use separate tilesets with roof-hiding.
- Each prop entry has: sprite, base point, collision shape, **light occluder polygon** (for shadow casting), optional emissive layer (lamps, crystals, eyes), optional animation, optional interaction (chest, door, gather node with depleted state).

### 11.2 Minimum prop list per biome (≈60 each, examples required)
- **Hearthhold:** Last Lantern (animated, 6 upgrade stages), tents (5), wooden houses (6), forge with animated fire, anvil, market stalls (6), notice/quest/bounty boards, fountain, campfire + log seats, fences, banners (animated), barrels, crates, lamp posts, wagons, stable, farm plots (soil states: empty, tilled, watered, crop stages 4), fishing pond dock, guild hall facade, Hall of Embers monument (names render on it), festival decorations (Loy Krathong, Songkran, Halloween, New Year sets).
- **Whisperwood:** trees (8 + disguised Treeling version), giant mushrooms (bounce pad anim), logs, stumps, bushes, berry bush (picked state), fireflies (particles), thorn hedges, hunter tents, stone ring, root arches, Elder Stump arena.
- **Ashen Fields:** dead trees, burnt houses, windmill (broken, rotating blades), scarecrows (prop + monster version), wheat (tall grass hide), ember vents (anim), carts, kiln entrance, pyres, crossroads giant tree.
- **Frostmere:** snowy pines, igloos, ice rocks, frozen lake tiles + fishing holes, frozen ship, aurora sky layer, standing stones, ice palace ruins, snow piles (footprints decal).
- **Sunken Marsh:** stilt houses, boardwalks, lily pads (stepping), dead trees in water, mist emitters, sunken temple pieces, statues, lotus, croc nests.
- **Copper Canyons:** mesas/cliffs, rail tracks + carts (rideable), geysers (anim), rope bridges, mine entrances, clocktower, robot wrecks, Gearwork Town buildings, cactus, sand dunes.
- **Crystal Hollows:** crystals in 4 colors (emissive), geodes, light-bridge segments (on/off), raft, underground lake, fungus trees, delver tents, star crater.
- **Ruined Capital Solara:** marble walls, broken columns, stained glass (colored light projection), market ruins, fountains, braziers (lit/unlit), rose topiary, bookshelves, floating books, sewer pipes, palace stairs, throne.
- **Veil's Edge:** floating island edges, void tiles, inverted trees, mirror ground (reflection shader), black sun sky, upward particles, grapple points, cathedral of the Unlit, memory ghost-props (sepia shader of old world objects).

### 11.3 Sky, weather, atmosphere
- Per biome: sky gradients day/dusk/night/dawn, 2–3 parallax layers (only visible at map edges / cliffs), fog overlay textures, weather particle presets (rain, snow, ash, fog, aurora, meteor shower), puddle/reflection decals for rain.

## 12. Lighting assets
- Light textures: soft radial (6 sizes), cone (lantern facing), flicker variants, colored lights per element.
- Every emissive asset has an `emissive` layer drawn above the darkness overlay.
- Shadow casting: 2D shadow from occluder polygons for main lights (Last Lantern, player lantern, big torches); smaller lights use no shadows (performance).
- Characters/monsters: soft blob shadow + optional short cast shadow sprite from the nearest strong light.

## 13. Day/night variants
- No redrawn night tilesets. Night = global color grade (LUT per biome) + darkness overlay + emissive layers + night-only props (glowing mushrooms bloom, lanterns lit, windows lit).

## 14. Asset count summary (Definition of Done for art)

| Category | Count |
|---|---|
| Base bodies | 2 (+ Stonekin body layer) × ~230 frames × 3 drawn directions |
| Race parts | ears 22, horns 12, tails 15, wings 6, face marks 10, crystals 6 |
| Hair | 30 styles (back + front) |
| Outfits | 36 starter + 18 advanced + 18 awakened + 48 biome armor sets + ≥ 60 cosmetic = 180 (modular parts) |
| Weapons | 25 types × ≥ 6 looks each (≥ 150) × 8 rotations |
| Transformations | 9 |
| Summons/companions | ≈ 30 |
| Pets / mounts | 12 / 8 |
| NPCs | 24 key/local + 23 generic; portraits 24 × 5–8 emotions |
| Monsters | all ≈65 in 03 + special anims (§9) |
| Bosses | 8 field + 8 dungeon + 1 world + 3 Spire originals + Black Sun = 21 |
| Skill FX | 216 skill packages + 6 reactions + shared library (§6.4) |
| Icons | 216 skills + ~120 passives + ≥ 1,000 items + ~250 misc |
| Tilesets | 9 (hub + 8 biomes) + 6 interiors |
| Props | ≈ 600 |

## 15. Performance budgets
- Texture atlases max 2048×2048 (WebGL1-safe), packed per biome / per class; lazy-load per map.
- GPU texture memory budget: ≤ 350 MB desktop, ≤ 180 MB mobile (use compressed WebP for atlases, KTX2 optional).
- Particles: ≤ 600 live particles on screen (mobile 250); FX pooling mandatory.
- Visible character sprite layers are **baked into one cached texture per character outfit** when the outfit changes (render-to-texture per animation frame on demand) so 40 players do not mean 40×15 draw calls.

## 16. Art acceptance tests (automated + manual)
- `layer-check`: every part on both bodies + Stonekin, every frame, every direction — no misalignment, no missing frame.
- `palette-check`: no off-palette pixels, no semi-transparent pixels outside FX/glow.
- `anim-check`: every class skill has bodyAnim + fx + sfx + icon; every monster has required anims + special anims; every boss has phase visuals.
- `size-check`: sprite visible height inside its size class, feet on baseline.
- `combo-check`: renders a grid of random race × hair × outfit × weapon × hat combos (200) to `docs/art/combos.png` for manual review.
- Manual art review sheet per phase in `PHASE_X_REPORT.md` with screenshots: day, night, crowded (40 players), boss fight, mobile.


---

# 12 — Full UI Redesign (every screen, front-end to in-game)

Status: **mandatory**, extends spec 11. Precedence: spec 12 (UI) = spec 11 > 10 > 09 > older art rules.
Owner request (2 Dec 2026): every interface in the game — title/login, server select, character select,
character creation, wardrobe, HUD and every menu — must be replaced with the new modern style. Nothing
from the old UI may remain visible once the conversion is done.

## 1. Target feel

The reference is a modern **3D-look anime chibi MMO on mobile/PC** (bright, airy, premium, friendly):

- Full-bleed **painted scene backgrounds** behind front-end screens (sunlit meadow, big tree, sky, distant
  islands/waterfalls), with a live layer: drifting clouds, swaying grass, sun bloom, petals/fireflies.
- Characters shown **large and close** on front-end screens (character select / creation / wardrobe:
  the chibi fills 55–70 % of screen height, standing on the painted ground with a contact shadow and an
  idle animation).
- UI is **light and soft**: rounded rectangles (radius 14–24 px), frosted/translucent white or midnight
  glass panels, thin gold or sky-blue accent lines, soft drop shadows, pill-shaped primary buttons with a
  bright gradient (sky-blue → cyan for confirm, warm amber for purchase/special).
- Back arrow + screen title at top-left (e.g. "← เลือกตัวละคร"), currency bar top-right, tab rail on the
  right side, primary action button bottom-right. Thai text first; English secondary.
- Round icon buttons with painted icons (not emoji, not flat clip-art), small red dot for notifications.
- Motion everywhere: panels slide/fade in (180–260 ms, ease-out-back for buttons), hover glow, press
  squash, tab underline slides, numbers count up. Respect `prefers-reduced-motion`.
- Do **not** copy any existing game's logo, mascot, characters, icons or layouts pixel-for-pixel. Match
  the feel, build our own LAST LANTERN identity (brass + warm amber lantern light + sky blue).

## 2. Screen list (all must be redesigned)

Front-end
1. **Boot / loading** — painted splash with the Last Lantern logo, progress bar shaped like a lantern
   wick filling with light, rotating Thai tips.
2. **Title screen ("แตะหน้าจอเพื่อเริ่ม")** — wide painted vista (golden meadow, huge tree, Hearthhold
   lantern far away), animated sky; the **LAST LANTERN: ม่านแสงสุดท้าย** logo (painted brass/amber,
   bilingual); right-side round buttons: บัญชี, ประกาศ, ซ่อมแซมไฟล์ (Repair), ตั้งค่า; server/version line
   at bottom; ambient music.
3. **Login / account** — glass card over the title scene: guest play, email/password, (OAuth buttons as
   placeholders only), remember me, Thai/English toggle, terms link. Clear error states.
4. **Server select** — list cards with status dot (ว่าง / หนาแน่น / เต็ม), recommended tag, ping, "my
   characters on this server" avatars.
5. **Character select** — painted outdoor stage; the selected character stands big in the middle and plays
   idle → a short "selected" flourish; left column of slot cards (portrait, name, class icon, level),
   "+" create slot, delete (with confirm + typed name), "เข้าเกม" pill button bottom-right.
6. **Class showcase / character creation** — all classes standing together on a painted scene (group shot
   style) with class icons floating above them; click one to focus it (camera push-in, others dim). Then
   creation: body/face/eyes/hair style/hair colour/skin/voice tabs on the right with swatches, live preview
   with rotate (drag) and zoom, random button, name input with validation, class skill preview video/GIF.
7. **Opening cutscene** — letterboxed, Thai subtitles first, skip button top-right ("แตะเพื่อข้าม").

In-game
8. **HUD (desktop + phone)** — keep the Style v2 HUD from PR #14 as the base, then align to this spec:
   portrait + HP/MP/EXP top-left, minimap round frame top-right with coordinates and map name, compact
   menu icon row, quest tracker left, chat bottom-centre with tabs, skill wheel bottom-right (phone:
   virtual joystick bottom-left, big attack button, 4–6 skill buttons arcing around it, auto-battle toggle),
   floating damage numbers and burst labels in painted style.
9. **Wardrobe / appearance** — large character preview left/centre, category rail on the right
   (ชุด, ทรงผม, หมวก, หน้า, ปาก, หลัง, พาหนะ, ท่าทาง), grid of rounded item cards with rarity glow and
   lock icon, "สวมใส่" / "ได้รับ" buttons, near/far camera and restore buttons, currencies top-right.
10. **Inventory & equipment**, 11. **Skills / talents**, 12. **Quest journal**, 13. **World map**,
14. **Shop / NPC trade**, 15. **Crafting**, 16. **Party / guild / friends**, 17. **Mail**,
18. **Settings** (graphics, audio, controls, language), 19. **NPC dialogue** (big portrait cut-in,
name plate, choice buttons), 20. **Death / respawn**, 21. **Level-up / reward popups**,
22. **Notifications / toasts**, 23. **Tooltips** (item compare), 24. **Confirm dialogs**.

Every screen gets a desktop 1920×1080 and phone landscape layout. Touch targets ≥ 48 px on phone.

## 3. UI kit (build once, reuse everywhere)

- Tokens in one file (CSS custom properties): colours, radii, shadows, blur, spacing (4-pt grid), type
  scale, motion durations/easings, z-layers.
- Components: Panel (glass light / glass dark), Window (title bar + close), Tab rail (vertical + horizontal),
  Pill button (primary/secondary/danger/purchase), Round icon button (with badge), Slot card, Item card
  (rarity frames: common grey, uncommon green, rare blue, epic purple, legendary amber), Progress bar
  (HP/MP/EXP/cast), Currency chip, Toast, Tooltip, Modal, Input, Toggle, Slider, Dropdown, Swatch grid,
  Avatar frame, Skill button with cooldown sweep.
- Painted assets: generated images (allowed by spec 11) cut into 9-slice frames, icons as transparent
  PNG/WebP at 2× resolution, one consistent light direction (upper left).
- Fonts: Kanit or Prompt for Thai headings, Noto Sans Thai / Noto Sans for body, one display serif for the
  logo only. Self-host the fonts.
- Accessibility: contrast ≥ 4.5:1 for body text, focus rings, full keyboard and gamepad navigation,
  UI scale setting 80–130 %.

## 4. Workflow and gates

1. **Add to the Style v2 approval PR (#14)**: painted mocks for screens 2 (title), 3 (login),
   5 (character select), 6 (class line-up + creation) and 9 (wardrobe), desktop + one phone mock, plus an
   updated UI kit sheet. Mocks only, no code. Stop for owner approval.
2. After approval: implement the UI kit + front-end flow (screens 1–7) as a real, playable flow in the
   web build. One PR, screenshots of every screen (desktop + phone) and a GIF of the full flow.
3. Then convert in-game UI (8–24) in small PRs (≤ 5 screens each), deleting the old CSS/components as
   each screen is replaced. Final PR includes a checklist proving no old UI remains.

## 5. Acceptance

- Side-by-side screenshot of each screen old vs new in the PR.
- No placeholder rectangles, default browser controls, emoji icons or system fonts visible.
- Thai text never clips; long Thai names tested.
- 60 fps on a mid laptop at 1080p; front-end assets lazy-loaded; first screen < 3 s on broadband.
- Playwright tests updated for the new flow (title → login(guest) → server → character select → create →
  enter world).
