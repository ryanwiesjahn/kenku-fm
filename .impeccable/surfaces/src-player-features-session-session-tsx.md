---
version: 1
slug: "src-player-features-session-session-tsx"
primary_target: "src/player/features/session/Session.tsx"
related_targets: ["src/player/features/player/Player.tsx","src/renderer/app/theme.ts"]
---

# Kenku Player: session cue list (Home replacement) + GO bar

## Scope
Operate mode. Kenku Player's landing route (`/`) becomes the session cue list. The global player bar becomes the GO bar. The library pages (Spotify, Playlists, Soundboards) stay where they are and get restyled only through the theme for now.

## Audience & job
A GM running an online session on a full-screen 14" MacBook, with Discord and a VTT beside it. The core job is switching the table's mood mid-scene, mostly between Spotify playlists, while keeping ambience and effects going.

## Task & content
- Cue sources: per-session setlists (the GM builds them from Spotify playlists and local playlists, and can add, reorder and annotate cues mid-session) **plus** an automatic "Library" list (every visible Spotify playlist and local playlist, numbered) for unprepped sessions.
- Firing: clicking a cue fires it at once (GO). Standby is optional: arm a cue (button, or arrow keys) and Space fires it.
- Effects: soundboard sounds stay in a side rail beside the cue list.
- Constraints: existing persisted data (`player`, `playback`, `root`) must load untouched. Setlists are a new slice added alongside it.

## Direction contract
THESIS: The GM calls the show. The session is a prompt book of numbered cues, each one a mood, lit standby or GO. It refuses the category default, a dark cover-art library grid that you browse while players wait.
OWN-WORLD: Blue running-light ground (deep navy-blue ink layers, cooler side panels). Cue lamps do the state jobs: standby amber, GO/live green, stop/error red, all flat with no glow. Cue numbers set in a heavy self-hosted grotesk (Archivo 800). Everything else uses the platform sans. 6px corners, 1px rules between cues, a prompt-book margin column carrying Q-numbers and lamps.
STORY: The GM sees at a glance which cue is live, which is on standby, and what's next. They click a cue to switch or arm the next one, then press Space on the beat. Effects layer over the music from the rail.
FIRST VIEWPORT: The sidebar and tab bar stay in place. In the main area, a header with the setlist name, a setlist switcher and add-cue. Below it, a cue list on the left (~2/3 width): margin Q-number, lamp, title and note, source, status. Effects rail on the right (~380px). A full-width GO bar is pinned at the bottom: a large GO button naming the standby cue, now-playing with seek, transport, volume.
FORM: Prompt Book (theatre stage manager's prompt book and cue calls), position 1 on my ordered list, taken as IMPECCABLE'S PICK over the roll. seed:bda9b5236d18c6ac
Signature interaction: standby → GO. An armed cue lights amber in the margin, and GO turns its lamp green, while the incoming cue pulses until audio starts (reduced motion: steady).
Motion grammar: 150–240ms expo-out; lamp state changes are the only motion.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Unresolved
- Library pages (Spotify/Playlists/Soundboards) get full own-world treatment in a later pass.
- Keyboard cue addressing by typing a Q-number: nice to have, not in this pass.
