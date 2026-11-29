# LAST LANTERN: ม่านแสงสุดท้าย

Web-playable 2D action MMORPG (Phaser 3 + Colyseus), original game.

## For Codex / AI agents
1. Read every file in `docs/spec/` (00 → 08). `00_MAIN_PROMPT.md` is the entry point; `08_ART_ASSET_SPEC.md` wins on art, `05_SYSTEMS_FORMULAS_PIPELINE.md` wins on systems.
2. Read `PROGRESS.md` and continue from where it left off.
3. Follow the phase plan in `docs/spec/06_PHASE_PLAN_DETAILED.md`. Phase 0 ends with a STOP for owner visual approval.

## Phase 0 art showcase

Use Node.js 24 and Python 3 with Pillow 13. Development serves the committed sprite atlases. Python is needed to regenerate and validate them.

```sh
npm ci
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements-art.txt
npm run dev
```

Use the inspector to select a body, facing, animation and shared effect. Switch to Night to see the light masks and emissive layers. Pause and use Next frame for pose review.

- `npm run art` regenerates the runtime atlases and review sheets.
- `npm run check` validates the runtime art and regenerates the 200-combination review grid.
- `npm run build` produces the static site in `dist/`. `docker compose up --build` serves it on port 4173. Networks that use a private certificate authority can supply a trusted PEM bundle as the build secret `npm_ca`.

[Phase 0 report](PHASE_0_REPORT.md) · [Style bible](docs/art/STYLE_BIBLE.md) · [Asset manifest](ASSET_MANIFEST.md)
