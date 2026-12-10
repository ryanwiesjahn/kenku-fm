import { useCallback } from "react";
import { useStore } from "react-redux";

import { RootState } from "../../app/store";
import {
  playlistImage,
  playlistTrackCount,
  SpotifyPlaylist,
  SpotifyPlaylistTrack,
  trackImage,
} from "./spotifyApi";
import { useSpotify } from "./SpotifyProvider";

/** Playback state and controls for one playlist */
export function useSpotifyPlaylist(playlist: SpotifyPlaylist | undefined) {
  const spotify = useSpotify();
  const store = useStore<RootState>();

  const contextUri = spotify.playback?.context?.uri ?? spotify.context?.uri;
  const isCurrent = Boolean(
    playlist && spotify.active && contextUri === playlist.uri
  );
  const playing = isCurrent && spotify.playing;
  // Being switched to, and which song if one was picked
  const incoming =
    playlist && spotify.incoming?.contextUri === playlist.uri
      ? spotify.incoming
      : undefined;

  /**
   * Start the playlist. With shuffle, start at a random song and keep
   * shuffling, otherwise start at the top (or the given track).
   */
  const play = useCallback(
    (options: { shuffle?: boolean; track?: SpotifyPlaylistTrack } = {}) => {
      if (!playlist) return;
      const shuffle =
        options.shuffle ?? store.getState().playlistPlayback.shuffle;
      const total = playlistTrackCount(playlist);
      let offset: { position: number } | { uri: string } | undefined;
      if (options.track) {
        offset = { uri: options.track.uri };
      } else if (shuffle && total) {
        offset = { position: Math.floor(Math.random() * total) };
      }
      spotify.play({
        contextUri: playlist.uri,
        name: playlist.name,
        playlistId: playlist.id,
        offset,
        shuffle: options.shuffle,
        preview: options.track
          ? {
              title: options.track.name,
              subtitle: options.track.artists
                .map((artist) => artist.name)
                .join(", "),
              artwork: trackImage(options.track),
            }
          : {
              title: playlist.name,
              subtitle: shuffle ? "Shuffled" : "Playlist",
              artwork: playlistImage(playlist, true),
            },
      });
    },
    [playlist, spotify.play, store]
  );

  /** Pause or resume when it's playing, otherwise start it */
  const playPause = useCallback(() => {
    if (isCurrent) {
      spotify.setPlaying(!spotify.playing);
    } else {
      play();
    }
  }, [isCurrent, spotify.setPlaying, spotify.playing, play]);

  return {
    isCurrent,
    playing,
    /** Set while the player is switching to this playlist */
    incoming,
    ready: Boolean(spotify.deviceId),
    play,
    playPause,
  };
}
