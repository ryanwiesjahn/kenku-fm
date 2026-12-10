---
name: Kenku FM
description: A GM's audio console built around the Spotify library. Play from mood folders, read the room by its lamps, always one step from Back.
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
  lamp-start: "#5CCBE6"
  lamp-start-wash: "rgba(92, 203, 230, 0.12)"
  lamp-start-wash-high: "rgba(92, 203, 230, 0.18)"
  lamp-standby: "#F2B134"
  lamp-standby-wash: "rgba(242, 177, 52, 0.12)"
  lamp-standby-wash-high: "rgba(242, 177, 52, 0.18)"
  lamp-stop: "#F0656A"
  lamp-off: "#2A3448"
  running-light: "#8FB0FF"
typography:
  headline:
    fontFamily: "Archivo, -apple-system, BlinkMacSystemFont, \"Segoe UI\", sans-serif"
    fontSize: "1.75rem"
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  section:
    fontFamily: "Archivo, -apple-system, BlinkMacSystemFont, \"Segoe UI\", sans-serif"
    fontSize: "1.5rem"
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  folder:
    fontFamily: "Archivo, -apple-system, BlinkMacSystemFont, \"Segoe UI\", sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 800
    lineHeight: 1.3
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
  nav-label:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, Helvetica, Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.43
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
  status:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, Helvetica, Arial, sans-serif"
    fontSize: "0.6875rem"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.08em"
rounded:
  inner: "4px"
  base: "6px"
  lamp: "50%"
spacing:
  unit: "8px"
  row-gap: "10px"
  indent: "22px"
  sidebar-width: "240px"
  page-inset: "32px"
  settings-inset: "40px"
components:
  library-row:
    textColor: "{colors.ink-text}"
    typography: "{typography.body}"
    rounded: "{rounded.base}"
    height: "40px"
    padding: "0 8px"
  library-row-starting:
    backgroundColor: "{colors.lamp-start-wash}"
  library-row-live:
    backgroundColor: "{colors.lamp-go-wash}"
  library-row-previous:
    backgroundColor: "{colors.lamp-standby-wash}"
  folder-row:
    textColor: "{colors.ink-text}"
    typography: "{typography.folder}"
    rounded: "{rounded.base}"
    height: "44px"
    padding: "0 8px"
  recent-chip:
    backgroundColor: "{colors.ink-raised}"
    textColor: "{colors.ink-text}"
    rounded: "{rounded.base}"
    height: "32px"
    padding: "0 12px 0 10px"
  recent-chip-hover:
    backgroundColor: "{colors.ink-raised-high}"
  recent-chip-live:
    backgroundColor: "{colors.lamp-go-wash}"
  lamp-idle:
    backgroundColor: "{colors.lamp-off}"
    rounded: "{rounded.lamp}"
    size: "12px"
  lamp-starting:
    backgroundColor: "{colors.lamp-start}"
    rounded: "{rounded.lamp}"
    size: "12px"
  lamp-live:
    backgroundColor: "{colors.lamp-go}"
    rounded: "{rounded.lamp}"
    size: "12px"
  lamp-previous:
    backgroundColor: "{colors.lamp-standby}"
    rounded: "{rounded.lamp}"
    size: "12px"
  search-field:
    backgroundColor: "{colors.ink-raised}"
    textColor: "{colors.ink-text}"
    rounded: "{rounded.base}"
    height: "38px"
    padding: "0 10px 0 12px"
  segmented-option:
    textColor: "{colors.ink-text-secondary}"
    rounded: "{rounded.inner}"
    height: "30px"
    padding: "0 12px"
  segmented-option-selected:
    backgroundColor: "{colors.ink-raised-high}"
    textColor: "{colors.ink-text}"
  player-bar:
    backgroundColor: "{colors.ink-panel}"
    textColor: "{colors.ink-text}"
    padding: "12px 28px"
  play-button:
    backgroundColor: "{colors.ink-text}"
    textColor: "{colors.ink-ground}"
    rounded: "{rounded.lamp}"
    size: "40px"
  back-button:
    textColor: "{colors.ink-text}"
    rounded: "{rounded.base}"
    height: "52px"
    padding: "0 14px 0 12px"
  back-button-hover:
    backgroundColor: "{colors.lamp-standby-wash}"
  nav-row:
    textColor: "{colors.ink-text-secondary}"
    typography: "{typography.nav-label}"
    rounded: "{rounded.base}"
    height: "36px"
    padding: "0 4px 0 10px"
  nav-row-hover:
    backgroundColor: "{colors.ink-raised}"
  nav-row-selected:
    backgroundColor: "{colors.ink-raised-high}"
    textColor: "{colors.ink-text}"
  nav-heading:
    textColor: "{colors.ink-text-muted}"
    typography: "{typography.status}"
    height: "32px"
  output-picker:
    textColor: "{colors.ink-text}"
    rounded: "{rounded.base}"
    height: "52px"
    padding: "0 8px 0 10px"
  output-picker-open:
    backgroundColor: "{colors.ink-raised-high}"
  settings-row:
    textColor: "{colors.ink-text}"
    padding: "18px 0"
  button-primary:
    backgroundColor: "{colors.lamp-go}"
    textColor: "{colors.ink-ground}"
    rounded: "{rounded.base}"
  button-primary-hover:
    backgroundColor: "{colors.lamp-go-hover}"
  button-outlined:
    textColor: "{colors.ink-text}"
    rounded: "{rounded.base}"
  input:
    backgroundColor: "{colors.ink-raised}"
    textColor: "{colors.ink-text}"
    rounded: "{rounded.base}"
  menu:
    backgroundColor: "{colors.ink-raised-high}"
    textColor: "{colors.ink-text}"
    rounded: "{rounded.base}"
  keycap:
    textColor: "{colors.ink-text-muted}"
    rounded: "{rounded.inner}"
    height: "20px"
