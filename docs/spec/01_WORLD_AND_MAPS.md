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
