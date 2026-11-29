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