---

# Design System: Kenku FM

## Overview

**Creative North Star: "The Mood Console"**

A GM's audio console built around their Spotify library. The home is the library itself, sorted into the GM's own mood folders, and a playlist plays the moment it is clicked. Every playlist carries a lamp, so the GM can tell from beside a VTT and a Discord window what the players hear, what is starting, and what was on before. The step back to that previous playlist is always one key away (B), with an amber Back button in the player bar.

The system is flat and quiet. Depth comes from navy ink layers and 1px rules, never from shadows on resting surfaces. Color is a signal, not decoration: if something has a hue, it is telling the GM what is playing, what is starting, or where Back goes. Type splits the same way. A heavy grotesk (Archivo 800) names the places you go (page titles, settings sections, top-level mood folders), and the platform sans carries everything you read or act on.

It replaces a stock Material dark theme (lavender accent, 16px corners on everything, elevation shadows, cover-art tiles) that read as a generic media library. That look is an anti-reference. Cover art appears only where it helps recognition: in the Grid view's cards and on the player bar.

**Key Characteristics:**
- Navy ink ground in layers, with a cooler, darker panel for the player bar
- Color only from flat lamps: cyan starting, green live, hollow green paused, amber previous (where Back returns), red stop; one pale blue running light for focus and selection
- Archivo 800 for page titles, settings sections and top-level folder names; platform sans for everything else
- The library as a folding outline: 1px guide rules at each indent, lamps carried up to collapsed folders
- 6px corners, 1px rules, small-caps status labels
- Motion only on state changes: 150 to 240ms expo-out, with a pulse while audio is starting
- Space pauses and resumes, B goes back, ⌘K finds a playlist

## Colors

A deep, cool navy ink with flat lamp colors that carry every playback state, and one pale running-light blue reserved for focus and selection.

### Primary
- **GO Green** (lamp-go): Live. Lights the live lamp (solid) and the paused lamp (hollow ring), colors the "Live" and "Paused" labels, fills the seek track and primary buttons (Connect, Start) with ground-colored text, colors active shuffle/repeat icons, a playing web page's speaker icon, the connected Discord dot and a selected output. **GO Green Hover** (lamp-go-hover) is the primary button's hover. **GO Wash** (lamp-go-wash) tints the live row, chip or card; **GO Wash High** (lamp-go-wash-high) is its hover and the progress fill of a playing effect chip.

