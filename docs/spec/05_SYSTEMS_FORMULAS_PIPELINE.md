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
