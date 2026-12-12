import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useDispatch, useSelector, useStore } from "react-redux";

import { RootState } from "../../app/store";
import {
  playPause as playPauseLocal,
  Repeat,
  shuffle as setShuffle,
} from "../playlists/playlistPlaybackSlice";
import {
  loadSpotifySdk,
  spotifyFetch,
  SpotifyPlaybackState,
  SpotifyPlayer,
  SpotifyTrack,
  trackImage,
} from "./spotifyApi";
import { SpotifyLibraryProvider } from "./SpotifyLibraryProvider";
import { stepToward } from "../playlists/volumeGlide";

/** What a switch is heading to, shown until it starts playing */
export type SpotifyIncoming = {
  /** Set when a playlist (or album) is being started */
  contextUri?: string;
  /** Set when a specific song is being started */
  trackUri?: string;
  title: string;
  subtitle?: string;
  artwork?: string;
};

function incomingTrack(
  track: SpotifyTrack | undefined,
  contextUri?: string
): SpotifyIncoming | undefined {
  if (!track) return undefined;
  return {
    contextUri,
    trackUri: track.uri,
    title: track.name,
    subtitle: track.artists.map((artist) => artist.name).join(", "),
    artwork: trackImage(track),
  };
}

export type SpotifyPlayOptions = {
  /** A playlist (or album) URI to play */
  contextUri: string;
  /** Shown in the player bar */
  name?: string;
  /** Set for playlists, to list them as recently played */
  playlistId?: string;
  /** Where to start, a track index or URI. Starts at the top when not set. */
  offset?: { position: number } | { uri: string };
  /** Where to start within that track, to pick up where it was left */
  positionMs?: number;
  /** Turn shuffle on or off before playing, otherwise keep the setting */
  shuffle?: boolean;
  /** Shown while switching, defaults to the context's name */
  preview?: Omit<SpotifyIncoming, "contextUri" | "trackUri">;
};

type SpotifyContextValue = {
  /** undefined while the stored login is still being checked */
  loggedIn?: boolean;
  /** Set once the SDK has registered Kenku FM as a Spotify Connect device */
  deviceId?: string;
  playback?: SpotifyPlaybackState;
  /** Whether Spotify, rather than a Kenku playlist, owns the player controls */
  active: boolean;
  /** Playing state, updated as soon as play/pause is pressed */
  playing: boolean;
  /** The context Kenku last started, for showing what's playing */
  context?: { uri: string; name?: string; playlistId?: string };
  /** What's being switched to, until it starts playing */
  incoming?: SpotifyIncoming;
  /** Current position in ms, worked out from the last state update */
  getPosition: () => number;
  login: (clientId: string) => Promise<void>;
  logout: () => Promise<void>;
  play: (options: SpotifyPlayOptions) => void;
  setPlaying: (playing: boolean) => void;
  next: () => void;
  previous: () => void;
  /** Seek to a position in seconds */
  seek: (seconds: number) => void;
  recentPlaylistIds: string[];
};

const FADE_STEP_MS = 50;
/** Fade back in anyway if the new track hasn't started by then */
const START_TIMEOUT_MS = 5000;
/** Like Kenku playlists, previous restarts the track after this long */
const RESTART_THRESHOLD_MS = 5000;
const RECENT_KEY = "spotify.recentPlaylists";
const MAX_RECENT = 12;

