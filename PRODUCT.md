# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

Electron desktop app (React + MUI in Chromium views). Its design language is web, not native macOS; macOS is the only OS the current users run it on.

## Users

A game master and a few friends who are also GMs. They run tabletop RPG sessions online over Discord. The app is shared within that small group and is not publicly released.

Their job during a session is to set and change the audio mood (music, ambience, effects) for players in a Discord voice call. They do this alongside running the game itself: a VTT, notes, rules and the conversation. Audio is a side task that has to happen fast and without much attention.

## Product Purpose

Kenku FM sends audio into a Discord voice call. This fork adds a built-in Spotify player to Kenku Player, and Spotify is now the source these users rely on most during play. The app is succeeding when a GM can move the table from one scene's mood to the next in a moment, always knows what the players are hearing, and never has to leave the game to manage audio.

## Positioning

A GM's audio desk for Discord. It puts the GM's own Spotify library, local playlists and soundboards in one place and sends them straight into the voice call through the GM's own bot. Players don't need any extra setup, and there's no screen-share audio hack.

## Operating Context

- Live online TTRPG sessions in a Discord voice call. Kenku FM sits beside a VTT and other session tools, often in a smaller window.
- The GM glances at it and acts quickly between other tasks. Switching scenes (exploration → combat → tavern) is the moment that matters.
- Setup (Discord bot token, choosing a server and channel, outputs) happens once, outside of play.
- Prep between sessions (building playlists and soundboards) happens, but it is secondary to live use.

## Capabilities and Constraints

- Sources: built-in Spotify player (primary), local playlists with track transitions and folder import, soundboards (one-shot and looping SFX), built-in browser tabs for web audio (YouTube etc.), external OS audio inputs.
- Output: Discord voice through a user-supplied bot; multiple outputs; optional local output for streaming.
- Optional HTTP remote API (used by the Stream Deck plugin). Compatibility with it is **not** a binding constraint for this fork.
- Spotify playback relies on Widevine through Castlabs Electron. It works on macOS and Windows; Linux is limited.
- **Binding:** existing saved data must keep loading after any redesign. That covers redux-persist state under the keys `root` (renderer: tabs, bookmarks, outputs, settings) and `player` / `playback` (Kenku Player: playlists, soundboards, playback). Changes to data shape need migrations, never resets.
- Staying mergeable with upstream (owlbear-rodeo/kenku-fm) is **not** a constraint. The fork can diverge freely.
- Current pain: switching moods takes too many steps. The stock Material look feels generic and dated, not like a GM's tool.

## Brand Commitments

None binding. The "Kenku FM" name and the existing owl icon come from upstream and the user has not committed to keeping them. Rebranding is open.

## Evidence on Hand

- `docs/example.png`: screenshot of the upstream interface.
- No testimonials, user counts or public claims exist, and none should be invented.

## Product Principles

1. **The session comes first.** Every interaction has to work in a glance and one or two actions while the GM is busy running the game.
2. **Always show what the players hear.** What's live, from which source and at what volume should be readable at any moment.
3. **Switching mood is the core action.** Changing scenes should be the fastest, most direct path in the app, not a trip through browsing.
4. **Spotify is a first-class source.** It sits level with local playlists and soundboards. It is not an add-on tab.
5. **Never lose the GM's library.** Saved playlists, soundboards and settings survive every change.
