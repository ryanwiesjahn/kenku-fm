import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import type { SpotifyFolders, SpotifyRootlistNode } from "../../../types/spotify";
import {
  spotifyFetch,
  spotifyFetchAll,
  SpotifyPlaylist,
  SpotifyUser,
} from "./spotifyApi";

export type LibraryFolder = {
  type: "folder";
  id: string;
  name: string;
  children: LibraryNode[];
  /** Every playlist inside, including nested folders */
  playlistCount: number;
};

export type LibraryNode =
  | { type: "playlist"; playlist: SpotifyPlaylist }
  | LibraryFolder;

export type FoldersStatus =
  /** Folders aren't set up */
  | "off"
  | "loading"
  | "on"
  /** The folders login is for another account than the player's */
  | "mismatch"
  | "error";

type LoadStatus = "loading" | "ready" | "error";

/** A playlist or folder the user hid from the library */
export type HiddenItem = {
  type: "playlist" | "folder";
  id: string;
  /** Kept so it can be listed even after it leaves the library */
  name: string;
};

export type FolderEntry = {
  /** Its children leave out what's hidden */
  folder: LibraryFolder;
  /** The folders leading to it, for breadcrumbs */
  path: LibraryFolder[];
  /** Hidden itself or inside a hidden folder */
  hidden: boolean;
};

const HIDDEN_KEY = "spotify.hiddenItems";

