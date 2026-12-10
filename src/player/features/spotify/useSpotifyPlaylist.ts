import { useCallback } from "react";
import { useStore } from "react-redux";

import { RootState } from "../../app/store";
import { playlistTrackCount, SpotifyPlaylist } from "./spotifyApi";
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

  /**
   * Start the playlist. With shuffle, start at a random song and keep
   * shuffling, otherwise start at the top (or the given track).
   */
  const play = useCallback(
    (options: { shuffle?: boolean; trackUri?: string } = {}) => {
      if (!playlist) return;
      const shuffle =
        options.shuffle ?? store.getState().playlistPlayback.shuffle;
      const total = playlistTrackCount(playlist);
      let offset: { position: number } | { uri: string } | undefined;
      if (options.trackUri) {
        offset = { uri: options.trackUri };
      } else if (shuffle && total) {
        offset = { position: Math.floor(Math.random() * total) };
      }
      spotify.play({
        contextUri: playlist.uri,
        name: playlist.name,
        playlistId: playlist.id,
        offset,
        shuffle: options.shuffle,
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
    ready: Boolean(spotify.deviceId),
    play,
    playPause,
  };
}
