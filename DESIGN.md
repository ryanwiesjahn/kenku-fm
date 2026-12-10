---
name: Kenku FM
description: A stage manager's prompt book for a GM's audio. Numbered cues, flat lamps on navy ink, Space is GO.
colors:
  ink-ground: "#0E1420"
  ink-panel: "#0A0F18"
  ink-raised: "#141C2B"
  ink-raised-high: "#1B2436"
  ink-rule: "#222C3E"
  ink-rule-strong: "#2F3A50"
  ink-text: "#E8ECF3"
  ink-text-secondary: "#A9B3C7"
  ink-text-muted: "#8D99B1"
  lamp-go: "#3DBE7A"
  lamp-go-hover: "#52CC8B"
  lamp-go-wash: "rgba(61, 190, 122, 0.12)"
  lamp-go-wash-high: "rgba(61, 190, 122, 0.18)"
  lamp-standby: "#F2B134"
  lamp-standby-wash: "rgba(242, 177, 52, 0.12)"
  lamp-stop: "#F0656A"
  lamp-off: "#2A3448"
  running-light: "#8FB0FF"
typography:
  cue-number:
    fontFamily: "Archivo, -apple-system, BlinkMacSystemFont, \"Segoe UI\", sans-serif"
    fontSize: "1.25rem"
    fontWeight: 800
    lineHeight: 1
    fontFeature: "\"tnum\""
  go-label:
    fontFamily: "Archivo, -apple-system, BlinkMacSystemFont, \"Segoe UI\", sans-serif"
    fontSize: "26px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "0.02em"
  headline:
    fontFamily: "Archivo, -apple-system, BlinkMacSystemFont, \"Segoe UI\", sans-serif"
    fontSize: "1.75rem"
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  title:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, Helvetica, Arial, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 600
    lineHeight: 1.35
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, Helvetica, Arial, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.5
  body-small:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, Helvetica, Arial, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.45
  label:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, Helvetica, Arial, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.4
  cue-status:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, Helvetica, Arial, sans-serif"
    fontSize: "0.6875rem"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.08em"
rounded:
  keycap: "4px"
  base: "6px"
  go: "8px"
  lamp: "50%"
spacing:
  unit: "8px"
  cue-gap: "12px"
  rail-inset: "20px"
  page-inset: "32px"
components:
  button-go:
    backgroundColor: "{colors.lamp-go}"
    textColor: "{colors.ink-ground}"
    typography: "{typography.go-label}"
    rounded: "{rounded.go}"
    height: "64px"
  button-go-hover:
    backgroundColor: "{colors.lamp-go-hover}"
  button-go-disabled:
    backgroundColor: "{colors.lamp-off}"
    textColor: "{colors.ink-text-secondary}"
  button-outlined:
    textColor: "{colors.ink-text}"
    typography: "{typography.body-small}"
    rounded: "{rounded.base}"
  button-destructive:
    backgroundColor: "{colors.lamp-stop}"
    textColor: "{colors.ink-ground}"
    rounded: "{rounded.base}"
  cue-row:
    textColor: "{colors.ink-text}"
    height: "60px"
  cue-row-standby:
    backgroundColor: "{colors.lamp-standby-wash}"
  cue-row-live:
    backgroundColor: "{colors.lamp-go-wash}"
  lamp-idle:
    backgroundColor: "{colors.lamp-off}"
    rounded: "{rounded.lamp}"
    size: "12px"
  lamp-standby:
    backgroundColor: "{colors.lamp-standby}"
    rounded: "{rounded.lamp}"
    size: "12px"
  lamp-live:
    backgroundColor: "{colors.lamp-go}"
    rounded: "{rounded.lamp}"
    size: "12px"
  effect-tile:
    backgroundColor: "{colors.ink-raised}"
    textColor: "{colors.ink-text}"
    rounded: "{rounded.base}"
    padding: "10px"
    height: "64px"
  effect-tile-playing:
    backgroundColor: "{colors.lamp-go-wash}"
  go-bar:
    backgroundColor: "{colors.ink-panel}"
    textColor: "{colors.ink-text}"
    padding: "12px 28px"
  input:
    backgroundColor: "{colors.ink-raised}"
    textColor: "{colors.ink-text}"
    rounded: "{rounded.base}"
  menu:
    backgroundColor: "{colors.ink-raised-high}"
    textColor: "{colors.ink-text}"
    rounded: "{rounded.base}"
  nav-item-selected:
    backgroundColor: "{colors.ink-raised-high}"
    textColor: "{colors.ink-text}"
    rounded: "{rounded.base}"
  keycap:
    backgroundColor: "{colors.ink-raised}"
    textColor: "{colors.ink-text-secondary}"
    rounded: "{rounded.keycap}"