### Secondary
- **Starting Cyan** (lamp-start): Switching to it, until its audio plays. The pulsing lamp and "Starting" label, the incoming title in the player bar, the pulsing 2px ring on the cover, the 2px loading line along the player bar's top edge, and "Connecting" for Discord. **Starting Wash** (lamp-start-wash) tints the starting row and is the loading line's track; **Starting Wash High** (lamp-start-wash-high) is its hover.
- **Previous Amber** (lamp-standby): What was playing before, where Back returns. The "Previous" lamp and label, and the Back button's undo icon. **Previous Wash** (lamp-standby-wash) tints the previous row and is the Back button's hover fill; **Previous Wash High** (lamp-standby-wash-high) is the previous row's hover.

### Tertiary
- **Stop Red** (lamp-stop): Errors and destructive confirms, through the theme's error palette. Clears 5.0:1 on raised-high.
- **Running Light** (running-light): Focus rings (2px outline; 2px offset outside, -2px inset on full-row targets), the caret, text selection at 32% alpha, the search field's focus border, the active search result's outline and the underline under matched search text. Never a fill, never a state.

### Neutral
- **Ink Ground** (ink-ground): The content ground behind the library, settings and pages; the sidebar's ground; the sticky headers; the `html` background.
- **Ink Panel** (ink-panel): The cooler, darker layer under the player bar. At 85% it backs the action buttons on a grid card.
- **Ink Raised** (ink-raised): Things sitting on the ground: idle recent chips, inputs, the search field, the address field, dialogs, the sidebar's title-bar strip, hovered nav rows.
- **Ink Raised High** (ink-raised-high): Selected and floating: the selected nav row and settings index item, the selected layout option, menus, popovers, tooltips, hovered chips, the open output picker.
- **Rule** (ink-rule): 1px rules between top-level folders, between settings rows, under the recent strip and notices, under the page bar, above the player bar and the output picker.
- **Rule Strong** (ink-rule-strong): Sticky header bottoms, settings section rules, folder indent guides, outlined buttons, inputs, the Back button, output picker and layout toggle strokes, keycaps, menu and dialog borders.
- **Text** (ink-text), **Text Secondary** (ink-text-secondary), **Text Muted** (ink-text-muted): Primary, supporting and quiet text. Muted is the floor; there is nothing dimmer for text.
- **Unlit Lamp** (lamp-off): An idle lamp, the Discord dot when disconnected, an unselected output, slider rails, the Back icon when disabled. Not a text color.

### Named Rules
**The Lamps Only Rule.** Color comes only from the lamps on a navy ink ground. Cyan means starting, green means live (hollow when paused), amber means previous and Back, red means stop or destroy. Nothing else gets a hue, and a lamp color is never used for decoration or branding.

**The Running Light Rule.** The pale blue running light marks where the keyboard is (focus, caret, selection, the active search result) and nothing else. Starting cyan is a lamp, not a focus color; never swap them.

**The 4.5 Floor Rule.** Every text token and every lamp used as text clears 4.5:1 on ground, panel, raised and raised-high. Muted text bottoms out at 5.4:1 on raised-high, stop red at 5.0:1, starting cyan and previous amber at 8.2:1. Do not add a dimmer text color or use opacity to fade text; MUI's disabled text maps to muted for the same reason.

## Typography

**Display Font:** Archivo 800, self-hosted variable woff2 (latin subset, SIL OFL 1.1), with the platform sans as fallback
**Body Font:** The platform sans stack (-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial)

**Character:** A blunt, heavy grotesk for the names of places, set against the native system sans so everything read or clicked feels like part of the OS.

