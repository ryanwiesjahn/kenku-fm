// Minimal types for the Spotify Web Playback SDK
// https://developer.spotify.com/documentation/web-playback-sdk/reference
export type SpotifyImage = { url: string; width?: number | null };

export type SpotifyTrack = {
  id?: string | null;
  uri: string;
  name: string;
  duration_ms?: number;
  artists: { name: string; uri?: string }[];
  album: { name: string; uri?: string; images: SpotifyImage[] };
};

export type SpotifyPlaybackState = {
  context: { uri: string | null; metadata?: { name?: string } | null };
  paused: boolean;
  loading: boolean;
  position: number;
  duration: number;
  shuffle: boolean;
  /** 0 off, 1 context, 2 track */
  repeat_mode: number;
  track_window: {
    current_track: SpotifyTrack | null;
    previous_tracks: SpotifyTrack[];
    next_tracks: SpotifyTrack[];
  };
};

export type SpotifyPlayer = {
  connect(): Promise<boolean>;
  disconnect(): void;
  addListener(event: string, callback: (data: any) => void): boolean;
  togglePlay(): Promise<void>;
  pause(): Promise<void>;
  resume(): Promise<void>;
  seek(positionMs: number): Promise<void>;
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

export class SpotifyApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

export async function spotifyFetch<T = any>(
  path: string,
  init: RequestInit = {}
): Promise<T | null> {
  const token = await window.player.spotifyGetAccessToken();
  if (!token) {
    throw new Error("Not logged in to Spotify");
  }
  const url = path.startsWith("https://")
    ? path
    : `https://api.spotify.com/v1${path}`;
  const request = () =>
    fetch(url, {
      ...init,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        ...init.headers,
      },
    });
  let response = await request();
  // Spotify's player endpoints intermittently return gateway errors (e.g. when
  // switching contexts quickly), and any endpoint can be rate limited. Every
  // call made here is idempotent, so retry.
  for (
    let attempt = 1;
    attempt <= 2 &&
    (response.status === 429 ||
      (response.status >= 502 && response.status <= 504));
    attempt++
  ) {
    const retryAfter = Number(response.headers.get("Retry-After"));
    const delay = retryAfter > 0 ? retryAfter * 1000 : 500 * attempt;
    await new Promise((resolve) => setTimeout(resolve, Math.min(delay, 5000)));
    response = await request();
  }
  if (!response.ok) {
    let message = response.statusText;
    try {
      // Player errors carry a machine readable reason e.g. PREMIUM_REQUIRED
      const { error } = await response.json();
      message = [error?.message, error?.reason].filter(Boolean).join(" - ");
    } catch {}
    console.error(
      `Spotify ${init.method ?? "GET"} ${path}`,
      response.status,
      message
    );
    throw new SpotifyApiError(
      `Spotify error (${response.status}): ${message}`,
      response.status
    );
  }
  if (response.status === 204) {
    return null;
  }
  // Player commands can answer 200 with a plain-text body rather than the
  // documented empty 204, so only parse what is actually JSON
  const text = await response.text();
  if (!text) {
    return null;
  }
  const isJson = response.headers.get("Content-Type")?.includes("json");
  try {
    return JSON.parse(text);
  } catch (e) {
    if (isJson) {
      throw e;
    }
    return null;
  }
}

type Page<T> = { items: T[]; next: string | null; total: number };

/** Follow a paged endpoint, calling onPage as each page arrives */
export async function spotifyFetchAll<T>(
  path: string,
  onPage?: (items: T[], total: number) => void
): Promise<T[]> {
  const items: T[] = [];
  let next: string | null = path;
  while (next) {
    const page: Page<T> | null = await spotifyFetch<Page<T>>(next);
    if (!page) break;
    items.push(...page.items.filter(Boolean));
    onPage?.(items, page.total);
    next = page.next;
  }
  return items;
}

// ---------------------------------------------------------------------------
// Library
// ---------------------------------------------------------------------------

export type SpotifyUser = {
  id: string;
  display_name: string | null;
  images?: SpotifyImage[];
  product?: string;
};

export type SpotifyPlaylist = {
  id: string;
  uri: string;
  name: string;
  description: string | null;
  images: SpotifyImage[] | null;
  owner: { id: string; display_name: string | null };
  collaborative: boolean;
  // Spotify renamed `tracks` to `items` in February 2026, but existing apps
  // were migrated later, so either can come back
  items?: { total: number } | null;
  tracks?: { total: number } | null;
};

export function playlistTrackCount(playlist: SpotifyPlaylist) {
  return playlist.items?.total ?? playlist.tracks?.total;
}

export type SpotifyPlaylistItem = {
  added_at?: string;
  is_local?: boolean;
  // See SpotifyPlaylist, the track is under `item` for new apps
  item?: SpotifyPlaylistTrack | null;
  track?: SpotifyPlaylistTrack | null;
};

export type SpotifyPlaylistTrack = SpotifyTrack & {
  type?: string;
  is_local?: boolean;
  is_playable?: boolean;
};

/** A playlist's songs, skipping podcast episodes and removed tracks */
export async function fetchPlaylistTracks(
  playlistId: string,
  onPage: (tracks: SpotifyPlaylistTrack[], total: number) => void
): Promise<SpotifyPlaylistTrack[]> {
  const toTracks = (items: SpotifyPlaylistItem[]) =>
    items
      .map((entry): SpotifyPlaylistTrack | null | undefined => {
        const track = entry.item ?? entry.track;
        return track && { ...track, is_local: track.is_local ?? entry.is_local };
      })
      .filter(
        (track): track is SpotifyPlaylistTrack =>
          Boolean(track?.uri) && (track.type ?? "track") === "track"
      );
  const query = "?limit=50&market=from_token";
  const load = (endpoint: string) =>
    spotifyFetchAll<SpotifyPlaylistItem>(
      `/playlists/${playlistId}/${endpoint}${query}`,
      (items, total) => onPage(toTracks(items), total)
    );
  try {
    return toTracks(await load("items"));
  } catch (e) {
    // Apps that haven't been migrated yet only have the old endpoint
    if (e instanceof SpotifyApiError && e.status === 404) {
      return toTracks(await load("tracks"));
    }
    throw e;
  }
}

/** Spotify descriptions are HTML (entities and links), show them as text */
export function descriptionText(description: string | null | undefined) {
  if (!description) return "";
  const document = new DOMParser().parseFromString(description, "text/html");
  return document.body.textContent?.trim() ?? "";
}

export function playlistImage(playlist: SpotifyPlaylist, small = false) {
  const images = playlist.images ?? [];
  if (small) {
    // Smallest image that's still sharp for a thumbnail
    const sorted = [...images].sort(
      (a, b) => (a.width ?? 640) - (b.width ?? 640)
    );
    return (sorted.find((image) => (image.width ?? 640) >= 120) ?? sorted[0])
      ?.url;
  }
  return images[0]?.url;
}

export function trackImage(track: SpotifyTrack, small = true) {
  const images = track.album?.images ?? [];
  if (!small) return images[0]?.url;
  const sorted = [...images].sort(
    (a, b) => (a.width ?? 640) - (b.width ?? 640)
  );
  return (sorted.find((image) => (image.width ?? 640) >= 64) ?? sorted[0])
    ?.url;
}

export function formatDuration(ms: number) {
  const totalSeconds = Math.round(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export function formatLongDuration(ms: number) {
  const totalMinutes = Math.round(ms / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return hours > 0 ? `${hours} hr ${minutes} min` : `${minutes} min`;
}
