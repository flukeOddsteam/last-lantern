# Phase 1 · Foundation

Phase 1 delivers the account gateway, playable Hearthhold, and world operations. It uses 256 px whole-body sprites, 64 px tiles, and a 1× camera.

[Title screen](docs/screenshots/phase-1-title.png) · [Plaza by day](docs/screenshots/phase-1-plaza-day.png) · [Plaza by night](docs/screenshots/phase-1-plaza-night.png)

| Check | Result |
|---|---|
| Phase scope | Registration, guest entry, verification and reset, character creation, Hearthhold, portrait dialogue, world lighting, admin, settings, and chat are available. |
| Build and launch | SQLite setup and Vite production build passed. The browser entered the hub through the live server. |
| Art | Validation covered the approved Phase 0 sprites and 96 Hearthhold character strips, 20 hairstyle cels, and 15 portraits. |
| Multiplayer | Two browsers registered or joined as guests, entered, moved, and chatted. Movement persisted. An interrupted socket reconnected and a second login replaced the original session. |
| Mobile | Chromium landscape touch emulation loaded and played Hearthhold at native canvas resolution. Physical-device FPS remains unmeasured. |
| Pacing and economy | Phase 2 acceptance. |
| First use | The title flows into character selection and an asset loading screen. Movement and nearby dialogue controls are visible in the hub. |
| Shared play | Two players can meet under the Last Lantern and see the same phase and each other's messages. |
| Automated checks | Vitest, Chromium end-to-end tests, art validation, type checking, lint, and formatting passed. |
| Known limits | The Thai and English filter uses a curated word list and may mask literal uses of Thai terms. The admin allowlist requires verified email. Language settings cover the main controls and NPC dialogue. |

The server shares a 20-minute clock through room state. At night the personal light follows the local player and the Last Lantern illuminates the plaza. The moderator panel lists online players and accepts `/time`, `/announce`, and `/kick`. Moderators can also enter these commands in the chat box.

## Hearthhold visual follow-up

The playable canvas fills the viewport at 1× with an overlaid HUD. Houses stand 288 px high. Grass, dirt paths, and plaza stone use neighboring material samples along curved edges. Districts and residents have separate visual footprints, with collision-aware name label placement. At night a 94% darkness layer is cut into soft pools by the personal lantern, Last Lantern, campfire, and torches. Flames are drawn over the darkness.
