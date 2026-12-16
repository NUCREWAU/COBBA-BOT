# COBBA BOT design

The product name is always **COBBA BOT**, in capitals. Public pages never name a customer and never mention a form vendor.

## Tokens

Taken from the marketing home.

| Token | Value | Use |
| --- | --- | --- |
| Background | `#050505` | App and marketing night sections |
| Text | `#FFFFFF` | Primary text on night |
| Soft text | `rgba(255,255,255,0.66)` | Leads |
| Accent | `#F26B1D` | Buttons, kickers, ready |
| Accent glow | `#FFB68A` | Gradient end |
| Danger | `#FF5A4E` | Red-item counts and NO |
| YES | `#E2B340` | Checklist YES |
| N/A | `#1D6FB8` | Checklist N/A |
| Paper | `#FAFAF8` | Light sections |
| Ink | `#0B0B0C` | Text on paper |
| Paper line | `#E6E4DE` | Light borders |
| Footer | `#08080A` | Footer ground |

Radius is 20px on cards, 999px on pills. The faint grid is 96px. Glass cards use `rgba(255,255,255,0.035)`, a 1px white line at 10% opacity, and backdrop blur. Hover lifts a card 6px and adds the orange glow `0 0 0 1px rgba(242,107,29,0.4), 0 18px 50px rgba(242,107,29,0.15)`.

## Type

- Space Grotesk for headings and big numbers.
- Inter for body.
- Instrument Serif italic, with the orange gradient clipped to the glyphs, for the one accent word in a large heading.
- Small uppercase monospace for kickers such as `01 // WHY COBBA BOT`.

## Motion

Float, blink, pulse, scan, caret, orbit rings, and the partner marquee. `prefers-reduced-motion` turns them off.

## Components

- Pill buttons. The accent button is orange with a glow and near-black text.
- Glass cards for the mobilisation board and the why-grid.
- Initials tile when a headshot is not stored. Headshots are not in the sample.
- Status pills: YES gold, NO red, N/A blue, blank “To fill”.
- READY is an orange pill. NOT READY is a red outline. The red count is `#FF5A4E`.

## Rules

- One orange italic word per large heading.
- Mobile layout starts at 390px: one column, stacked filters, the corner tip hidden so it does not cover the page.
- Partner marks on this build are wordmarks. The original PNG logos were not in the upload.
- The pack destination is operational data. Show it on the candidate detail, never on the marketing site.
- Build Mobe Pack stays disabled until the pack route can build a PDF and send mail. The button does not call the route.
