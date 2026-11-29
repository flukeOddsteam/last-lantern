# Phase 1 · Foundation

The playable foundation starts from the approved Phase 0 art and runs as a Vite/Phaser client, a Colyseus room host, and a Prisma-backed account gateway.

- **Accounts and storage.** Email or guest entry, verification and reset emails, refresh rotation, persistence, health checks and local SQLite/Compose PostgreSQL setup.
- **Hearthhold.** Eight race/class/body whole-body sets, six hairstyles, four material color selectors, native 256 px character cells, 64 px tiles and 1× camera. The circle of districts has buildings, animated flames and 15 residents with portrait dialogue.
- **Multiplayer.** Server-validated movement, position saves, interpolation, chat, sit/wave, reconnect and duplicate sign-in replacement.
- **World operations.** A shared 20-minute day/night clock, local lights, persisted preferences and a verified-account moderator panel for time, announcements and disconnects.

[Hearthhold screenshot](docs/screenshots/phase-1-hearthhold.png) · [Solenne dialogue](docs/screenshots/phase-1-solenne.png)

## Acceptance

| Check | Result |
|---|---|
| Build and start | Vite production build and Docker Compose PostgreSQL startup passed. A browser guest entered the Compose build and opened Solenne's portrait dialogue. |
| Multiplayer | Chromium exercised register → create → enter → move → chat, position persistence, socket reconnection and duplicate login replacement. |
| Art | Production uses the Phase 0 whole-body contract. Hair styling is flattened into the cached sprite texture before palette replacement. Validation checked 96 Hearthhold strips, hairstyle cels, 15 portraits and the approved Phase 0 art. |
| Mobile | Chromium emulated a landscape touch client. Physical-device performance remains unmeasured. |
| Account and world rules | Vitest covers auth, password reset, moderator authorization, settings persistence, the world clock and movement limits. |
| First-use feedback | The account flow shows loading status and the hub displays movement and talk controls. Meeting another player at the lantern and sending a local message is the first shared interaction. |
| Combat, economy and pacing | Phase 2 acceptance items. |

Development email is logged when SMTP is absent. Moderator access requires a verified email in the environment allowlist. The settings language switch localizes the title and clock controls. Long-form dialogue and some forms still use English.
