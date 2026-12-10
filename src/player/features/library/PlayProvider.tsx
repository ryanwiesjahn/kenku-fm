import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useDispatch, useSelector, useStore } from "react-redux";

import { RootState } from "../../app/store";
import { playPause, startQueue } from "../playlists/playlistPlaybackSlice";
import { Track } from "../playlists/playlistsSlice";
import { playlistImage, playlistTrackCount } from "../spotify/spotifyApi";
import { useSpotifyLibrary } from "../spotify/SpotifyLibraryProvider";
import { useSpotify } from "../spotify/SpotifyProvider";
import { isPlaySource, PlaySource, sourceKey, spotifySource } from "./source";

export type HistoryEntry = { source: PlaySource };

type PlayContextValue = {
  /** Switch to a playlist now, crossfading as the settings say */
  play: (source: PlaySource) => void;
  /** Pause or resume whatever the player bar is showing */
  togglePlaying: () => void;
  /** What was playing before the current playlist: where Back returns to */
  previous?: HistoryEntry;
  /** Start the previous playlist again, the same as playing it */
  back: () => void;
  /** Most recent first, the current playlist included */
  recent: PlaySource[];
  /** Empty the Recent strip */
  clearRecent: () => void;
};

const PlayContext = createContext<PlayContextValue | null>(null);

export function usePlay() {
  const context = useContext(PlayContext);
  if (!context) {
    throw new Error("usePlay must be used inside a PlayProvider");
  }
  return context;
}

const RECENT_KEY = "library.recent";
const MAX_RECENT = 8;

function loadRecent(): PlaySource[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
    return Array.isArray(value) ? value.filter(isPlaySource) : [];
  } catch {
    return [];
  }
}

/** Typing, or on a control that Space or B already means something to */
function isBusyTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT" ||
    target.tagName === "BUTTON" ||
    target.closest(
      '[role="button"],[role="slider"],[role="menu"],[role="dialog"],[role="option"]',
    ) !== null
  );
}

/** The playlist the player is on, or switching to */
export function useCurrentSource(): { source?: PlaySource; incoming: boolean } {
  const spotify = useSpotify();
  const library = useSpotifyLibrary();
  const local = useSelector(
    (state: RootState) => {
      const { queue, incoming, playback } = state.playlistPlayback;
      return {
        playlistId: queue?.playlistId,
        incoming: Boolean(incoming),
        current: Boolean(playback),
      };
    },
    (a, b) =>
      a.playlistId === b.playlistId &&
      a.incoming === b.incoming &&
      a.current === b.current,
  );

  const named = (uri: string) => {
    const source = spotifySource(uri);
    if (source?.type !== "spotify") return source;
    const name =
      library.playlistsById[source.playlistId]?.name ??
      (spotify.context?.uri === uri ? spotify.context.name : undefined) ??
      "";
    return { ...source, name };
  };

  if (spotify.incoming?.contextUri) {
    return { source: named(spotify.incoming.contextUri), incoming: true };
  }
  if (local.incoming && local.playlistId) {
    return {
      source: { type: "playlist", playlistId: local.playlistId },
      incoming: true,
    };
  }
  if (spotify.active) {
    const uri = spotify.playback?.context?.uri ?? spotify.context?.uri;
    return { source: uri ? named(uri) : undefined, incoming: false };
  }
  if (local.current && local.playlistId) {
    return {
      source: { type: "playlist", playlistId: local.playlistId },
      incoming: false,
    };
  }
  return { incoming: false };
}

export function PlayProvider({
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

  const play = useCallback(
    (source: PlaySource) => {
      const state = store.getState();
      const shuffled = state.playlistPlayback.shuffle;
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
            shuffled && total
              ? { position: Math.floor(Math.random() * total) }
              : undefined,
          preview: {
            title: playlist?.name ?? source.name,
            subtitle: shuffled ? "Shuffled" : "Playlist",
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
          tracks[shuffled ? Math.floor(Math.random() * tracks.length) : 0];
        const track = state.playlists.tracks[trackId];
        if (!track) return;
        dispatch(startQueue({ tracks, trackId, playlistId: playlist.id }));
        onPlayTrack(track);
      }
    },
    [
      store,
      spotify.deviceId,
      spotify.play,
      library.playlistsById,
      dispatch,
      onPlayTrack,
      onError,
    ],
  );

  const togglePlaying = useCallback(() => {
    if (spotify.active) {
      spotify.setPlaying(!spotify.playing);
    } else if (store.getState().playlistPlayback.playback) {
      dispatch(playPause(!store.getState().playlistPlayback.playing));
    }
  }, [spotify.active, spotify.setPlaying, spotify.playing, dispatch, store]);

  // --- History ------------------------------------------------------------
  // Watched rather than recorded in play(), so switching from any page, the
  // remote or Back itself all count

  const current = useCurrentSource();
  const currentKey = current.source ? sourceKey(current.source) : undefined;
  const [previous, setPrevious] = useState<HistoryEntry>();
  const [recent, setRecent] = useState<PlaySource[]>(loadRecent);

  const lastSource = useRef<PlaySource>();

  useEffect(() => {
    if (!current.source || !currentKey) return;
    const before = lastSource.current;
    if (before && sourceKey(before) !== currentKey) {
      setPrevious({ source: before });
    }
    lastSource.current = current.source;
    const source = current.source;
    setRecent((list) => {
      const next = [
        source,
        ...list.filter((item) => sourceKey(item) !== currentKey),
      ].slice(0, MAX_RECENT);
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      return next;
    });
    // Only a change of playlist counts, not every new render of the same one
  }, [currentKey]);

  const clearRecent = useCallback(() => {
    localStorage.removeItem(RECENT_KEY);
    setRecent([]);
  }, []);

  const back = useCallback(() => {
    if (previous) play(previous.source);
  }, [previous, play]);

  // Space pauses and resumes, B goes back
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.repeat || event.altKey || event.ctrlKey || event.metaKey)
        return;
      if (isBusyTarget(event.target)) return;
      if (event.code === "Space") {
        event.preventDefault();
        togglePlaying();
      } else if (event.key === "b" || event.key === "B") {
        event.preventDefault();
        back();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [togglePlaying, back]);

  const value = useMemo(
    () => ({ play, togglePlaying, previous, back, recent, clearRecent }),
    [play, togglePlaying, previous, back, recent, clearRecent],
  );

  return <PlayContext.Provider value={value}>{children}</PlayContext.Provider>;
}

export type PlayState = "incoming" | "live" | "paused" | "previous" | "idle";

/** By sourceKey: whether a playlist is starting, playing, paused, where Back goes, or none */
export function usePlayStateOf(): (key: string) => PlayState {
  const spotify = useSpotify();
  const { source, incoming } = useCurrentSource();
  const { previous } = usePlay();
  const localPlaying = useSelector(
    (state: RootState) => state.playlistPlayback.playing,
  );
  const currentKey = source ? sourceKey(source) : undefined;
  const previousKey = previous ? sourceKey(previous.source) : undefined;
  const playing = spotify.active ? spotify.playing : localPlaying;

  return useCallback(
    (key: string) => {
      if (key === currentKey) {
        if (incoming) return "incoming";
        return playing ? "live" : "paused";
      }
      if (key === previousKey) return "previous";
      return "idle";
    },
    [currentKey, previousKey, incoming, playing],
  );
}
