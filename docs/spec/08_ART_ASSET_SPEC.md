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
