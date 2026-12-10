import type { SpotifyRootlistNode } from "../../types/spotify";

/**
 * Reads the user's "rootlist" from the private API Spotify's own apps use:
 * their library's playlists in order, with folders marked by
 * start-group/end-group URIs. The Web API has no folders at all.
 */

const START_GROUP = "spotify:start-group:";
const END_GROUP = "spotify:end-group:";
const PLAYLIST = "spotify:playlist:";
const URI_PREFIX = Buffer.from("spotify:", "latin1");
const PAGE_SIZE = 500;
const FALLBACK_SPCLIENT = "spclient.wg.spotify.com";

let spclientHost: Promise<string> | undefined;

/** Spotify's apps ask apresolve for their nearest API server */
function resolveSpclient(): Promise<string> {
  if (!spclientHost) {
    spclientHost = fetch("https://apresolve.spotify.com/?type=spclient")
      .then((response) => response.json())
      .then(({ spclient }: { spclient?: string[] }) => {
        const host = spclient?.[0]?.replace(/:443$/, "");
        return host || FALLBACK_SPCLIENT;
      })
      .catch(() => {
        spclientHost = undefined;
        return FALLBACK_SPCLIENT;
      });
  }
  return spclientHost;
}

export class SpotifyRootlistError extends Error {
  constructor(readonly status: number, statusText: string) {
    super(`Unable to load Spotify folders (${status} ${statusText})`);
  }
}

const MAX_ATTEMPTS = 3;

/** Fetch, waiting and retrying briefly when Spotify is busy */
async function fetchWithRetry(url: URL, init: RequestInit) {
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(url, init);
    const busy = response.status === 429 || response.status >= 500;
    if (!busy || attempt >= MAX_ATTEMPTS) {
      return response;
    }
    const retryAfter = Number(response.headers.get("Retry-After")) || attempt;
    // A long wait means a real rate limit, so fail rather than hang
    if (retryAfter > 10) {
      return response;
    }
    await new Promise((resolve) => setTimeout(resolve, retryAfter * 1000));
  }
}

export async function fetchSpotifyRootlist(
  accessToken: string,
  userId: string
): Promise<SpotifyRootlistNode[]> {
  const host = await resolveSpclient();
  const uris: string[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const url = new URL(
      `https://${host}/playlist/v2/user/${encodeURIComponent(userId)}/rootlist`
    );
    url.search = new URLSearchParams({
      decorate: "revision",
      from: String(from),
      length: String(PAGE_SIZE),
    }).toString();
    const response = await fetchWithRetry(url, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/x-protobuf",
      },
    });
    if (!response.ok) {
      throw new SpotifyRootlistError(response.status, response.statusText);
    }
    const page = readUris(Buffer.from(await response.arrayBuffer()));
    uris.push(...page);
    if (page.length < PAGE_SIZE) {
      break;
    }
  }
  return buildTree(uris);
}

/**
 * The rootlist is protobuf, where each URI is a length delimited string, so
 * read the varint length that ends right before every "spotify:" to get the
 * URI exactly. This avoids guessing where a percent-encoded folder name ends.
 */
function readUris(buffer: Buffer): string[] {
  const uris: string[] = [];
  let index = buffer.indexOf(URI_PREFIX);
  while (index !== -1) {
    const uri = readUriAt(buffer, index);
    index = buffer.indexOf(URI_PREFIX, index + (uri ? uri.length : 1));
    if (uri) {
      uris.push(uri);
    }
  }
  return uris;
}

function readUriAt(buffer: Buffer, index: number): string | null {
  const last = buffer[index - 1];
  if (last === undefined || last >= 0x80) {
    return null;
  }
  const lengths = [last];
  // A two byte varint for long folder names
  const first = buffer[index - 2];
  if (first !== undefined && first >= 0x80) {
    lengths.unshift((first & 0x7f) | (last << 7));
  }
  for (const length of lengths) {
    if (length < URI_PREFIX.length || index + length > buffer.length) {
      continue;
    }
    const uri = buffer.toString("latin1", index, index + length);
    if (isRootlistUri(uri)) {
      return uri;
    }
  }
  return null;
}

function isRootlistUri(uri: string) {
  return (
    /^spotify:playlist:[A-Za-z0-9]{22}$/.test(uri) ||
    /^spotify:start-group:[0-9a-f]+:[\x21-\x7e]*$/.test(uri) ||
    /^spotify:end-group:[0-9a-f]+$/.test(uri)
  );
}

function decodeFolderName(encoded: string) {
  try {
    return decodeURIComponent(encoded.replace(/\+/g, " "));
  } catch {
    return encoded;
  }
}

/** Fold the flat start-group/end-group markers into a tree */
function buildTree(uris: string[]): SpotifyRootlistNode[] {
  const root: SpotifyRootlistNode[] = [];
  const stack: { id: string; children: SpotifyRootlistNode[] }[] = [];
  const current = () => stack[stack.length - 1]?.children ?? root;

  for (const uri of uris) {
    if (uri.startsWith(PLAYLIST)) {
      current().push({ type: "playlist", id: uri.slice(PLAYLIST.length) });
    } else if (uri.startsWith(START_GROUP)) {
      const rest = uri.slice(START_GROUP.length);
      const separator = rest.indexOf(":");
      const id = rest.slice(0, separator);
      const folder: SpotifyRootlistNode = {
        type: "folder",
        id,
        name: decodeFolderName(rest.slice(separator + 1)),
        children: [],
      };
      current().push(folder);
      stack.push({ id, children: folder.children });
    } else if (uri.startsWith(END_GROUP)) {
      const id = uri.slice(END_GROUP.length);
      const openIndex = stack.map((group) => group.id).lastIndexOf(id);
      if (openIndex !== -1) {
        stack.length = openIndex;
      }
    }
  }
  return root;
}