---

# Design System: Kenku FM

## Overview

**Creative North Star: "The Prompt Book"**

The GM calls the show. The main surface is a stage manager's prompt book: a running order of numbered cues, each one a mood, with a margin column that carries the Q-number and a cue light. A cue sits dark, gets put on standby in amber, and goes green on GO. Everything else in the room stays in the dark blue of running lights so the lamps can be read at a glance from beside a VTT and a Discord window.

The system is flat and quiet. Depth comes from three navy ink layers and 1px rules, never from shadows on resting surfaces. Color is a signal, not decoration: if something is colored, it is telling the GM what the players hear or what fires next. The type does the same split. A heavy grotesk (Archivo 800) marks the things a GM calls out loud, the Q-numbers and GO, and the platform sans carries everything that is read rather than called.

It replaces a stock Material dark theme (lavender accent, 16px corners on everything, elevation shadows, cover-art tiles) that read as a generic media library. That look is an anti-reference.

**Key Characteristics:**
- Navy ink ground in three layers, with a cooler, darker panel for side rails and the GO bar
- Color only from flat cue lamps: amber standby, green GO/live, red stop; one blue running light for focus and selection
- Archivo 800 for Q-numbers, the GO label and page titles; platform sans for everything else
- A prompt-book margin column with a 1px rule, 1px rules between cues, 6px corners
- Motion only on state changes: 150 to 240ms expo-out, with a pulse while audio is starting
- Space is GO; the playhead advances after each GO; arrow keys arm cues

## Colors

A deep, cool navy ink with three flat lamp colors that carry every state, and one pale running-light blue reserved for focus and selection.

### Primary
- **GO Green** (lamp-go): The live cue and the primary action. Fills the GO button (with ground-colored text), lights live and incoming lamps, colors the live cue's Q-number and status label, fills the seek track, and outlines a playing effect tile. Hover lifts to **GO Green Hover** (lamp-go-hover). **GO Wash** (lamp-go-wash) tints the live or incoming cue row and a playing effect tile; **GO Wash High** (lamp-go-wash-high) is its hover and the soundboard progress fill.

### Secondary
- **Standby Amber** (lamp-standby): A cue armed for GO. Lights the lamp, colors the Q-number and the "Standby" label. **Standby Wash** (lamp-standby-wash) tints the armed row.

### Tertiary
- **Stop Red** (lamp-stop): Destructive actions and errors (the "Remove cue" menu item, the Delete confirm). Lightened to clear 4.5:1 on the raised-high menu surface (5.0:1) as well as on the ground.
- **Running Light** (running-light): Focus rings (2px outline, 2px offset), the text caret, and text selection at 32% alpha. Never a fill, never a state.

