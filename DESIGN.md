---
name: Landscape Print
description: Warm paper, charcoal contours and a vermilion sun.
colors:
  paper: "#f6f4ec"
  paper-subtle: "#edece3"
  ink: "#191c1c"
  body-ink: "#2d3231"
  muted-ink: "#4f5351"
  meta-ink: "#595c59"
  accent: "#ab3320"
  accent-hover: "#812816"
  vermilion: "#e44930"
  rule: "#24282338"
typography:
  body:
    fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif'
    fontSize: "100%"
    lineHeight: 1.45
  navigation:
    fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif'
    fontSize: ".9375rem"
    fontWeight: 500
  sheet-heading:
    fontFamily: 'Georgia, "Times New Roman", serif'
    fontSize: "clamp(2.5rem, 6vw, 5.25rem)"
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: "-.04em"
  intro:
    fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif'
    fontSize: "clamp(1rem, 1.27vw, 1.5rem)"
    lineHeight: 1.4
    letterSpacing: ".016em"
  footer:
    fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif'
    fontSize: ".875rem"
spacing:
  edge: "clamp(24px, 4.5vw, 100px)"
  top: "clamp(18px, 4vh, 56px)"
  navigation-gap: "clamp(20px, 2.25vw, 40px)"
  row: "10px"
components:
  icon-control:
    textColor: "{colors.ink}"
    size: "44px"
  text-link:
    textColor: "{colors.accent}"
    height: "44px"
  text-link-hover:
    textColor: "{colors.accent-hover}"
  work-row:
    textColor: "{colors.ink}"
    padding: "10px 0"
  navigation:
    textColor: "{colors.ink}"
    typography: "{typography.navigation}"
  sun:
    width: "min(11.8vw, 19vh)"
    rounded: "50%"
---

# Landscape Print

## Overview

The browser draws charcoal ridges and a vermilion sun on warm paper. Moving ink, layered mist and birds bring the scene to life. A compact row of navigation links opens the profile and projects.

## Colors

The daylight colors are declared above. Night overrides the same roles in `site.css`.

- **Ink and sun**. Body text uses charcoal. The accent highlights text links, focus and selection. The logo carries a vermilion dot. The sun transitions from `#df3e24` through `#f06442` to `#f58059`.
- **Night**. Light lettering sits on a `#161f29` sky. The moon uses `#fff3ca` and a soft glow. The footer stays light against the nearest ridge in both themes.

## Typography

The name is hand-lettered in inline SVG. A short line in Helvetica Neue sits beneath it. Work and About use serif headings with sans-serif reading text. Tabular figures keep the clock still as the seconds change.

## Layout

The header and footer share the same horizontal margins. The intro sits 34% down the viewport and moves to 32% in portrait. Work uses two columns up to a combined width of 1070px. The title, EvenFold and the repository index sit alongside three project groups. At widths up to 950px the groups follow the title in a single column. At 680px and below each description sits under its project title. About is limited to 600px.

## Depth and motion

Seven ridge layers, three banks of mist and pointer parallax create depth. Work and About lower the landscape opacity to 4.5%.

**Open sky**. The swallows follow the valley under the lettering before gliding into the mist. After five seconds of inactivity the subtitle fades, then the lettering breaks into ink and settles on the ridges. Pointer, keyboard or touch input gathers the ink back into the same strokes. The landscape-only view removes the mask and hides all controls except the return button.

**Changing light**. Day and night meet in a short amber twilight. Nearby ridges darken first, then stars appear and the moon rises. The transition runs in reverse for dawn. Swallows turn to silhouettes where their wings cross the visible sun or moon.

## Components

- The navigation starts expanded. Its close mark collapses the links into a single Menu control. A vermilion underline marks the active section.
- The theme, playback and view buttons have 44px targets. Focused controls have a 2px outline with a 4px offset.
- Each project row is a single link with a title, a short description and an arrow. Each group heading and its arrow form one link to the related organization. The organization name is available on hover and to screen readers.
- As the pointer crosses the forest, ink lifts from one ridge and gathers into fork-tailed swallows. Tapping the scene or pressing the wind button calls a larger flock. Pausing stops animation and disables the gust. Reduced motion starts paused and skips transitions.
