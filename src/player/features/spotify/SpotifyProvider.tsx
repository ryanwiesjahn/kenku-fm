import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useSelector } from "react-redux";

import { RootState } from "../../app/store";
import {
  loadSpotifySdk,
  spotifyFetch,
  SpotifyPlaybackState,
  SpotifyPlayer,
} from "./spotifyApi";

type SpotifyContextValue = {
  /** undefined while the stored login is still being checked */
  loggedIn?: boolean;
  /** Set once the SDK has registered Kenku FM as a Spotify Connect device */
  deviceId?: string;
  playback?: SpotifyPlaybackState;
  player?: SpotifyPlayer;
  login: (clientId: string) => Promise<void>;
  logout: () => Promise<void>;
  play: (uri: string) => Promise<void>;
  next: () => Promise<void>;
  previous: () => Promise<void>;
};

const VOLUME = 0.8;
const FADE_STEP_MS = 50;
/** Fade back in anyway if the new track hasn't started by then */
const START_TIMEOUT_MS = 5000;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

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

  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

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

    loadSpotifySdk()
      .then(() => {
        if (cancelled) return;
        instance = new window.Spotify.Player({
          name: "Kenku FM",
          volume: VOLUME,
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
        instance.addListener("player_state_changed", (state) =>
          setPlayback(state ?? undefined)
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
      .catch((e: Error) => onErrorRef.current(e.message));

    return () => {
      cancelled = true;
      instance?.disconnect();
      setPlayer(undefined);
      setDeviceId(undefined);
      setPlayback(undefined);
    };
  }, [loggedIn]);

  const login = useCallback(async (clientId: string) => {
    await window.player.spotifyLogin(clientId);
    setLoggedIn(true);
  }, []);

  const logout = useCallback(async () => {
    await window.player.spotifyLogout();
    setLoggedIn(false);
  }, []);

  const transition = useSelector(
    (state: RootState) => state.playlistPlayback.transition
  );
  // The volume the SDK was last set to, so a fade can start where another
  // one was interrupted
  const volumeRef = useRef(VOLUME);
  // Incremented on every switch so an older switch stops touching the volume
  const switchIdRef = useRef(0);

  /**
   * Spotify only plays one stream per account, so tracks can't overlap.
   * Instead fade the current track out, switch, then fade the new one in
   * once it has started.
   */
  const fadeSwitch = useCallback(
    async (change: () => Promise<void>) => {
      if (!player) {
        throw new Error("The Spotify player isn't ready yet");
      }
      // Must be called from a user gesture so autoplay isn't blocked
      player.activateElement();

      const switchId = ++switchIdRef.current;
      const isCurrent = () => switchId === switchIdRef.current;
      const fadeMs = transition.fadeOnManualChange
        ? Math.max(0, transition.fadeDuration * 1000)
        : 0;
      if (fadeMs === 0) {
        volumeRef.current = VOLUME;
        await player.setVolume(VOLUME);
        await change();
        return;
      }

      const fade = async (to: number) => {
        const from = volumeRef.current;
        const steps = Math.max(1, Math.round(fadeMs / FADE_STEP_MS));
        for (let step = 1; step <= steps; step++) {
          if (!isCurrent()) return;
          volumeRef.current = from + ((to - from) * step) / steps;
          await player.setVolume(volumeRef.current);
          await sleep(fadeMs / steps);
        }
      };

      const before = await player.getCurrentState();
      const wasPlaying = Boolean(before && !before.paused);
      if (wasPlaying) {
        await fade(0);
      }
      if (!isCurrent()) return;
      volumeRef.current = 0;
      await player.setVolume(0);

      try {
        await change();
      } catch (e) {
        if (isCurrent()) {
          volumeRef.current = VOLUME;
          await player.setVolume(VOLUME);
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
      await fade(VOLUME);
    },
    [player, transition]
  );

  const play = useCallback(
    (uri: string) =>
      fadeSwitch(async () => {
        if (!deviceId) {
          throw new Error("The Spotify player isn't ready yet");
        }
        const body = uri.startsWith("spotify:track:")
          ? { uris: [uri] }
          : { context_uri: uri };
        await spotifyFetch(`/me/player/play?device_id=${deviceId}`, {
          method: "PUT",
          body: JSON.stringify(body),
        });
      }),
    [deviceId, fadeSwitch]
  );

  const next = useCallback(
    () => fadeSwitch(() => player.nextTrack()),
    [player, fadeSwitch]
  );

  const previous = useCallback(
    () => fadeSwitch(() => player.previousTrack()),
    [player, fadeSwitch]
  );

  return (
    <SpotifyContext.Provider
      value={{
        loggedIn,
        deviceId,
        playback,
        player,
        login,
        logout,
        play,
        next,
        previous,
      }}
    >
      {children}
    </SpotifyContext.Provider>
  );
}
