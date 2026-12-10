// Minimal types for the Spotify Web Playback SDK
// https://developer.spotify.com/documentation/web-playback-sdk/reference
export type SpotifyTrack = {
  uri: string;
  name: string;
  artists: { name: string }[];
  album: { name: string; images: { url: string }[] };
};

export type SpotifyPlaybackState = {
  paused: boolean;
  loading: boolean;
  position: number;
  duration: number;
  track_window: { current_track: SpotifyTrack | null };
};

export type SpotifyPlayer = {
  connect(): Promise<boolean>;
  disconnect(): void;
  addListener(event: string, callback: (data: any) => void): boolean;
  togglePlay(): Promise<void>;
  nextTrack(): Promise<void>;
  previousTrack(): Promise<void>;
  setVolume(volume: number): Promise<void>;
  getCurrentState(): Promise<SpotifyPlaybackState | null>;
  activateElement(): Promise<void>;
};

declare global {
  interface Window {
    onSpotifyWebPlaybackSDKReady?: () => void;
    Spotify?: {
      Player: new (options: {
        name: string;
        getOAuthToken: (callback: (token: string) => void) => void;
        volume?: number;
      }) => SpotifyPlayer;
    };
  }
}

let sdkPromise: Promise<void> | undefined;

export function loadSpotifySdk(): Promise<void> {
  if (!sdkPromise) {
    sdkPromise = new Promise((resolve, reject) => {
      if (window.Spotify) {
        resolve();
        return;
      }
      // The SDK calls this global once it has finished loading
      window.onSpotifyWebPlaybackSDKReady = () => resolve();
      const script = document.createElement("script");
      script.src = "https://sdk.scdn.co/spotify-player.js";
      script.async = true;
      script.onerror = () => {
        sdkPromise = undefined;
        reject(new Error("Unable to load the Spotify player"));
      };
      document.body.appendChild(script);
    });
  }
  return sdkPromise;
}

export async function spotifyFetch<T = any>(
  path: string,
  init: RequestInit = {}
): Promise<T | null> {
  const token = await window.player.spotifyGetAccessToken();
  if (!token) {
    throw new Error("Not logged in to Spotify");
  }
  const request = () =>
    fetch(`https://api.spotify.com/v1${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        ...init.headers,
      },
    });
  let response = await request();
  // Spotify's player endpoints intermittently return gateway errors (e.g. when
  // switching contexts quickly). Every call made here is idempotent, so retry.
  for (let attempt = 1; attempt <= 2 && response.status >= 502 && response.status <= 504; attempt++) {
    await new Promise((resolve) => setTimeout(resolve, 500 * attempt));
    response = await request();
  }
  if (!response.ok) {
    let message = response.statusText;
    try {
      // Player errors carry a machine readable reason e.g. PREMIUM_REQUIRED
      const { error } = await response.json();
      message = [error?.message, error?.reason].filter(Boolean).join(" - ");
    } catch {}
    console.error(`Spotify ${init.method ?? "GET"} ${path}`, response.status, message);
    throw new Error(`Spotify error (${response.status}): ${message}`);
  }
  if (response.status === 204) {
    return null;
  }
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

/**
 * Turn a pasted Spotify link (open.spotify.com URL or spotify: URI) into a URI
 * e.g. https://open.spotify.com/intl-de/track/abc?si=x -> spotify:track:abc
 */
export function parseSpotifyUri(input: string): string | null {
  const match = input
    .trim()
    .match(/(track|album|playlist|artist)[/:]([A-Za-z0-9]{22})/);
  return match ? `spotify:${match[1]}:${match[2]}` : null;
}
