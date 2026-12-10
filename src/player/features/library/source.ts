/** Something the player can start: a Spotify playlist or one of Kenku's own */
export type PlaySource =
  | {
      type: "spotify";
      playlistId: string;
      uri: string;
      /** Kept so it still reads when the library hasn't loaded */
      name: string;
      image?: string;
    }
  | { type: "playlist"; playlistId: string };

/** Identifies a source the same way wherever it's played from */
export function sourceKey(source: PlaySource) {
  return `${source.type}:${source.playlistId}`;
}

const PLAYLIST_URI = "spotify:playlist:";

/** A Spotify playlist URI as a source. Albums and other contexts aren't one. */
export function spotifySource(uri: string, name = ""): PlaySource | undefined {
  if (!uri.startsWith(PLAYLIST_URI)) return undefined;
  return { type: "spotify", playlistId: uri.slice(PLAYLIST_URI.length), uri, name };
}

export function isPlaySource(value: unknown): value is PlaySource {
  if (!value || typeof value !== "object") return false;
  const source = value as Record<string, unknown>;
  if (typeof source.playlistId !== "string") return false;
  if (source.type === "playlist") return true;
  return (
    source.type === "spotify" &&
    typeof source.uri === "string" &&
    typeof source.name === "string"
  );
}
