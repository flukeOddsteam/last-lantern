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
