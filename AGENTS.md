# Agent instructions
- Specs live in `docs/spec/` (00–12). Read all of them before working. `LAST_LANTERN_FULL_PROMPT.md` is the same content in one file.
- Always read and update `PROGRESS.md` at the start and end of every task.
- Follow the current phase and approval gates in `PROGRESS.md`. Art precedence: spec 12 (UI) = spec 11 > spec 10 > spec 09 > older art rules.
- Commit sprite sheets to `docs/art/` and link them in `PHASE_0_REPORT.md`.
- **Spec 10 (`10_GAME_FEEL_UI_SCALE.md`) is mandatory for every gameplay/visual task**: all actors animated frame-by-frame from generated key art (never by moving one static image), small characters in a big world (player ≈ 90–110 px tall at 1080p), and a modern game HUD (no web-form UI).
- Every PR must include 1920×1080 + phone screenshots (day/night, HUD, combat) and GIFs of new animation clips.
- **Spec 11 (`11_MODERN_VISUAL_OVERHAUL.md`) is the current art direction and overrides the pixel-art rules of 08/09**: HD painted chibi characters (no pixel art), painted maps with depth/lighting/post-processing, and a premium custom UI kit. Start with the Style v2 test PR and stop for owner approval before converting the game.
- **Spec 12 (`12_FULL_UI_REDESIGN.md`) replaces every UI screen** (title, login, server select, character select/creation, wardrobe, HUD, all menus) with the modern style. Follow its gates.
- **Owner's north star (check every PR against it):** LAST LANTERN must feel like a modern open-world exploration MMO — big, beautiful, explorable world; characters with beautiful, fluid frame-by-frame move sets; beautiful, flashy skill effects (painted VFX, impact frames, hit-stop, screen shake, light). A PR that works but looks plain or dated is not done.
