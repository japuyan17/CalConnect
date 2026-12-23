# Design System

Berkeley-inspired, built as tokens in `apps/mobile/src/theme/index.ts`. Change tokens there, not in screens.

## Palette

| Token | Hex | Use |
|---|---|---|
| `berkeleyBlue` | `#003262` | Headers, primary buttons, headings |
| `californiaGold` | `#FDB515` | Accents, secondary button, selected highlights on blue |
| `founders` | `#3B7EA1` | Secondary informational color |
| `lawrence` | `#00B0DA` | Optional highlights and charts |
| `medalist` | `#C4820E` | Borders on gold elements |
| `pacific` | `#46535E` | Secondary text and labels |
| `bayFog` | `#DDD5C7` | Dividers, illustrations |
| `surface` | `#F7F5F0` | App background (warm off-white) |

Contrast checks (WCAG AA needs 4.5:1 for body text): white on Berkeley Blue 12.9, gold on Berkeley Blue 7.2, body text on surface 13.4, muted text on surface 5.1, danger on white 6.5, success on white 5.1. Never put gold text on white.

## Typography

- Headings and the wordmark: **Fraunces** (a warm, collegiate serif).
- Body, buttons and forms: **Inter**.
- Both are free Google Fonts, bundled with the app. They are chosen to feel academic and Berkeley-adjacent; they are not Berkeley's licensed brand typefaces. If your org gets access to the official brand fonts, swap the names in `src/theme/index.ts` (`fonts`) and load them in `app/_layout.tsx`.
- Four sizes only: title 28, heading 20, body 15, caption 13.

## Dark mode

Palettes live in `src/theme/index.ts` (`light` and `dark`). Components read colors with `useTheme()`; never import raw hex values into screens. The theme follows the device setting and can be switched with the header toggle (saved per browser or device). Dark mode is deep Berkeley navy with gold selections, cyan and teal avatars, and a blue-to-cyan hero. All text pairs meet WCAG AA (4.5:1).

## Principles

- One primary action per screen (blue button); gold is for the secondary or celebratory action.
- Minimum 48 px touch targets; every control has an accessibility label or role.
- Plain language, no jargon. Errors say what to do next.
- Max content width 640 px so the web build stays readable.

## Multi-college theming

Colors are Berkeley's while Berkeley is the only active school. To theme per school, add `colors` to the `schools` document and have the app read them at sign-in; screens already reference tokens, so only `theme/index.ts` needs to become dynamic.

## Brand use

This uses Berkeley's color palette only. The Cal/Berkeley logos, wordmarks, and seal are protected, so this repo contains none. If CalConnect is a registered student organization, ask your org advisor or the campus brand office what you may use and whether the app name needs a disclaimer such as "not an official UC Berkeley service". The name "CalConnect" itself may conflict with existing campus programs, so check before publishing to app stores.

## Figma handoff

Create Figma styles named after the tokens above. Design with the components in `src/components/ui.tsx` (Button, Input, Card, Chip, Badge) so what ships matches what is designed.
