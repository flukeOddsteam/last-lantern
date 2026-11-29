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