### Neutral
- **Ink Ground** (ink-ground): The content ground behind the cue list and pages; also the `html` background.
- **Ink Panel** (ink-panel): Cooler, darker layer for the effects rail, the effects drawer and the GO bar.
- **Ink Raised** (ink-raised): Rows, cards, inputs, dialogs and effect tiles sitting on the ground.
- **Ink Raised High** (ink-raised-high): Hovered or selected controls, menus, popovers, tooltips, the selected nav item.
- **Rule** (ink-rule): 1px rules between cues, card borders, dividers, the GO bar's top edge.
- **Rule Strong** (ink-rule-strong): The number-margin rule, the header's bottom rule, outlined-button and input strokes, menu and dialog borders.
- **Text** (ink-text), **Text Secondary** (ink-text-secondary), **Text Muted** (ink-text-muted): Primary, supporting and quiet text. Muted is the floor; there is nothing dimmer for text.
- **Unlit Lamp** (lamp-off): An idle lamp, slider rails, and the disabled GO fill. Not a text color.

### Named Rules
**The Lamps Only Rule.** Color comes only from the lamps on a navy ink ground. Green means live or GO, amber means standby, red means stop or destroy. Nothing else on screen gets a hue, and a lamp color is never used for decoration or branding.

**The Running Light Rule.** The blue running light marks where the keyboard is (focus, caret, selection) and nothing else.

**The 4.5 Floor Rule.** Every text token (text, secondary, muted) and every lamp used as text clears 4.5:1 on ground, panel, raised and raised-high. Muted text bottoms out at 5.4:1 on raised-high; stop red at 5.0:1. Do not add a dimmer text color or use opacity to fade text; MUI's disabled opacity is overridden for the same reason.

## Typography

**Display Font:** Archivo 800, self-hosted variable woff2 (latin subset, SIL OFL 1.1), with the platform sans as fallback
**Body Font:** The platform sans stack (-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial)

**Character:** A blunt, heavy grotesk for what gets called out loud, set against the native system sans so everything read rather than called feels like part of the OS.

### Hierarchy
- **Cue Number** (Archivo 800, 1.25rem, line-height 1, tabular figures): Q-numbers in the margin column. Colored by cue state.
- **GO Label** (Archivo 800, 26px, line-height 1, 0.02em): "GO Q5" on the GO button.
- **Headline** (Archivo 800, 1.5 to 2.25rem across h4 to h1, line-height 1.15 to 1.2, -0.01em): Page titles. The session title is h3 (1.75rem).
- **Title** (600, 1.25rem h5 / 1.0625rem h6, line-height 1.3 to 1.35): Section headings such as "Effects", dialog titles.
- **Body** (400, 0.9375rem, line-height 1.5): Default text; cue titles at 600.
- **Body Small** (400, 0.8125rem, line-height 1.45): Notes, sources, helper lines, notices. Notice copy is capped at about 560px.
- **Label** (400 to 500, 0.75rem, line-height 1.4): Captions, timestamps (tabular), effect tile state, the GO caption.
- **Cue Status** (700, 0.6875rem, 0.08em, uppercase): The status column of a cue row ("Standby", "Live", "Going…", "Paused", "Called"). Data, not a heading.

Buttons use the body font at 600 with no uppercase transform.

### Named Rules
**The Called Aloud Rule.** Archivo 800 is for Q-numbers, the GO label and h1 to h4 page titles. Labels, data, buttons, status text and everything else use the platform sans. If you wouldn't say it into a headset, it isn't in Archivo.

## Layout

The session screen is a two-column grid: the cue list (`minmax(0, 1fr)`) and a fixed 360px effects rail on the right. Below 1100px the rail leaves the grid and opens as a right-hand drawer (360px, ink panel) from an "Effects" button in the header; the drawer stops above the GO bar so GO stays reachable.

The header sits on a strong rule with a 32px side inset: the setlist title (h3), a one-line helper with the cue count, then the controls (setlist picker, Rename, Delete). New and Rename swap the controls for an inline 280px text field in place; only Delete opens a dialog.

A cue row is a six-column grid: number margin (84px), lamp (16px), title and note (flex), source (120 to 180px), status (84px), actions (132px), with a 12px column gap and a 60px minimum height. Rows are separated by 1px rules, not gaps. The GO target covers the whole row up to the actions column.

