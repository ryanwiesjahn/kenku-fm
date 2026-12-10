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

type SpotifyLibraryValue = {
  user?: SpotifyUser;
  status: LoadStatus;
  error?: string;
  playlists: SpotifyPlaylist[];
  playlistsById: Record<string, SpotifyPlaylist>;
  /** The library's top level, in folders when they're on */
  root: LibraryNode[];
  /** Each folder with the folders leading to it, for breadcrumbs */
  folders: Record<string, { folder: LibraryFolder; path: LibraryFolder[] }>;
  foldersStatus: FoldersStatus;
  foldersError?: string;
  /** The account the folders login belongs to, when it isn't the player's */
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
 * at the top level, and folders left empty are dropped.
 */
function buildLibrary(
  playlists: SpotifyPlaylist[],
  tree: SpotifyRootlistNode[] | null
) {
  const byId: Record<string, SpotifyPlaylist> = {};
  for (const playlist of playlists) {
    byId[playlist.id] = playlist;
  }
  const folders: SpotifyLibraryValue["folders"] = {};

  if (!tree) {
    return {
      byId,
      folders,
      root: playlists.map(
        (playlist): LibraryNode => ({ type: "playlist", playlist })
      ),
    };
  }

  const placed = new Set<string>();
  function convert(
    nodes: SpotifyRootlistNode[],
    path: LibraryFolder[]
  ): LibraryNode[] {
    const result: LibraryNode[] = [];
    for (const node of nodes) {
      if (node.type === "playlist") {
        const playlist = byId[node.id];
        if (playlist && !placed.has(node.id)) {
          placed.add(node.id);
          result.push({ type: "playlist", playlist });
        }
      } else {
        const folder: LibraryFolder = {
          type: "folder",
          id: node.id,
          name: node.name,
          children: [],
          playlistCount: 0,
        };
        folder.children = convert(node.children, [...path, folder]);
        folder.playlistCount = folder.children.reduce(
          (count, child) =>
            count + (child.type === "folder" ? child.playlistCount : 1),
          0
        );
        if (folder.playlistCount > 0) {
          folders[folder.id] = { folder, path };
          result.push(folder);
        }
      }
    }
    return result;
  }

  const root = convert(tree, []);
  for (const playlist of playlists) {
    if (!placed.has(playlist.id)) {
      root.push({ type: "playlist", playlist });
    }
  }
  return { byId, folders, root };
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

  const library = useMemo(
    () =>
      buildLibrary(
        playlists,
        // Keep showing folders while they reload, unless loading failed
        folderData?.status === "ok" && !foldersError ? folderData.tree : null
      ),
    [playlists, folderData, foldersError]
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
