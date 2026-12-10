import React, { createContext, useCallback, useContext, useEffect, useMemo } from "react";
import { useDispatch, useSelector, useStore } from "react-redux";

import { RootState } from "../../app/store";
import { backgrounds, isBackground } from "../../backgrounds";
import { playPause, startQueue } from "../playlists/playlistPlaybackSlice";
import { Track } from "../playlists/playlistsSlice";
import { playlistImage, playlistTrackCount } from "../spotify/spotifyApi";
import { useSpotifyLibrary } from "../spotify/SpotifyLibraryProvider";
import { useSpotify } from "../spotify/SpotifyProvider";
import { markFired, setStandby, StandbyCue } from "./cueingSlice";
import { CueSource, sourceKey } from "./sessionsSlice";

type CueContextValue = {
  /** GO: start what the cue plays, straight away */
  fire: (source: CueSource) => void;
  /** Arm a cue for GO, or clear standby */
  arm: (cue?: StandbyCue) => void;
  /** GO on whatever is armed */
  goStandby: () => void;
  /** Pause or resume a cue that's already live */
  togglePlaying: (source: CueSource) => void;
};

const CueContext = createContext<CueContextValue | null>(null);

export function useCues() {
  const context = useContext(CueContext);
  if (!context) {
    throw new Error("useCues must be used inside a CueProvider");
  }
  return context;
}

function isTyping(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT"
  );
}

export function CueProvider({
  onPlayTrack,
  onError,
  children,
}: {
  onPlayTrack: (track: Track) => void;
  onError: (message: string) => void;
  children: React.ReactNode;
}) {
  const dispatch = useDispatch();
  const store = useStore<RootState>();
  const spotify = useSpotify();
  const library = useSpotifyLibrary();
  const standby = useSelector((state: RootState) => state.cueing.standby);

  const fire = useCallback(
    (source: CueSource) => {
      const state = store.getState();
      const shuffle = state.playlistPlayback.shuffle;
      if (source.type === "spotify") {
        if (!spotify.deviceId) {
          onError("Spotify isn't connected yet. Open Spotify to sign in.");
          return;
        }
        const playlist = library.playlistsById[source.playlistId];
        const total = playlist ? playlistTrackCount(playlist) : undefined;
        spotify.play({
          contextUri: source.uri,
          name: playlist?.name ?? source.name,
          playlistId: source.playlistId,
          offset:
            shuffle && total
              ? { position: Math.floor(Math.random() * total) }
              : undefined,
          preview: {
            title: playlist?.name ?? source.name,
            subtitle: shuffle ? "Shuffled" : "Playlist",
            artwork: playlist ? playlistImage(playlist, true) : source.image,
          },
        });
      } else {
        const playlist = state.playlists.playlists.byId[source.playlistId];
        if (!playlist) {
          onError("That playlist was deleted.");
          return;
        }
        const tracks = [...playlist.tracks];
        if (tracks.length === 0) {
          onError(`“${playlist.title}” has no tracks yet.`);
          return;
        }
        const trackId =
          tracks[shuffle ? Math.floor(Math.random() * tracks.length) : 0];
        const track = state.playlists.tracks[trackId];
        if (!track) return;
        dispatch(startQueue({ tracks, trackId, playlistId: playlist.id }));
        onPlayTrack(track);
      }
      dispatch(markFired(source));
    },
    [store, spotify.deviceId, spotify.play, library.playlistsById, dispatch, onPlayTrack, onError]
  );

  const togglePlaying = useCallback(
    (source: CueSource) => {
      if (source.type === "spotify") {
        spotify.setPlaying(!spotify.playing);
      } else {
        dispatch(playPause(!store.getState().playlistPlayback.playing));
      }
    },
    [spotify.setPlaying, spotify.playing, dispatch, store]
  );

  const arm = useCallback(
    (cue?: StandbyCue) => dispatch(setStandby(cue)),
    [dispatch]
  );

  const goStandby = useCallback(() => {
    const armed = store.getState().cueing.standby;
    if (armed) fire(armed.source);
  }, [store, fire]);

  // Space is GO whenever something is on standby, as in calling a show
  useEffect(() => {
    if (!standby) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.code !== "Space" || event.repeat || isTyping(event.target)) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      goStandby();
    }
    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [standby, goStandby]);

  // Up and Down move the playhead through the running order
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (isTyping(event.target)) return;
      if (
        event.target instanceof Element &&
        event.target.closest('[role="menu"],[role="listbox"],[role="dialog"]')
      ) {
        return;
      }
      const { order, standby: armed } = store.getState().cueing;
      if (order.length === 0) return;
      event.preventDefault();
      const down = event.key === "ArrowDown";
      const current = armed ? order.findIndex((cue) => cue.key === armed.key) : -1;
      const next =
        current < 0
          ? down
            ? 0
            : order.length - 1
          : Math.min(order.length - 1, Math.max(0, current + (down ? 1 : -1)));
      const cue = order[next];
      dispatch(setStandby(cue));
      document
        .querySelector(`[data-cue-key="${CSS.escape(cue.key)}"]`)
        ?.scrollIntoView({ block: "nearest" });
    }
    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [store, dispatch]);

  const value = useMemo(
    () => ({ fire, arm, goStandby, togglePlaying }),
    [fire, arm, goStandby, togglePlaying]
  );

  return <CueContext.Provider value={value}>{children}</CueContext.Provider>;
}

