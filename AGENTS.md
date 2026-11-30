# Agent instructions
- Specs live in `docs/spec/` (00–10). Read all of them before working. `LAST_LANTERN_FULL_PROMPT.md` is the same content in one file.
- Always read and update `PROGRESS.md` at the start and end of every task.
- Follow the current phase and approval gates in `PROGRESS.md`. The art override in spec 09 takes precedence over older art rules.
- Commit sprite sheets to `docs/art/` and link them in `PHASE_0_REPORT.md`.
- **Spec 10 (`10_GAME_FEEL_UI_SCALE.md`) is mandatory for every gameplay/visual task**: all actors animated frame-by-frame from generated key art (never by moving one static image), small characters in a big world (player ≈ 90–110 px tall at 1080p), and a modern game HUD (no web-form UI).
- Every PR must include 1920×1080 + phone screenshots (day/night, HUD, combat) and GIFs of new animation clips.
