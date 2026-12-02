# Style v2 test

This package is for the owner’s visual approval under spec 11 §5 and spec 12 §4.

## Characters

| Actor | Reference | Review media |
| --- | --- | --- |
| Dracari Lanternguard | [Turnaround, face, and palette](lanternguard-reference.webp) | [Idle](lanternguard-idle.gif) · [Run](lanternguard-run.gif) |
| Elder Solenne | [Turnaround, face, and palette](elder-solenne-reference.webp) | [Standing cut-out](elder-solenne-stand.webp) · [Dialogue portrait](elder-solenne-dialogue.webp) |
| Gloam Wolf | [Turnaround, expressions, and palette](gloam-wolf-reference.webp) | [Run](gloam-wolf-run.gif) · [Bite](gloam-wolf-attack.gif) |

- Sculpted chibi proportions, rounded silhouettes, expressive eyes, and broad material highlights hold up at gameplay scale. Brass and amber connect the Lanternguard’s armor, Solenne’s staff, and the plaza lantern. The wolf’s cyan markings stay distinct against charcoal fur.
- Warm light comes from the upper left, with cool fill and colored rim light. Soft alpha edges and contact shadows help actors sit in the environment. The desktop Lanternguard stands roughly 103 px tall.
- Each motion study uses eight separately generated poses based on its turnaround. The sheets use 512 × 512 transparent cels, read left to right and then down. Ground contact is aligned and airborne poses retain lift. [Lanternguard idle cels](lanternguard-idle-cels.webp) · [Lanternguard run cels](lanternguard-run-cels.webp) · [Wolf run cels](gloam-wolf-run-cels.webp) · [Wolf attack cels](gloam-wolf-attack-cels.webp)

## Hearthhold

The same 1920 × 1080 composition puts the brass Last Lantern above the broad stone terrace. Painted paving, moss, and puddles establish the ground. Cut-out crates and a lamppost cast soft contact shadows in front of the backdrop. Daylight uses warmer stone and misty distance. Night uses blue-violet fill, amber lantern spill, and window glow. [Day](hearthhold-day-1920.webp) · [Night](hearthhold-night-1920.webp) · [Transparent prop sheet](hearthhold-props-alpha.webp)

## Interface

Midnight glass, restrained brass trim, and painted icons carry across the desktop and landscape phone HUDs. Resource colors and circular skill gems help players scan. The phone layout gives combat controls more room and reduces the quest tracker to one line. The UI kit pairs Noto Serif headings with Noto Sans and Noto Sans Thai. [Desktop 1920 × 1080](hud-desktop-1920.webp) · [Phone 1080 × 540](hud-phone-1080.webp) · [UI kit](ui-kit.webp) · [Transparent materials](ui-materials-alpha.webp) · [Transparent icons](ui-icons-alpha.webp)


## Front-end UI

| Screen | Desktop · 1920 × 1080 | Phone · 1280 × 640 |
| --- | --- | --- |
| Title | [Meadow and bilingual wordmark](01-title-1920.webp) | |
| Login | [Guest entry and account card](02-login-1920.webp) | |
| Character select | [Outdoor stage and character slots](03-character-select-1920.webp) | [Landscape layout](03-character-select-phone.webp) |
| Class line-up | [All six base classes](04-class-lineup-1920.webp) | |
| Character creation | [Appearance tabs and name validation](05-character-create-1920.webp) | |
| Wardrobe | [Outfit grid and category rail](06-wardrobe-1920.webp) | |
| Front-end UI kit | [Glass, controls, inputs, and item rarities](07-front-end-ui-kit-1920.webp) | |

The meadow puts the brass Last Lantern across the valley and carries through to the login backdrop. The outdoor stage and the wardrobe terrace leave room for an approximately two-thirds-height chibi preview with a soft ground shadow.

Kanit headings and Noto Sans Thai body text put Thai first. English class names appear as secondary labels, and the original bilingual wordmark uses a display serif. Frosted sky glass keeps busy scenery legible. Midnight glass anchors selected tabs and character nameplates. Cyan marks confirmation, amber marks purchases and special actions, and muted red marks destructive actions. Icons share the painted upper-left light direction. Rarity labels and lock badges accompany the item-card colors.

The comparison pairs the current combined entry page and character form with their proposed screens. Wardrobe is a new screen. [Current build and Style v2 side by side](front-end-comparison.webp)