function loadHidden(): HiddenItem[] {
  try {
    const value = JSON.parse(localStorage.getItem(HIDDEN_KEY) ?? "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function hiddenKey(item: Pick<HiddenItem, "type" | "id">) {
  return `${item.type}:${item.id}`;
}

type SpotifyLibraryValue = {
  user?: SpotifyUser;
  status: LoadStatus;
  error?: string;
  /** Every playlist, hidden ones included */
  playlists: SpotifyPlaylist[];
  playlistsById: Record<string, SpotifyPlaylist>;
  /** The library's top level, in folders when they're on, without hidden items */
  root: LibraryNode[];
  /** Every folder, hidden ones included */
  folders: Record<string, FolderEntry>;
  /** Whether a playlist shows in the library: not hidden or in a hidden folder */
  isPlaylistVisible: (id: string) => boolean;
  hidden: HiddenItem[];
  hide: (item: HiddenItem) => void;
  unhide: (item: Pick<HiddenItem, "type" | "id">) => void;
  unhideAll: () => void;
  foldersStatus: FoldersStatus;
  foldersError?: string;
  refresh: () => void;
  enableFolders: () => Promise<void>;
  disableFolders: () => Promise<void>;
};

const SpotifyLibraryContext = createContext<SpotifyLibraryValue | null>(null);

export function useSpotifyLibrary() {
  const context = useContext(SpotifyLibraryContext);
  if (!context) {
    throw new Error(
      "useSpotifyLibrary must be used inside a SpotifyLibraryProvider"
    );
  }
  return context;
}

/**
 * Put the playlists into the folder tree, in the user's library order.
 * Playlists the tree doesn't know about (e.g. followed since it was read) go
 * at the top level, and folders left empty are dropped. Hidden playlists and
 * folders are left out of the tree, but hidden folders stay in `folders` so
 * they can still be opened and listed.
 */
function buildLibrary(
  playlists: SpotifyPlaylist[],
  tree: SpotifyRootlistNode[] | null,
  hidden: Set<string>
) {
  const byId: Record<string, SpotifyPlaylist> = {};
  for (const playlist of playlists) {
    byId[playlist.id] = playlist;
  }
  const folders: SpotifyLibraryValue["folders"] = {};
  const visible = new Set<string>();
  const isHidden = (type: HiddenItem["type"], id: string) =>
    hidden.has(hiddenKey({ type, id }));

  // Playlists placed somewhere in the tree, visible or not, so they don't
  // turn up again at the top level
  const placed = new Set<string>();
  /**
   * A hidden folder keeps its own children, so it looks the same when opened
   * or unhidden, but nothing inside it counts as visible.
   */
  function convert(
    nodes: SpotifyRootlistNode[],
    path: LibraryFolder[],
    inHidden: boolean
  ): LibraryNode[] {
    const result: LibraryNode[] = [];
    for (const node of nodes) {
      if (node.type === "playlist") {
        const playlist = byId[node.id];
        if (playlist && !placed.has(node.id)) {
          placed.add(node.id);
          if (!isHidden("playlist", node.id)) {
            result.push({ type: "playlist", playlist });
            if (!inHidden) visible.add(node.id);
          }
        }
      } else {
        const selfHidden = isHidden("folder", node.id);
        const folder: LibraryFolder = {
          type: "folder",
          id: node.id,
          name: node.name,
          children: [],
          playlistCount: 0,
        };
        folder.children = convert(
          node.children,
          [...path, folder],
          inHidden || selfHidden
        );
        folder.playlistCount = folder.children.reduce(
          (count, child) =>
            count + (child.type === "folder" ? child.playlistCount : 1),
          0
        );
        if (folder.playlistCount > 0 || selfHidden) {
          folders[folder.id] = {
            folder,
            path,
            hidden: inHidden || selfHidden,
          };
        }
        if (folder.playlistCount > 0 && !selfHidden) {
          result.push(folder);
        }
      }
    }
    return result;
  }

  const root = tree ? convert(tree, [], false) : [];
  for (const playlist of playlists) {
    if (!placed.has(playlist.id) && !isHidden("playlist", playlist.id)) {
      visible.add(playlist.id);
      root.push({ type: "playlist", playlist });
    }
  }
  return { byId, folders, root, visible };
}

export function SpotifyLibraryProvider({
  loggedIn,
  children,
}: {
  loggedIn: boolean;
  children: React.ReactNode;
}) {
  const [user, setUser] = useState<SpotifyUser>();
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [error, setError] = useState<string>();
  const [playlists, setPlaylists] = useState<SpotifyPlaylist[]>([]);
  const [folderData, setFolderData] = useState<SpotifyFolders | null>(null);
  const [foldersLoading, setFoldersLoading] = useState(false);
  // Hold the library back until folders were first checked, so it doesn't
  // show flat and then rearrange into folders
  const [foldersChecked, setFoldersChecked] = useState(false);
  const [foldersError, setFoldersError] = useState<string>();
  const [reloadKey, setReloadKey] = useState(0);
  const [hidden, setHidden] = useState<HiddenItem[]>(loadHidden);

  const saveHidden = useCallback(
    (update: (current: HiddenItem[]) => HiddenItem[]) =>
      setHidden((current) => {
        const next = update(current);
        localStorage.setItem(HIDDEN_KEY, JSON.stringify(next));
        return next;
      }),
    []
  );
  const hide = useCallback(
    (item: HiddenItem) =>
      saveHidden((current) => [
        { type: item.type, id: item.id, name: item.name },
        ...current.filter((other) => hiddenKey(other) !== hiddenKey(item)),
      ]),
    [saveHidden]
  );
  const unhide = useCallback(
    (item: Pick<HiddenItem, "type" | "id">) =>
      saveHidden((current) =>
        current.filter((other) => hiddenKey(other) !== hiddenKey(item))
      ),
    [saveHidden]
  );
  const unhideAll = useCallback(() => saveHidden(() => []), [saveHidden]);

  const loadFolders = useCallback(async (userId: string) => {
    setFoldersLoading(true);
    setFoldersError(undefined);
    try {
      setFolderData(await window.player.spotifyFoldersGet(userId));
    } catch (e) {
      setFoldersError((e as Error).message);
    } finally {
      setFoldersLoading(false);
      setFoldersChecked(true);
    }
  }, []);

  useEffect(() => {
    if (!loggedIn) {
      setUser(undefined);
      setPlaylists([]);
      setFolderData(null);
      setFoldersChecked(false);
      setStatus("loading");
      return;
    }
    let cancelled = false;
    setStatus((current) => (current === "ready" ? current : "loading"));
    setError(undefined);
    Promise.all([
      spotifyFetch<SpotifyUser>("/me"),
      spotifyFetchAll<SpotifyPlaylist>("/me/playlists?limit=50"),
    ]).then(
      ([me, all]) => {
        if (cancelled) return;
        setUser(me ?? undefined);
        setPlaylists(all);
        setStatus("ready");
        // Folders are read for the account that's playing music
        if (me) {
          loadFolders(me.id);
        } else {
          setFoldersChecked(true);
        }
      },
      (e: Error) => {
        if (cancelled) return;
        setError(e.message);
        setStatus("error");
        setFoldersChecked(true);
      }
    );
    return () => {
      cancelled = true;
    };
  }, [loggedIn, reloadKey, loadFolders]);

  const refresh = useCallback(() => setReloadKey((key) => key + 1), []);

  const enableFolders = useCallback(async () => {
    setFoldersError(undefined);
    try {
      await window.player.spotifyFoldersLogin();
    } catch (e) {
      const message = (e as Error).message;
      // Closing the sign-in window just leaves folders off
      if (!message.includes("login was cancelled")) {
        setFoldersError(message.replace(/^Error invoking remote method '[^']+': (Error: )?/, ""));
      }
      return;
    }
    if (user) {
      await loadFolders(user.id);
    }
  }, [loadFolders, user]);

  const disableFolders = useCallback(async () => {
    await window.player.spotifyFoldersLogout();
    setFolderData(null);
    setFoldersError(undefined);
  }, []);

  const mismatch = folderData?.status === "wrong-account";
  const foldersStatus: FoldersStatus = foldersLoading
    ? "loading"
    : foldersError
    ? "error"
    : !folderData
    ? "off"
    : mismatch
    ? "mismatch"
    : "on";

  const hiddenKeys = useMemo(() => new Set(hidden.map(hiddenKey)), [hidden]);
  const library = useMemo(
    () =>
      buildLibrary(
        playlists,
        // Keep showing folders while they reload, unless loading failed
        folderData?.status === "ok" && !foldersError ? folderData.tree : null,
        hiddenKeys
      ),
    [playlists, folderData, foldersError, hiddenKeys]
  );
  const isPlaylistVisible = useCallback(
    (id: string) => library.visible.has(id),
    [library.visible]
  );

  return (
    <SpotifyLibraryContext.Provider
      value={{
        user,
        status: status === "ready" && !foldersChecked ? "loading" : status,
        error,
        playlists,
        playlistsById: library.byId,
        root: library.root,
        folders: library.folders,
        isPlaylistVisible,
        hidden,
        hide,
        unhide,
        unhideAll,
        foldersStatus,
        foldersError,
        refresh,
        enableFolders,
        disableFolders,
      }}
    >
      {children}
    </SpotifyLibraryContext.Provider>
  );
}