### Hierarchy
- **Headline** (Archivo 800, 1.75rem, line-height 1.2, -0.01em): Page titles as h1 ("Library", "Settings"), set with the h3 recipe. h1 to h4 share the Archivo recipe from 2.25rem down to 1.5rem.
- **Section** (Archivo 800, 1.5rem, line-height 1.2, -0.01em): Settings sections (Discord, Playback, Web pages, Audio, Remote), over a strong rule.
- **Folder** (Archivo 800, 1.0625rem, line-height 1.3): Top-level folder names in List and Columns. In Grid the top-level section heading steps up to 1.25rem.
- **Title** (600, 1.0625rem, line-height 1.3 to 1.35): Nested folder headings in Grid; h6.
- **Body** (400, 0.9375rem, line-height 1.5): Default text. Playlist titles in rows at 500, nested folder names and settings labels at 600.
- **Nav Label** (500, 0.875rem): Sidebar rows (600 when selected), the settings index, the Back title (600), grid card titles (600), output picker menu items.
- **Body Small** (400, 0.8125rem, line-height 1.45): Row details (track counts, folder path, "n playlists"), settings help (max 520px), notices (max 560px), recent chips and layout options (600).
- **Label** (400 to 500, 0.75rem, line-height 1.4): Captions, the now-playing subtitle, tabular timestamps, the "Back to" caption, the output's subtitle.
- **Status** (700, 0.6875rem, 0.08em, uppercase): Lamp state labels ("Starting", "Live", "Paused", "Previous"), the "Recent" label, sidebar section headings ("Web"), output-menu server names. Data and section labels, never above a heading.

Buttons use the body font at 600 with no uppercase transform.

### Named Rules
**The Place Names Rule.** Archivo 800 is for page titles, settings sections and top-level folder names: the places a GM goes. Playlist titles, nested folders, labels, data, buttons and status text use the platform sans.

## Layout

The window is a 240px sidebar on ink ground (with a 52px title-bar strip on ink raised holding the settings button) and the content area to its right. A full-width player bar is fixed along the bottom on ink panel. It publishes its height as `--player-bar-height`, and every scrolling page pads its bottom by that height plus 24px.

**Library.** A 32px side inset (20px below the md breakpoint). A sticky header on ground closes with a strong rule: h1 "Library" (hidden below 760px), a search field (flex 240px, max 460px, 38px) with ⌘ K keycaps, then at the right a List / Grid / Columns segmented toggle, expand all, collapse all and a more menu. Below it, the recent strip (32px chips, 6px gaps, 14px vertical padding, scrolls sideways, closed by a rule), then any notice, then the view.
- **List** (default): an outline. Rows are a grid of chevron (18px), lamp (14px), title (flex), detail (auto), status (84px) and actions (76px) with a 10px column gap; the detail column drops below 1100px. Playlist rows are 40px, top-level folder rows 44px. Each level indents 22px, with a 1px strong guide rule down the open folder. Top-level folders are separated by 1px rules.
- **Grid**: each folder a section of cover cards, `repeat(auto-fill, minmax(148px, 1fr))` with 16px gaps; top-level sections 28px apart with rules between them, nested sections indented behind a strong left rule.
- **Columns**: top folders as CSS columns (250px column width, 28px gap), each headed by a 40px folder row over a strong rule, with 34px rows inside.
- **Search**: replaces the view with one flat list of 40px results (lamp, title, folder path joined by ›, status). Arrow keys move the active result, Enter plays it, Escape clears.

