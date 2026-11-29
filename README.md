# LAST LANTERN: ม่านแสงสุดท้าย

Web-playable 2D action MMORPG (Phaser 3 + Colyseus), original game.

## For Codex / AI agents
1. Read every file in `docs/spec/` (00 → 08). `00_MAIN_PROMPT.md` is the entry point; `08_ART_ASSET_SPEC.md` wins on art, `05_SYSTEMS_FORMULAS_PIPELINE.md` wins on systems.
2. Read `PROGRESS.md` and continue from where it left off.
3. Follow the phase plan in `docs/spec/06_PHASE_PLAN_DETAILED.md`. Phase 0 ends with a STOP for owner visual approval.

## Phase 0 art showcase

The current review covers one high-detail Dracari Lanternguard. Use Node.js 24 and Python 3 with Pillow 13.

```sh
npm ci
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements-art.txt
npm run dev
```

Select an animation and facing in the inspector. Day and Night use the same whole-body sprite strips. Use **Pause** and **Next frame** to inspect poses, and the **Palette swaps** controls to compare material colors.

- `npm run art` slices the concept grids and rebuilds the character strips, GIFs and 64 px plaza tiles.
- `npm run check` validates output sizes, palette, alpha, anchors, facings, GIFs and required frame counts. Missing poses are reported by clip and frame index.
- `npm run build` creates the static showcase. `docker compose up --build` serves it on port 4173. A network with a private CA can use the build secret `npm_ca` with a trusted PEM bundle.

To slice an individual concept sheet into its keyed clips:

```sh
tools/art/sheet-slicer docs/art/concepts/dracari_lanternguard_front.png /tmp/dracari-front \
  --direction down --layout tools/art/grid-layout.json \
  --palette assets/palettes/dracari-lanternguard.hex
```

The slicer detects gutters around the specified grid, clears border-connected white pixels, and applies one nearest-neighbor scale to every cell. Pass `--scale` when several source sheets were rasterized at the same density and should share an exact scale.

[Phase 0 report](PHASE_0_REPORT.md) · [Art override](docs/spec/09_ART_STYLE_OVERRIDE.md) · [Asset manifest](ASSET_MANIFEST.md)

## Phase 1 account gateway

Run `npm ci`, `npm run db:setup`, and `npm run dev` to run the Vite client and Colyseus HTTP/WebSocket host together. The default database is a SQLite file in `server/prisma/`. Copy `server/.env.example` to `server/.env` to configure another database or SMTP. Run `npm run db:setup` after switching between SQLite and PostgreSQL to generate a client for the active provider. Schema setup refuses destructive changes.

`docker compose up --build` runs the client, API, and persistent PostgreSQL database with local development credentials. Use a private CA build secret named `npm_ca` for both builds where required by the network. For an external deployment set `NODE_ENV=production`, a stable `ACCESS_TOKEN_SECRET` of at least 32 bytes, and SMTP configuration. Development email links are printed in the server logs. The client account screens are part of the next slice.

The API exposes `GET /health` and account endpoints under `/api/auth`. Account and refresh credentials are returned during login and guest creation. Refresh tokens rotate, and password resets invalidate existing sessions. `npm test` runs the HTTP integration suite. Run `npx playwright install chromium` and `npm run e2e` for the browser smoke test.

### Online Hearthhold slice

Open **Play** from the art showcase. Register or continue as a guest, choose a character and palette, then use arrow keys, WASD, or touch controls. Join from a second browser context to test presence and map, world, or whisper chat. Position is saved automatically and on room exit.

Race, class, body, hairstyle, and four palette selections are saved per character. The preview and world use the same whole-body art. Choose **Talk** near a resident for portrait dialogue. Rebuild the supplemental character, prop and portrait artwork with `python3 tools/art/build-hearthhold`.

### Phase 1 world settings and moderation

The server advances dawn, day, dusk, and night on a shared 20-minute cycle. The settings dialog saves chime volume, lighting quality, language, and movement presets or four custom letter keys. Thai and English chat filtering runs on the server before chat is delivered.

Set `MODERATOR_EMAILS` in `server/.env` to a comma-separated list of verified operator emails. Operators can use the admin panel or type `/time night`, `/announce message`, and `/kick player` in chat. [Phase 1 report](PHASE_1_REPORT.md)
