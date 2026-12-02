# 12 — Full UI Redesign (every screen, front-end to in-game)

Status: **mandatory**, extends spec 11. Precedence: spec 12 (UI) = spec 11 > 10 > 09 > older art rules.
Owner request (2 Dec 2026): every interface in the game — title/login, server select, character select,
character creation, wardrobe, HUD and every menu — must be replaced with the new modern style. Nothing
from the old UI may remain visible once the conversion is done.

## 1. Target feel

The reference is a modern **3D-look anime chibi MMO on mobile/PC** (bright, airy, premium, friendly):

- Full-bleed **painted scene backgrounds** behind front-end screens (sunlit meadow, big tree, sky, distant
  islands/waterfalls), with a live layer: drifting clouds, swaying grass, sun bloom, petals/fireflies.
- Characters shown **large and close** on front-end screens (character select / creation / wardrobe:
  the chibi fills 55–70 % of screen height, standing on the painted ground with a contact shadow and an
  idle animation).
- UI is **light and soft**: rounded rectangles (radius 14–24 px), frosted/translucent white or midnight
  glass panels, thin gold or sky-blue accent lines, soft drop shadows, pill-shaped primary buttons with a
  bright gradient (sky-blue → cyan for confirm, warm amber for purchase/special).
- Back arrow + screen title at top-left (e.g. "← เลือกตัวละคร"), currency bar top-right, tab rail on the
  right side, primary action button bottom-right. Thai text first; English secondary.
- Round icon buttons with painted icons (not emoji, not flat clip-art), small red dot for notifications.
- Motion everywhere: panels slide/fade in (180–260 ms, ease-out-back for buttons), hover glow, press
  squash, tab underline slides, numbers count up. Respect `prefers-reduced-motion`.
- Do **not** copy any existing game's logo, mascot, characters, icons or layouts pixel-for-pixel. Match
  the feel, build our own LAST LANTERN identity (brass + warm amber lantern light + sky blue).

## 2. Screen list (all must be redesigned)

Front-end
1. **Boot / loading** — painted splash with the Last Lantern logo, progress bar shaped like a lantern
   wick filling with light, rotating Thai tips.
2. **Title screen ("แตะหน้าจอเพื่อเริ่ม")** — wide painted vista (golden meadow, huge tree, Hearthhold
   lantern far away), animated sky; the **LAST LANTERN: ม่านแสงสุดท้าย** logo (painted brass/amber,
   bilingual); right-side round buttons: บัญชี, ประกาศ, ซ่อมแซมไฟล์ (Repair), ตั้งค่า; server/version line
   at bottom; ambient music.
3. **Login / account** — glass card over the title scene: guest play, email/password, (OAuth buttons as
   placeholders only), remember me, Thai/English toggle, terms link. Clear error states.
4. **Server select** — list cards with status dot (ว่าง / หนาแน่น / เต็ม), recommended tag, ping, "my
   characters on this server" avatars.
5. **Character select** — painted outdoor stage; the selected character stands big in the middle and plays
   idle → a short "selected" flourish; left column of slot cards (portrait, name, class icon, level),
   "+" create slot, delete (with confirm + typed name), "เข้าเกม" pill button bottom-right.
6. **Class showcase / character creation** — all classes standing together on a painted scene (group shot
   style) with class icons floating above them; click one to focus it (camera push-in, others dim). Then
   creation: body/face/eyes/hair style/hair colour/skin/voice tabs on the right with swatches, live preview
   with rotate (drag) and zoom, random button, name input with validation, class skill preview video/GIF.
7. **Opening cutscene** — letterboxed, Thai subtitles first, skip button top-right ("แตะเพื่อข้าม").

In-game
8. **HUD (desktop + phone)** — keep the Style v2 HUD from PR #14 as the base, then align to this spec:
   portrait + HP/MP/EXP top-left, minimap round frame top-right with coordinates and map name, compact
   menu icon row, quest tracker left, chat bottom-centre with tabs, skill wheel bottom-right (phone:
   virtual joystick bottom-left, big attack button, 4–6 skill buttons arcing around it, auto-battle toggle),
   floating damage numbers and burst labels in painted style.
9. **Wardrobe / appearance** — large character preview left/centre, category rail on the right
   (ชุด, ทรงผม, หมวก, หน้า, ปาก, หลัง, พาหนะ, ท่าทาง), grid of rounded item cards with rarity glow and
   lock icon, "สวมใส่" / "ได้รับ" buttons, near/far camera and restore buttons, currencies top-right.
10. **Inventory & equipment**, 11. **Skills / talents**, 12. **Quest journal**, 13. **World map**,
14. **Shop / NPC trade**, 15. **Crafting**, 16. **Party / guild / friends**, 17. **Mail**,
18. **Settings** (graphics, audio, controls, language), 19. **NPC dialogue** (big portrait cut-in,
name plate, choice buttons), 20. **Death / respawn**, 21. **Level-up / reward popups**,
22. **Notifications / toasts**, 23. **Tooltips** (item compare), 24. **Confirm dialogs**.

Every screen gets a desktop 1920×1080 and phone landscape layout. Touch targets ≥ 48 px on phone.

## 3. UI kit (build once, reuse everywhere)

- Tokens in one file (CSS custom properties): colours, radii, shadows, blur, spacing (4-pt grid), type
  scale, motion durations/easings, z-layers.
- Components: Panel (glass light / glass dark), Window (title bar + close), Tab rail (vertical + horizontal),
  Pill button (primary/secondary/danger/purchase), Round icon button (with badge), Slot card, Item card
  (rarity frames: common grey, uncommon green, rare blue, epic purple, legendary amber), Progress bar
  (HP/MP/EXP/cast), Currency chip, Toast, Tooltip, Modal, Input, Toggle, Slider, Dropdown, Swatch grid,
  Avatar frame, Skill button with cooldown sweep.
- Painted assets: generated images (allowed by spec 11) cut into 9-slice frames, icons as transparent
  PNG/WebP at 2× resolution, one consistent light direction (upper left).
- Fonts: Kanit or Prompt for Thai headings, Noto Sans Thai / Noto Sans for body, one display serif for the
  logo only. Self-host the fonts.
- Accessibility: contrast ≥ 4.5:1 for body text, focus rings, full keyboard and gamepad navigation,
  UI scale setting 80–130 %.

## 4. Workflow and gates

1. **Add to the Style v2 approval PR (#14)**: painted mocks for screens 2 (title), 3 (login),
   5 (character select), 6 (class line-up + creation) and 9 (wardrobe), desktop + one phone mock, plus an
   updated UI kit sheet. Mocks only, no code. Stop for owner approval.
2. After approval: implement the UI kit + front-end flow (screens 1–7) as a real, playable flow in the
   web build. One PR, screenshots of every screen (desktop + phone) and a GIF of the full flow.
3. Then convert in-game UI (8–24) in small PRs (≤ 5 screens each), deleting the old CSS/components as
   each screen is replaced. Final PR includes a checklist proving no old UI remains.

## 5. Acceptance

- Side-by-side screenshot of each screen old vs new in the PR.
- No placeholder rectangles, default browser controls, emoji icons or system fonts visible.
- Thai text never clips; long Thai names tested.
- 60 fps on a mid laptop at 1080p; front-end assets lazy-loaded; first screen < 3 s on broadband.
- Playwright tests updated for the new flow (title → login(guest) → server → character select → create →
  enter world).