**Player bar.** 8px vertical, 16px / 28px horizontal padding, at least 88px tall (`bottomBarHeight`, shared with the sidebar's output strip so their top rules line up). Now playing leads with the playlist: lamp + playlist name (700), then the song (secondary) · album (muted), then seek; artists are left out. From 650px it is a grid of now playing (flex: cover and the lines above), transport, Back, and from 900px volume (200px), with 24px column gaps. Below 650px it stacks transport and Back over now playing. Playing effects stack above as chips with 8px gaps.

**Sidebar.** Its own panel surface (`ink.panel`, the player bar's colour) with a 1px rule against the pages. Navigation rows (Library, Local playlists, Effects), then a "Web" heading with a + button, open pages, a rule, and bookmarks. The output picker is docked at the bottom in an 88px strip behind a 1px rule and its menu opens upward. Rows are inset 8px from the edges.

**Web pages.** A page bar runs across the top above the page (back, forward, reload, address field, bookmark toggle, close), closed by a 1px rule. Top tabs are gone; open pages live in the sidebar.

**Settings.** A full-window page over the content area. A sticky header (40px inset, 24px below md) holds the h1 and the version, closed by a strong rule. There is no Done button: while settings is open the sidebar's gear becomes a close ×, and Esc or picking anything in the sidebar also closes it. Below, a sticky 160px section index (hidden below 1000px) with 48px gap to the content column (max 760px). Sections are 40px apart. A row is label and help on the left, control on the right (32px column gap), 18px vertical padding, separated by 1px rules; sliders and wide fields stack the control under the label.

Spacing follows MUI's 8px unit. Common steps are 4, 6, 8, 10, 12, 16, 20, 24, 28, 32 and 40px.

## Elevation & Depth

Flat. Resting surfaces never cast shadows. Depth is tonal: panel (darkest, cooler) for the player bar, ground for content and the sidebar, raised for things sitting on the content, raised-high for hover, selection and floating surfaces. Edges are 1px rules. Paper elevation and button elevation are off, and MUI's paper gradient overlay is removed. Sticky headers sit on ground, so they read as part of the page, not a layer over it.

### Shadow Vocabulary
- **Floating** (`box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45)`): Menus and autocomplete listboxes only.
- **Modal** (`box-shadow: 0 24px 64px rgba(0, 0, 0, 0.55)`): Dialogs only.

### Named Rules
**The Rules Not Shadows Rule.** Separation on the page comes from 1px rules and ink layers. A shadow means the surface is floating above the page (menu, autocomplete, dialog) and is never used on rows, cards, chips, bars or buttons.

## Shapes

One radius: 6px, on buttons, icon buttons, inputs, chips, rows, cards, nav rows, the Back button, the output picker and menus. Inner pieces nested inside a 6px shape step down to 4px: keycaps, the layout toggle's options, and cover art inside grid cards. Lamps are circles; so is the play button. Borders are always 1px (rule or rule-strong); keycaps alone carry a 2px bottom edge.

### Named Rules
**The Guide Rule.** Nesting is drawn, not just indented: every open folder runs a 1px strong rule down the left of its children (List, Columns) or along its left edge (Grid). Indents are 22px a level in List and 16px in Columns.

## Components

### Lamp
The signature. One light per playlist, read the same everywhere it appears (rows, chips, cards, search, the player bar subtitle).
- **Shape:** a 12px circle with a 2px border in its state color (8px with a 1.5px border in chips, cards, the player bar and Grid folder headings); fill matches the border except paused, which is hollow.
- **States:** idle (unlit); starting (cyan, pulsing opacity 1 to 0.35 over 0.9s, steady under reduced motion); live (green); paused (hollow green ring); previous (amber).
- **Status label:** beside the lamp in rows, the state in status type and the lamp color ("Starting", "Live", "Paused", "Previous"). Idle shows nothing.
- **Folders:** an open folder shows no lamp; a collapsed folder shows the lamp of what is inside it, starting or live first, then previous.
- **Motion:** 180ms expo-out color change. Flat: no glow.

### Library Row
- **Structure:** chevron slot, lamp, title (500), detail (body small, muted, tabular), status, actions. 40px, 6px radius, inset 8px plus 22px per level.
- **States:** idle is transparent with a 4% text wash on hover; starting, live/paused and previous rows take their lamp's wash, stepping to the high wash on hover.
- **Click:** the whole row up to the actions plays the playlist; on the live row it pauses, on the paused row it resumes; a starting row ignores clicks.
- **Actions:** "open playlist" and "more" (Open, Hide from library) icon buttons reveal on hover or focus-within (150ms fade) and stay visible on touch devices. Hiding shows a snackbar with Undo at the top center, clear of the player bar.

### Folder Row
44px at the top level (folder type), 40px nested (600 sans). A chevron that rotates 90° when open (200ms), the inside-lamp when collapsed, "n playlists" in muted body small. Clicking toggles it; collapse state persists. Local playlists are a folder at the bottom of the library.

### Recent Chip
32px, 6px radius, body small at 600, an 8px lamp before the title. Idle sits on raised with a rule stroke, hover goes to raised-high with a strong stroke. A chip in a lamp state drops its stroke and takes the lamp's wash. Clicking plays it, or pauses/resumes the live one. The strip is labeled "Recent" in muted status type.

### Grid Card
8px padding (12px bottom), 6px radius, a square cover at 4px radius, title at 600 / 0.875rem, then the detail or, when lit, an 8px lamp and the state in the lamp color at 600. Idle is transparent and goes to raised with a rule stroke on hover; a lit card takes its wash and a 1px stroke in the lamp color. The more button reveals at the top right on an 85% panel backdrop.

### Search Field
38px, raised fill, strong stroke, 6px radius, muted search icon, ⌘ K keycaps at the end. Hover strokes in muted; focus-within strokes in running light. It is a combobox over the results list.

### Keycap
20px tall (18px inside the Back caption), 4px radius, 1px strong stroke with a 2px bottom, muted text at 0.6875rem / 500. Marks a keyboard shortcut; never a button.

### Layout Toggle
A segmented group: a 1px strong stroke with 2px padding around 30px options (0.8125rem, 600, 4px radius). The selected option is text on raised-high; others are secondary text and go to text on hover.

### Player Bar
Full-width, fixed to the bottom, on the ink panel with a 1px rule on top.
- **Now playing:** a 48px cover (6px radius, Spotify only), the song title in 600, then a subtitle line: an 8px lamp (live or paused), the playlist name in 600 text color, and "· artists". Clicking the block opens the playing playlist (raised hover). Empty state: "Nothing playing. Click a playlist to start it."
- **Switching:** the title shows the incoming playlist in starting cyan with "Starting · …" under it, the cover takes a 2px pulsing cyan ring (1.2s), and a 2px cyan indeterminate line runs along the bar's top edge on a starting-wash track. All steady under reduced motion. New titles slide up 6px and fade in over 240ms.
- **Transport:** shuffle, previous, a 40px solid text-color play/pause circle with ground icon (white on hover, raised-high when disabled), next, repeat. Active shuffle and repeat are green.
- **Seek:** 4px green track on an unlit rail, 10px thumb growing to 14px while dragged, tabular times either side. **Volume:** text color on an unlit rail with a 12px thumb, 112px wide.
- **Effects:** playing effects stack above as 32px outlined chips over a raised track with a green-wash-high progress fill.
- **Keys:** Space pauses and resumes, B goes back.

### Back Button
The one-step undo for a mood change.
- **Shape:** 52px tall, 160 to 240px wide on the full bar, 6px radius, 1px strong stroke.
- **Content:** an amber undo icon, then (full bar) a muted "Back to" caption with a B keycap over the previous playlist's title at 600 / 0.875rem. Below 900px only the title shows.
- **Hover:** previous wash fill with a 45% amber stroke, 150ms expo-out.
- **Disabled:** unlit icon and muted "Nothing to go back to".

### Navigation (Sidebar)
- **Nav Row:** 36px, inset 8px, 6px radius, a 20px icon slot (16px favicons at 3px radius), nav-label text. Idle is secondary text, hover raised fill with text color, selected raised-high with text color at 600. Trailing actions (close, more) reveal on hover, focus-within or selection; a status slot (a playing page's speaker, green, or muted when muted) always shows.
- **Nav Heading:** 32px, muted status type ("Web") with a + icon button at the right, 16px above.
- **Settings button:** an icon button in the title-bar strip, raised-high while Settings is open.

### Output Picker
Where the players hear it, docked at the foot of the sidebar.
- **Shape:** 52px, 6px radius, 1px strong stroke, inside an 8px padded strip behind a top rule.
- **Content:** a headphones icon, the channel name (0.8125rem, 600) over the server or connection state (label, muted), an 8px connection dot (green when Discord is connected and a channel is joined, cyan pulsing while connecting, unlit otherwise) and a chevron that flips when open (200ms).
- **Menu:** opens upward at the picker's width. Server names in muted status type with an 18px server icon, then channels as 36px items with an 8px dot (green when selected), "This computer", a divider and "Discord settings…".

### Settings Row
Label (600) with optional help (body small, secondary, max 520px) on the left and the control on the right, 32px apart, 18px vertical padding, a 1px rule below. Sliders and wide fields stack under the label. The section index items are 34px nav-label buttons with raised-high marking the section in view.

### Buttons
- **Shape:** 6px radius, no ripple, no elevation, no uppercase, weight 600.
- **Contained primary:** GO green with ground-colored text (Connect); hover GO green hover.
- **Outlined (the default secondary):** rule-strong stroke, text color; hover strokes in muted text over a 6% text wash. Used for notice actions.
- **Icon buttons:** 6px radius, theme default icon color, 6% text-wash hover.
- **Focus:** 2px running-light outline, 2px offset.

### Inputs / Fields
- **Style:** ink raised fill, rule-strong stroke, 6px radius; hover strokes in muted text. The page bar's address field is 32px with the same recipe.
- **Focus:** running-light stroke or focus ring; the caret is running light.

### Menus, Popovers, Tooltips
Raised-high surface with a rule-strong 1px border, 6px radius. Menus and autocomplete carry the floating shadow; tooltips and plain popovers do not.

## Do's and Don'ts

### Do:
- **Do** take color only from the lamps: cyan for starting, green for live and paused (hollow), amber for previous and Back, red for destructive actions and errors, on the navy ink layers.
- **Do** show playback state with the lamp, the status label and the row wash together, and carry the lamp up to a collapsed folder.
- **Do** keep Back one key away (B) and amber, and keep Space as pause/resume.
- **Do** make the whole row the play target, short of its actions, and let a second click pause or resume the live playlist.
- **Do** set page titles, settings sections and top-level folder names in Archivo 800, and nothing else.
- **Do** separate with 1px rules (rule between rows and sections, rule-strong for sticky headers, strokes and indent guides) and use the 6px radius, 4px for pieces nested inside it.
- **Do** animate only state changes, at 150 to 240ms with the expo-out ease (cubic-bezier(0.16, 1, 0.3, 1)), and give every animation a reduced-motion fallback.
- **Do** keep every text token at 4.5:1 or better on ground, panel, raised and raised-high, and override any library default (such as disabled opacity) that would drop below it.
- **Do** reveal row actions on hover and focus-within, and keep them visible when the device has no hover.
- **Do** pad every scrolling page by the player bar's height so its last row clears the bar.

### Don't:
- **Don't** put cover art in List or Columns rows; covers belong to Grid cards and the player bar.
- **Don't** use eyebrows or kickers above headings.
- **Don't** use gradient text.
- **Don't** use colored left borders or side stripes to mark state; state lives in the lamp, the label and the row wash. The 1px strong guide rule for nesting is neutral, never a lamp color.
- **Don't** use the display font (Archivo) in playlist titles, labels, buttons, data or status text.
- **Don't** put shadows on anything except menus, autocomplete listboxes and dialogs.
- **Don't** add glow to lamps or use a lamp color decoratively.
- **Don't** use the running-light blue as a fill or a state color, or the starting cyan as a focus color.
- **Don't** bring back the old stock-Material recipe: lavender accent, 16px corners on everything, elevation-shadowed cards, gradients over cover art.

## Effects and local playlists

**Effects.** One page: every soundboard is a folding section (Archivo name, "n sounds", lamp when collapsed and something inside plays; collapse persists). Sounds are 76px pads in an auto-fill grid (min 188px, 8px gaps) on a left guide rule. A whole pad fires or stops its sound; playing pads take the go wash and border, a one-shot fills left to right with go-wash-high and shows time left, a loop reads "Loop". Loop, volume (popover slider) and ⋯ reveal on hover. Find a sound with ⌘K, Enter fires the first match. Drop audio on a board to add it, on the page to make a board per folder. Removing a sound offers Undo; deleting a board confirms.

**Local playlists.** A list of 44px rows like the Library (lamp, name, track count, status, open and ⋯ on hover); clicking plays, dragging reorders, dropping files on a row adds them. The playlist page has a sticky header with back, a primary Play that always shuffles (Pause/Resume while it's on), Add tracks and ⋯; tracks are 40px numbered rows whose number becomes the lamp when current. Removing a track offers Undo; deleting a playlist confirms.

**Everywhere.** Right-click opens the same menu as a row's ⋯. Dialogs use outlined fields and change nothing until Save. Undo snackbars sit at the top, clear of the player bar.
