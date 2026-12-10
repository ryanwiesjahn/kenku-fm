import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import { RootState } from "../../app/store";
import { playPause } from "../playlists/playlistPlaybackSlice";
import { trackImage } from "../spotify/spotifyApi";
import { useSpotify } from "../spotify/SpotifyProvider";

/**
 * Controls for whatever the player bar is showing: one of Kenku's playlists,
 * or Spotify when it was started last. Shared by the bar, the media keys and
 * the remote API so they always act on the same thing.
 */
export type PlayerControls = {
  setPlaying: (playing: boolean) => void;
  next: () => void;
  previous: () => void;
  /** Seconds */
  seek: (to: number) => void;
  stop: () => void;
};

export function usePlayerControls(local: {
  next: () => void;
  previous: () => void;
  seek: (to: number) => void;
  stop: () => void;
}): PlayerControls {
  const dispatch = useDispatch();
  const {
    active,
    setPlaying: spotifySetPlaying,
    next: spotifyNext,
    previous: spotifyPrevious,
    seek: spotifySeek,
  } = useSpotify();

  const setPlaying = useCallback(
    (playing: boolean) => {
      if (active) {
        spotifySetPlaying(playing);
      } else {
        dispatch(playPause(playing));
      }
    },
    [active, spotifySetPlaying, dispatch]
  );

  return useMemo(
    () => ({
      setPlaying,
      next: active ? spotifyNext : local.next,
      previous: active ? spotifyPrevious : local.previous,
      seek: active ? spotifySeek : local.seek,
      stop: active ? () => spotifySetPlaying(false) : local.stop,
    }),
    [
      active,
      setPlaying,
      spotifyNext,
      spotifyPrevious,
      spotifySeek,
      spotifySetPlaying,
      local.next,
      local.previous,
      local.seek,
      local.stop,
    ]
  );
}

export type NowPlaying = {
  source: "kenku" | "spotify";
  /** Whether there's anything loaded to control */
  hasTrack: boolean;
  title?: string;
  /** Artists for Spotify, the playlist for Kenku */
  subtitle?: string;
  /** Spotify only: the song's album */
  album?: string;
  artwork?: string;
  /** The page of the playlist that's playing */
  link?: string;
  playing: boolean;
  /** Seconds */
  duration: number;
  /** Seconds */
  getProgress: () => number;
  /**
   * What's being switched to, until it starts playing: the playlist as the
   * title, then the track or how it starts
   */
  incoming?: { title: string; subtitle?: string; artwork?: string };
};

export function useNowPlaying(): NowPlaying {
  const spotify = useSpotify();
  const local = useSelector((state: RootState) => state.playlistPlayback);
  const localIncoming = useSelector((state: RootState) => {
    const id = state.playlistPlayback.incoming?.trackId;
    const track = id ? state.playlists.tracks[id] : undefined;
    const playlistId = state.playlistPlayback.queue?.playlistId;
    const playlist = playlistId
      ? state.playlists.playlists.byId[playlistId]?.title
      : undefined;
    return track
      ? playlist
        ? { title: playlist, subtitle: track.title }
        : { title: track.title }
      : undefined;
  }, shallowIncoming);
  const localPlaylistTitle = useSelector((state: RootState) =>
    local.queue
      ? state.playlists.playlists.byId[local.queue.playlistId]?.title
      : undefined
  );

  if (spotify.active) {
    const track = spotify.playback?.track_window.current_track;
    const playlistId =
      spotify.context?.playlistId &&
      spotify.context.uri === spotify.playback?.context?.uri
        ? spotify.context.playlistId
        : undefined;
    return {
      source: "spotify",
      hasTrack: Boolean(track),
      title: track?.name,
      subtitle: track?.artists.map((artist) => artist.name).join(", "),
      album: track?.album?.name || undefined,
      artwork: track ? trackImage(track) : undefined,
      link: playlistId ? `/spotify/playlist/${playlistId}` : undefined,
      playing: spotify.playing,
      duration: Math.floor((spotify.playback?.duration ?? 0) / 1000),
      getProgress: () => Math.floor(spotify.getPosition() / 1000),
      // A Kenku track being started takes over from Spotify once it plays
      incoming: localIncoming ?? spotify.incoming,
    };
  }

  return {
    source: "kenku",
    hasTrack: Boolean(local.playback),
    title: local.track?.title,
    subtitle: localPlaylistTitle,
    link: local.queue ? `/playlists/${local.queue.playlistId}` : undefined,
    playing: local.playing,
    duration: local.playback?.duration ?? 0,
    getProgress: () => local.playback?.progress ?? 0,
    incoming: localIncoming,
  };
}

function shallowIncoming(
  a?: { title: string; subtitle?: string },
  b?: { title: string; subtitle?: string }
) {
  return a?.title === b?.title && a?.subtitle === b?.subtitle;
}

/** Re-render every interval while `enabled`, for progress that isn't in state */
export function useTicker(enabled: boolean, interval = 500) {
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    const id = setInterval(() => setTick((tick) => tick + 1), interval);
    return () => clearInterval(id);
  }, [enabled, interval]);
}
