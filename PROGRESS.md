# PROGRESS

## Phase 0 · High-detail art review (approved)
Owner approved Phase 0. PR #1 merged into main at `9ce3d45`.

- ✅ Added the 256 px frame, 170 px standing target, y=232 baseline, 64 px tiles and 1× camera override.
- ✅ Generated and committed front, back and right-facing Dracari Lanternguard concept grids.
- ✅ Implemented grid slicing, background removal, centering, palette quantization, strip export and validation.
- ✅ Updated the day/night showcase for one whole-body character with independent material palette controls.
- ✅ Exported and validated all 200 frames across 11 clips and four facings, plus 44 directional GIFs.
- ✅ Stabilized neutral locomotion and added independent left and corrected rear art.
- ✅ Tested 88 clip, direction and lighting combinations in Chromium.
- [Phase 0 report](PHASE_0_REPORT.md) · [Concepts](docs/art/concepts/) · [Animated previews](docs/art/previews/)

## Current phase · Phase 1 foundation

- Part 1 · Workspace, persistence, Colyseus and account auth merged in PR #2 (`9278c7d`). Browser and HTTP integration tests exercise the account gateway.
- Part 2 · Playable Hearthhold. Character creation persists race, class, two body builds, six hairstyles, and independent hair, skin, eye, and outfit palette choices. Whole-body sprites use 256 px cells, 64 px tiles, and a 1× camera.
- Hearthhold has district buildings, 15 idle residents with portrait dialogue, server-validated movement and position saves, interpolated player rendering, and map/world/whisper chat. Chromium covers palette preview pixels, appearance persistence, NPC dialogue and two-player movement/chat.
- Part 3 · Lighting, admin, settings and end-to-end acceptance.
- Phase 2 follows the Phase 1 gate. Stop before Phase 3.