The GO bar is fixed full-width at the bottom on the ink panel, with 12px vertical and 16px / 28px horizontal padding. At 900px and up it is a grid of GO (200px, with caption and Space keycap), now playing (flex), transport (auto) and volume (200px); from 650px it drops volume and the GO caption. It publishes its height as `--player-bar-height`, and every scrolling area pads its bottom by that height plus 16 to 24px.

The effects rail lays sounds out in two equal columns with 8px gaps and a 20px inset.

Spacing follows MUI's 8px unit. Common steps are 4, 8, 12, 16, 20, 24 and 32px.

## Elevation & Depth

Flat. Resting surfaces never cast shadows. Depth is tonal: panel (darkest, cooler) for chrome, ground for content, raised for things sitting on the content, raised-high for hover, selection and floating surfaces. Edges are 1px rules. Paper elevation and button elevation are off, and MUI's paper gradient overlay is removed.

### Shadow Vocabulary
- **Floating** (`box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45)`): Menus and autocomplete listboxes only.
- **Modal** (`box-shadow: 0 24px 64px rgba(0, 0, 0, 0.55)`): Dialogs only.

### Named Rules
**The Rules Not Shadows Rule.** Separation on the page comes from 1px rules and ink layers. A shadow means the surface is floating above the page (menu, autocomplete, dialog) and is never used on rows, cards, tiles, bars or buttons.

## Shapes

One radius: 6px, on buttons, icon buttons, inputs, chips, list items, effect tiles, covers and menus. The GO button alone is 8px, because it is the largest control on screen. The Space keycap is 4px. Lamps are circles. Borders are always 1px (rule or rule-strong); a 1px inset outline stands in for a border where layout must not shift (effect tiles, the inline note field). The cue list itself is square-edged and full-bleed: rows run edge to edge with rules between them.

### Named Rules
**The Margin Column Rule.** The prompt-book margin is an 84px column, right-aligned, holding the Q-number (and a drag handle on hover in a setlist), closed by a 1px strong rule that runs the full row height. Lamps sit just outside it.

## Components

### Cue Row
The signature. A row in the running order that is also its own GO button.
- **Structure:** margin column (Q-number, drag handle on hover), lamp, title (600) over an optional note (body small, secondary), source (body small, secondary), status label, actions. No cover art.
- **States:** idle (unlit lamp, secondary Q-number, no label); standby (amber lamp, amber Q-number and label, standby wash); incoming (green lamp pulsing until audio starts, green wash, "Going…", steady under reduced motion); live (solid green lamp, green wash, "Live"); paused (hollow green lamp: a 2px green ring, "Paused"); called (unlit lamp, muted Q-number, secondary title, muted "Called").
- **Hover:** 4% text wash on idle rows; tinted rows keep their tint. Actions reveal on hover or focus-within (150ms fade) and stay visible on touch devices.
- **Actions:** an outlined "Standby" button arms the cue; on the armed row it reads "Clear". A "more" icon opens a menu (open playlist, note, move up/down, remove in stop red). Live and incoming rows hide the standby button.
- **Click:** fires the cue at once, or pauses/resumes it if it is current.

### Lamp
- **Shape:** 12px circle with a 2px border in its state color; fill matches the border except when paused (hollow).
- **Motion:** 180ms expo-out color change; incoming pulses opacity 1 to 0.35 over 0.9s; no pulse under reduced motion. Flat: no glow.

### GO Button
- **Shape:** 8px radius, 64px tall, at least 176px wide.
- **Primary:** GO green with ground-colored Archivo 800 text, labeled "GO Q5" with the standby cue's number. Below it (full bar only) a caption with the standby title and a "Space" keycap.
- **Hover:** GO green hover, 150ms expo-out.
- **Disabled:** unlit-lamp fill with secondary text and the label "GO"; caption reads "No standby".