export type CueState = "incoming" | "live" | "paused" | "standby" | "played" | "idle";

/** Where a cue stands in the show: going, live, armed, already called */
export function useCueState(source: CueSource): CueState {
  const spotify = useSpotify();
  const key = sourceKey(source);
  const local = useSelector((state: RootState) => {
    if (source.type !== "playlist") return undefined;
    const { queue, incoming, playing, playback } = state.playlistPlayback;
    const isQueue = queue?.playlistId === source.playlistId;
    return {
      incoming: isQueue && Boolean(incoming),
      current: isQueue && Boolean(playback),
      playing: isQueue && playing,
    };
  }, shallowLocal);
  const standby = useSelector(
    (state: RootState) => state.cueing.standby?.key === key
  );
  const played = useSelector((state: RootState) =>
    state.cueing.fired.includes(key)
  );

  if (source.type === "spotify") {
    const contextUri = spotify.playback?.context?.uri ?? spotify.context?.uri;
    if (spotify.incoming?.contextUri === source.uri) return "incoming";
    if (spotify.active && contextUri === source.uri) {
      return spotify.playing ? "live" : "paused";
    }
  } else if (local) {
    if (local.incoming) return "incoming";
    if (!spotify.active && local.current) {
      return local.playing ? "live" : "paused";
    }
  }
  if (standby) return "standby";
  if (played) return "played";
  return "idle";
}

function shallowLocal(
  a?: { incoming: boolean; current: boolean; playing: boolean },
  b?: { incoming: boolean; current: boolean; playing: boolean }
) {
  return (
    a?.incoming === b?.incoming &&
    a?.current === b?.current &&
    a?.playing === b?.playing
  );
}

export type SourceInfo = {
  title: string;
  detail: string;
  image?: string;
  /** The library page for it */
  link?: string;
  missing?: boolean;
};

/** A cue's title from already-loaded data, for lists that can't call hooks per row */
export function sourceTitle(
  source: CueSource,
  playlists: RootState["playlists"]["playlists"]["byId"],
  spotifyById: Record<string, { name: string } | undefined>
): string {
  if (source.type === "spotify") {
    return spotifyById[source.playlistId]?.name ?? source.name;
  }
  return playlists[source.playlistId]?.title ?? "Deleted playlist";
}

/** Display details for a cue's source, from the library when it's loaded */
export function useSourceInfo(source: CueSource): SourceInfo {
  const library = useSpotifyLibrary();
  const playlist = useSelector((state: RootState) =>
    source.type === "playlist"
      ? state.playlists.playlists.byId[source.playlistId]
      : undefined
  );
  if (source.type === "spotify") {
    const spotifyPlaylist = library.playlistsById[source.playlistId];
    const total = spotifyPlaylist ? playlistTrackCount(spotifyPlaylist) : undefined;
    return {
      title: spotifyPlaylist?.name ?? source.name,
      detail: total === undefined ? "Spotify" : `Spotify · ${total} ${total === 1 ? "song" : "songs"}`,
      image: spotifyPlaylist ? playlistImage(spotifyPlaylist, true) : source.image,
      link: `/spotify/playlist/${source.playlistId}`,
    };
  }
  if (!playlist) {
    return { title: "Deleted playlist", detail: "Kenku playlist", missing: true };
  }
  const count = playlist.tracks.length;
  return {
    title: playlist.title,
    detail: `Kenku · ${count} ${count === 1 ? "track" : "tracks"}`,
    image: isBackground(playlist.background)
      ? backgrounds[playlist.background]
      : playlist.background,
    link: `/playlists/${playlist.id}`,
  };
}
