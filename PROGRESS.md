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

## Phase 1 · Foundation implementation

- Part 1 · Workspace, persistence, Colyseus and account auth implemented. Browser and HTTP integration tests exercise the account gateway.
- Part 2 · Account UI, saved character creation with palette previews, Hearthhold district navigation, multiplayer movement, chat and emotes implemented. Chromium covers registration through two-player chat and position save.
- Part 4 · Hearthhold district props, 15 idle townsfolk with portrait dialogue, and distinct whole-body sprites for the four Human/Dracari and Lanternguard/Emberweaver pairings. Creation previews the chosen pairing and its palette.
- Part 3 · Shared 20-minute day/night clock, personal and plaza lights, saved settings, and verified-account moderator controls for time, announcements and disconnects implemented.
- Part 5 · Added the second body option, six hairstyles, asset validation, reconnect and duplicate-login acceptance, and Compose verification. [Phase 1 report](PHASE_1_REPORT.md).
- All slices are on stacked review branches. GitHub API access is required to open the PRs from this environment.

## Current phase · Phase 2 combat and first biome

- Start with authoritative combat and the Hearthhold training loop.
- Stop before Phase 3.