### GO Bar
Full-width, fixed to the bottom, on the ink panel with a 1px top rule. Holds GO, now playing (title in 600, subtitle in caption; while switching it shows the incoming title in green, prefixed "Starting"), transport and volume. While audio is starting a 2px green indeterminate line runs along the top edge (static under reduced motion). The play/pause control is a 40px solid text-color circle; the seek track is green on an unlit rail; volume is text-color on an unlit rail. Playing soundboard sounds stack above as 32px outlined chips with a green-wash progress fill. Spotify cover art (48px, 6px radius) appears here, outlined in a pulsing green ring while incoming.

### Effect Tile
- **Style:** ink raised, 6px radius, 1px rule outline, 64px minimum height, title (600, 0.8125rem) over a caption ("Loop" / "Once").
- **Playing:** GO wash fill, green outline, green caption ("Looping" / "Playing"), and for one-shots a 2px green progress line along the bottom edge. Hover goes to raised-high, or GO wash high when playing.

### Buttons
- **Shape:** 6px radius, no ripple, no elevation, no uppercase, weight 600.
- **Outlined (the default secondary):** rule-strong stroke, text color; hover strokes in muted text over a 6% text wash. Used for Standby/Clear, Rename, Delete, Effects, notice actions.
- **Contained:** GO green (primary) or stop red (destructive confirm) with ground-colored text.
- **Text:** "Cancel" in inherited text color.
- **Focus:** 2px running-light outline, 2px offset.

### Inputs / Fields
- **Style:** ink raised fill, rule-strong stroke, 6px radius; hover strokes in muted text.
- **Focus:** running-light focus ring; the caret is running light.

### Menus, Popovers, Tooltips
Raised-high surface with a rule-strong 1px border, 6px radius. Menus and autocomplete carry the floating shadow; tooltips and plain popovers do not.

### Navigation
List item buttons are inset 8px from the drawer edge with 6px corners; the selected item sits on raised-high. The shell and the library pages are not yet restyled beyond what the theme provides.

## Do's and Don'ts

### Do:
- **Do** take color only from the lamps: GO green for live and GO, standby amber for armed, stop red for destructive actions and errors, on the navy ink layers.
- **Do** show cue state with the lamp, the Q-number color and the status label together: idle unlit, standby amber, incoming green pulsing (steady under reduced motion), live green, paused hollow green, called dimmed.
- **Do** keep Space as GO for the standby cue, advance standby to the next cue in the running order after each GO, and let ↑ / ↓ arm cues.
- **Do** set Q-numbers and the GO label in Archivo 800 with tabular figures, and nothing else outside h1 to h4.
- **Do** separate with 1px rules (rule between cues, rule-strong for the number margin and header) and use the 6px radius.
- **Do** animate only state changes, at 150 to 240ms with the expo-out ease (cubic-bezier(0.16, 1, 0.3, 1)), and give every animation a reduced-motion fallback.
- **Do** keep every text token at 4.5:1 or better on ground, panel, raised and raised-high, and override any library default (such as disabled opacity) that would drop below it.
- **Do** reveal row actions on hover and focus-within, and keep them visible when the device has no hover.
- **Do** make the whole cue row the GO target, and keep GO reachable above any drawer or overlay.

### Don't:
- **Don't** put cover art in cue rows.
- **Don't** use eyebrows or kickers above headings.
- **Don't** use gradient text.
- **Don't** use colored left borders or side stripes to mark state; state lives in the lamp, the number and the row wash.
- **Don't** use the display font (Archivo) in labels, buttons, data or status text.
- **Don't** put shadows on anything except menus, autocomplete listboxes and dialogs.
- **Don't** add glow to lamps or use a lamp color decoratively.
- **Don't** use the running-light blue as a fill or a state color.
- **Don't** bring back the old stock-Material recipe: lavender accent, 16px corners on everything, elevation-shadowed cards, gradients over cover art.