const REPEAT_STATES: Record<Repeat, string> = {
  off: "off",
  playlist: "context",
  track: "track",
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function loadRecent(): string[] {
  try {
    const value = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

const SpotifyContext = createContext<SpotifyContextValue | null>(null);

export function useSpotify() {
  const context = useContext(SpotifyContext);
  if (!context) {
    throw new Error("useSpotify must be used inside a SpotifyProvider");
  }
  return context;
}

/**
 * Hosts the Spotify Web Playback SDK for the whole player app so playback
 * keeps going when navigating between pages.
 *
 * The SDK plays audio inside this view, and Kenku FM already captures this
 * view's audio and forwards it to Discord, so Spotify gets streamed with no
 * extra wiring.
 *
 * Spotify shares the player bar with Kenku's own playlists: whichever was
 * started last is "active" and gets the bar's controls, and starting one
 * pauses the other. Volume, mute, shuffle, repeat and the transition settings
 * are shared.
 */
export function SpotifyProvider({
  onError,
  children,
}: {
  onError: (message: string) => void;
  children: React.ReactNode;
}) {
  const [loggedIn, setLoggedIn] = useState<boolean>();
  const [deviceId, setDeviceId] = useState<string>();
  const [playback, setPlayback] = useState<SpotifyPlaybackState>();
  const [player, setPlayer] = useState<SpotifyPlayer>();
  const [active, setActive] = useState(false);
  const [pendingPlaying, setPendingPlaying] = useState<boolean>();
  const [context, setContext] = useState<SpotifyContextValue["context"]>();
  const [incoming, setIncoming] = useState<SpotifyIncoming>();
  const [recentPlaylistIds, setRecentPlaylistIds] = useState(loadRecent);

  const store = useStore<RootState>();
  const dispatch = useDispatch();

  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;
  const report = useCallback((e: unknown) => {
    onErrorRef.current(e instanceof Error ? e.message : String(e));
  }, []);

  const activeRef = useRef(false);
  const activate = useCallback(
    (value: boolean) => {
      activeRef.current = value;
      setActive(value);
      // Take over from Kenku's own playlists
      if (value && store.getState().playlistPlayback.playing) {
        dispatch(playPauseLocal(false));
      }
    },
    [store, dispatch]
  );

  /** Kenku's volume as Spotify should play it */
  const targetVolume = useCallback(() => {
    const { muted, volume } = store.getState().playlistPlayback;
    return muted ? 0 : volume;
  }, [store]);

  // Where playback was at the last state update, to tick the progress bar
  const positionRef = useRef({ position: 0, at: 0, paused: true, duration: 0 });
  const getPosition = useCallback(() => {
    const { position, at, paused, duration } = positionRef.current;
    if (paused) return position;
    return Math.min(position + performance.now() - at, duration || Infinity);
  }, []);

  useEffect(() => {
    window.player.spotifyGetAccessToken().then(
      (token) => setLoggedIn(Boolean(token)),
      () => setLoggedIn(false)
    );
  }, []);

  useEffect(() => {
    if (!loggedIn) {
      return;
    }

    let cancelled = false;
    let instance: SpotifyPlayer | undefined;
    let wasPlaying = false;

    loadSpotifySdk()
      .then(() => {
        if (cancelled) return;
        instance = new window.Spotify.Player({
          name: "Kenku FM",
          volume: targetVolume(),
          getOAuthToken: (callback) => {
            window.player
              .spotifyGetAccessToken()
              .then((token) => token && callback(token));
          },
        });

        instance.addListener("ready", ({ device_id }) =>
          setDeviceId(device_id)
        );
        instance.addListener("not_ready", () => setDeviceId(undefined));
        instance.addListener(
          "player_state_changed",
          (state: SpotifyPlaybackState | null) => {
            setPlayback(state ?? undefined);
            positionRef.current = {
              position: state?.position ?? 0,
              at: performance.now(),
              paused: !state || state.paused,
              duration: state?.duration ?? 0,
            };
            const playing = Boolean(state && !state.paused);
            // Started from another Spotify app with Spotify Connect, so take
            // over the controls like playing from Kenku would
            if (playing && !wasPlaying && !activeRef.current) {
              activate(true);
            }
            wasPlaying = playing;
          }
        );
        instance.addListener("initialization_error", ({ message }) =>
          onErrorRef.current(`Spotify failed to start: ${message}`)
        );
        instance.addListener("authentication_error", ({ message }) => {
          onErrorRef.current(`Spotify login expired: ${message}`);
          setLoggedIn(false);
        });
        instance.addListener("account_error", () =>
          onErrorRef.current("Spotify playback requires a Premium account")
        );
        instance.addListener("playback_error", ({ message }) =>
          onErrorRef.current(`Spotify playback error: ${message}`)
        );

        instance.connect();
        setPlayer(instance);
      })
      .catch(report);

    return () => {
      cancelled = true;
      instance?.disconnect();
      setPlayer(undefined);
      setDeviceId(undefined);
      setPlayback(undefined);
      activeRef.current = false;
      setActive(false);
    };
  }, [loggedIn, activate, targetVolume, report]);

  const login = useCallback(async (clientId: string) => {
    await window.player.spotifyLogin(clientId);
    setLoggedIn(true);
  }, []);

  const logout = useCallback(async () => {
    await window.player.spotifyLogout();
    setLoggedIn(false);
  }, []);

  // --- Volume and fades ---------------------------------------------------

  // The volume the SDK was last set to, so a fade can start where another
  // one was interrupted
  const volumeRef = useRef(targetVolume());
  // Incremented on every change so an older one stops touching the volume
  const operationRef = useRef(0);
  // Whether an operation owns the volume, so volume changes wait for it
  const busyRef = useRef(false);

  const setVolume = useCallback(
    async (volume: number) => {
      volumeRef.current = volume;
      await player?.setVolume(volume);
    },
    [player]
  );

  const beginOperation = useCallback(() => {
    const id = ++operationRef.current;
    busyRef.current = true;
    // Anything else done to playback, like a pause, ends a pending switch
    setIncoming(undefined);
    const isCurrent = () => id === operationRef.current;
    const end = () => {
      if (isCurrent()) busyRef.current = false;
    };
    return { isCurrent, end };
  }, []);

  /** Fade to a volume, `to` is read every step so volume changes are followed */
  const fade = useCallback(
    async (to: () => number, ms: number, isCurrent: () => boolean) => {
      const from = volumeRef.current;
      const steps = Math.max(1, Math.round(ms / FADE_STEP_MS));
      for (let step = 1; step <= steps; step++) {
        if (!isCurrent()) return;
        await setVolume(from + ((to() - from) * step) / steps);
        await sleep(ms / steps);
      }
    },
    [setVolume]
  );

  const transitionMs = (enabled: boolean) => {
    const { fadeDuration } = store.getState().playlistPlayback.transition;
    return enabled ? Math.max(0, fadeDuration * 1000) : 0;
  };

  const volume = useSelector(
    (state: RootState) => state.playlistPlayback.volume
  );
  const muted = useSelector((state: RootState) => state.playlistPlayback.muted);
  // Incremented to stop a running glide
  const glideRef = useRef(0);
  // Whether a glide is running, a new volume then only changes its target
  const glidingRef = useRef(false);
  const prevMutedRef = useRef(muted);
  useEffect(() => {
    const muteChanged = prevMutedRef.current !== muted;
    prevMutedRef.current = muted;
    if (busyRef.current || !player) {
      return;
    }
    if (muteChanged) {
      // Muting is instant, only volume changes glide
      glideRef.current++;
      glidingRef.current = false;
      setVolume(targetVolume()).catch(() => {});
      return;
    }
    if (glidingRef.current) {
      // The running glide reads the target every step, so dragging keeps the
      // same speed as a click
      return;
    }
    const id = ++glideRef.current;
    glidingRef.current = true;
    // A fade or switch that starts takes over the volume, so the glide stops
    const isCurrent = () => id === glideRef.current && !busyRef.current;
    (async () => {
      let last = performance.now();
      while (isCurrent()) {
        const now = performance.now();
        const next = stepToward(volumeRef.current, targetVolume(), now - last);
        last = now;
        await setVolume(next);
        // Check again, the slider may have moved while the step was sent
        if (next === targetVolume()) break;
        await sleep(FADE_STEP_MS);
      }
    })()
      .catch(() => {})
      .finally(() => {
        if (id === glideRef.current) glidingRef.current = false;
      });
  }, [volume, muted, player, setVolume, targetVolume]);

  /**
   * Spotify only plays one stream per account, so tracks can't overlap.
   * Instead fade the current track out, switch, then fade the new one in
   * once it has started.
   */
  const fadeSwitch = useCallback(
    async (change: () => Promise<void>, next?: SpotifyIncoming) => {
      if (!player) {
        throw new Error("The Spotify player isn't ready yet");
      }
      // Must be called from a user gesture so autoplay isn't blocked
      player.activateElement();

      const { isCurrent, end } = beginOperation();
      setIncoming(next);
      const { fadeOnManualChange, fadeInNewTrack } =
        store.getState().playlistPlayback.transition;
      const fadeMs = transitionMs(fadeOnManualChange);
      try {
        const before = await player.getCurrentState();
        const wasPlaying = Boolean(before && !before.paused);
        if (fadeMs > 0 && wasPlaying) {
          await fade(() => 0, fadeMs, isCurrent);
        }
        if (!isCurrent()) return;
        await setVolume(fadeMs > 0 ? 0 : targetVolume());

        try {
          await change();
        } catch (e) {
          if (isCurrent()) {
            await setVolume(targetVolume());
          }
          throw e;
        }

        // Wait for the new track to actually play before fading in, otherwise
        // the fade happens over Spotify's loading gap
        const oldUri = before?.track_window.current_track?.uri;
        const deadline = Date.now() + START_TIMEOUT_MS;
        while (isCurrent() && Date.now() < deadline) {
          const state = await player.getCurrentState();
          const started =
            state &&
            !state.paused &&
            !state.loading &&
            // A restart of the same track shows up as its position going back
            (!wasPlaying ||
              state.track_window.current_track?.uri !== oldUri ||
              state.position < before.position);
          if (started) break;
          await sleep(FADE_STEP_MS);
        }
        // It's playing now, so it's no longer incoming
        if (isCurrent()) setIncoming(undefined);
        if (fadeMs > 0 && fadeInNewTrack) {
          await fade(targetVolume, fadeMs, isCurrent);
        } else if (fadeMs > 0 && isCurrent()) {
          // Fading out only, so the new track comes straight in
          await setVolume(targetVolume());
        }
      } finally {
        if (isCurrent()) setIncoming(undefined);
        end();
      }
    },
    [player, store, beginOperation, fade, setVolume, targetVolume]
  );

  // --- Shuffle and repeat -------------------------------------------------

  const shuffle = useSelector(
    (state: RootState) => state.playlistPlayback.shuffle
  );
  const repeat = useSelector(
    (state: RootState) => state.playlistPlayback.repeat
  );
  const appliedModesRef = useRef<{ shuffle?: boolean; repeat?: Repeat }>({});

  const applyModes = useCallback(
    async (force = false) => {
      if (!deviceId) return;
      const { shuffle, repeat } = store.getState().playlistPlayback;
      const applied = appliedModesRef.current;
      const requests: Promise<unknown>[] = [];
      if (force || applied.shuffle !== shuffle) {
        applied.shuffle = shuffle;
        requests.push(
          spotifyFetch(
            `/me/player/shuffle?state=${shuffle}&device_id=${deviceId}`,
            { method: "PUT" }
          )
        );
      }
      if (force || applied.repeat !== repeat) {
        applied.repeat = repeat;
        requests.push(
          spotifyFetch(
            `/me/player/repeat?state=${REPEAT_STATES[repeat]}&device_id=${deviceId}`,
            { method: "PUT" }
          )
        );
      }
      await Promise.all(requests);
    },
    [deviceId, store]
  );

  useEffect(() => {
    // The modes only apply to a device that's playing, play() applies them
    // when it starts
    if (activeRef.current && playback) {
      applyModes().catch(report);
    }
  }, [shuffle, repeat, applyModes, report]);

  // --- Controls -----------------------------------------------------------

  const play = useCallback(
    ({
      contextUri,
      name,
      playlistId,
      offset,
      positionMs,
      shuffle,
      preview,
    }: SpotifyPlayOptions) => {
      if (!player || !deviceId) {
        report(new Error("The Spotify player isn't ready yet"));
        return;
      }
      activate(true);
      setContext({ uri: contextUri, name, playlistId });
      setPendingPlaying(undefined);
      if (
        shuffle !== undefined &&
        shuffle !== store.getState().playlistPlayback.shuffle
      ) {
        dispatch(setShuffle(shuffle));
      }
      if (playlistId) {
        setRecentPlaylistIds((current) => {
          const next = [
            playlistId,
            ...current.filter((id) => id !== playlistId),
          ].slice(0, MAX_RECENT);
          localStorage.setItem(RECENT_KEY, JSON.stringify(next));
          return next;
        });
      }

      fadeSwitch(
        async () => {
          await spotifyFetch(`/me/player/play?device_id=${deviceId}`, {
            method: "PUT",
            body: JSON.stringify({
              context_uri: contextUri,
              offset,
              position_ms: positionMs,
            }),
          });
          // Spotify keeps the modes per device, so set them once it's playing
          // here. Started at a random offset, shuffle then mixes the rest.
          await applyModes(true);
        },
        {
          contextUri,
          trackUri: offset && "uri" in offset ? offset.uri : undefined,
          title: name ?? "Spotify",
          ...preview,
        }
      ).catch(report);
    },
    [player, deviceId, activate, store, dispatch, fadeSwitch, applyModes, report]
  );

  const setPlaying = useCallback(
    (playing: boolean) => {
      if (!player) return;
      player.activateElement();
      setPendingPlaying(playing);
      if (playing) {
        activate(true);
      }
      const { isCurrent, end } = beginOperation();
      const fadeMs = transitionMs(
        store.getState().playlistPlayback.transition.fadeOnPause
      );
      (async () => {
        try {
          if (playing) {
            if (fadeMs > 0) {
              await setVolume(0);
              await player.resume();
              await fade(targetVolume, fadeMs, isCurrent);
            } else {
              await setVolume(targetVolume());
              await player.resume();
            }
          } else {
            if (fadeMs > 0) {
              await fade(() => 0, fadeMs, isCurrent);
            }
            if (isCurrent()) {
              await player.pause();
            }
          }
        } finally {
          end();
          if (isCurrent()) setPendingPlaying(undefined);
        }
      })().catch(report);
    },
    [player, activate, store, beginOperation, fade, setVolume, targetVolume, report]
  );

  // Hand the controls back when one of Kenku's playlists starts
  const localPlaying = useSelector(
    (state: RootState) => state.playlistPlayback.playing
  );
  const localPlayingRef = useRef(localPlaying);
  useEffect(() => {
    if (localPlaying && !localPlayingRef.current && activeRef.current) {
      activeRef.current = false;
      setActive(false);
      if (playback && !playback.paused) {
        setPlaying(false);
      }
    }
    localPlayingRef.current = localPlaying;
  }, [localPlaying, playback, setPlaying]);

  const seek = useCallback(
    (seconds: number) => {
      if (!player) return;
      const position = Math.max(0, seconds * 1000);
      positionRef.current = {
        ...positionRef.current,
        position,
        at: performance.now(),
      };
      player.seek(position).catch(report);
    },
    [player, report]
  );

  const next = useCallback(() => {
    if (!player) return;
    fadeSwitch(
      () => player.nextTrack(),
      incomingTrack(
        playback?.track_window.next_tracks?.[0],
        playback?.context?.uri ?? undefined
      )
    ).catch(report);
  }, [player, playback, fadeSwitch, report]);

  const previous = useCallback(() => {
    if (!player) return;
    if (getPosition() > RESTART_THRESHOLD_MS) {
      seek(0);
    } else {
      fadeSwitch(
        () => player.previousTrack(),
        incomingTrack(
          playback?.track_window.previous_tracks?.slice(-1)[0],
          playback?.context?.uri ?? undefined
        )
      ).catch(report);
    }
  }, [player, playback, fadeSwitch, getPosition, seek, report]);

  const playing = pendingPlaying ?? Boolean(playback && !playback.paused);

  return (
    <SpotifyContext.Provider
      value={{
        loggedIn,
        deviceId,
        playback,
        active,
        playing,
        context,
        incoming,
        getPosition,
        login,
        logout,
        play,
        setPlaying,
        next,
        previous,
        seek,
        recentPlaylistIds,
      }}
    >
      <SpotifyLibraryProvider loggedIn={Boolean(loggedIn)}>
        {children}
      </SpotifyLibraryProvider>
    </SpotifyContext.Provider>
  );
}
