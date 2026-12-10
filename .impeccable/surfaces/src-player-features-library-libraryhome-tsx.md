---
version: 2
slug: "src-player-features-library-libraryhome-tsx"
primary_target: "src/player/features/library/LibraryHome.tsx"
related_targets: ["src/player/features/library/LibraryViews.tsx","src/player/features/library/Lamp.tsx","src/player/features/player/PlaylistPlayer.tsx","src/player/features/player/BackButton.tsx","src/renderer/common/ActionDrawer.tsx","src/renderer/features/output/OutputPicker.tsx","src/renderer/app/theme.ts"]
---

# Kenku Player: Library home + player bar with Back

Replaces the earlier session cue-list brief (prompt book, numbered cues, GO). That surface was removed; this brief records what shipped in its place.

## Scope
Operate mode. Kenku Player's landing route (`/`) is the Library: the GM's Spotify library (and local playlists) as mood folders to play from. The global player bar carries a Back button. The shell sidebar holds navigation, web pages and the Discord output picker; Settings is a full-window page.

## Audience & job
A GM running an online session on a full-screen 14" MacBook, with Discord and a VTT beside it. The core job is switching the table's mood mid-scene, mostly between Spotify playlists, and undoing a wrong switch at once, while keeping effects going.

## Task & content
- Source: every visible Spotify playlist in the GM's own Spotify folders, plus local playlists as a folder at the bottom. Hidden playlists stay out (hide from a row's menu, with Undo).
- Playing: clicking a row plays it at once; clicking the live row pauses, the paused row resumes.
- Back: the previously playing playlist is marked amber and one key (B) or the Back button returns to it where it was left.
- Finding: ⌘K search over titles and folder names, flat results with folder path, arrows + Enter.
- Views: List (folder outline, default), Grid (cover cards per folder), Columns (top folders as CSS columns). Collapse state and view persist.
- Recent: a strip of recently played playlists as chips, the current one first.

## Direction contract
THESIS: A GM's audio console built around the Spotify library. Play from mood folders, read the room by its lamps, always one step from Back. It refuses a cover-art grid you browse while players wait; covers live only in the optional Grid view and the player bar.
OWN-WORLD: Navy ink layers (ground, cooler panel under the player bar, raised, raised-high), 1px rules, 6px corners. Flat lamps carry state: starting cyan (pulsing), live green, paused hollow green, previous amber, stop red; a pale running-light blue only for focus. Archivo 800 for page titles, settings sections and top-level folder names; platform sans for everything else. Status labels in small caps.
STORY: The GM sees at a glance which playlist is live, which is starting, and which Back returns to. They click a mood to switch; if it was wrong, B puts the old one back. Effects layer over the music from their own page.
FIRST VIEWPORT: Sidebar on the left (Library, Local playlists, Effects; Web pages and bookmarks; the output picker docked at the foot). In the main area a sticky header (Library, search with ⌘K, List/Grid/Columns, expand/collapse all, more), the Recent strip, then the library outline. A full-width player bar is pinned at the bottom: cover and song with a lamp + playlist subtitle and seek, transport, Back, volume.
FORM: Mood library outline with lamp states and a Back step. Evolved from the Prompt Book world (seed:bda9b5236d18c6ac); its visual language was kept, its cue/GO model was dropped.
Signature interaction: play → Back. Clicking a playlist lights it cyan and pulses until audio starts (reduced motion: steady), then green; the one it replaced turns amber, and B or the Back button returns to it.
Motion grammar: 150–240ms expo-out; lamp and wash changes, row reveals, chevrons and incoming text are the only motion.

## Unresolved
- Effects (soundboards), local playlist pages and the Spotify account/playlist pages are not yet restyled to the world; they still carry stock card shadows.
