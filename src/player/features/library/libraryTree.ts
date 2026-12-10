import { useMemo } from "react";
import { useSelector } from "react-redux";

import { RootState } from "../../app/store";
import { backgrounds, isBackground } from "../../backgrounds";
import { playlistImage, playlistTrackCount } from "../spotify/spotifyApi";
import {
  HiddenItem,
  LibraryNode,
  useSpotifyLibrary,
} from "../spotify/SpotifyLibraryProvider";
import { PlaySource, sourceKey } from "./source";

export type HomePlaylist = {
  type: "playlist";
  key: string;
  source: PlaySource;
  title: string;
  /** "24 songs" */
  detail: string;
  image?: string;
  /** Its own page */
  link: string;
  /** Set for what can be hidden from the library */
  hideable?: HiddenItem;
};

export type HomeFolder = {
  type: "folder";
  id: string;
  name: string;
  children: HomeNode[];
  /** Every playlist inside, nested ones included, for lamps on closed folders */
  keys: string[];
  link?: string;
  hideable?: HiddenItem;
};

export type HomeNode = HomePlaylist | HomeFolder;

/** The section holding Kenku's own playlists, after the Spotify library */
export const LOCAL_FOLDER_ID = "local";

const plural = (count: number, word: string) =>
  `${count} ${word}${count === 1 ? "" : "s"}`;

/**
 * A folder emoji at the start of a name ("📁 Combat") would sit next to the
 * folder's own chevron, so leave it off. Names that are only the emoji keep it.
 */
// 📁, 📂 and 🗂️, as surrogate pairs since the build targets ES5
const LEADING_FOLDER_EMOJI = /^(?:📁|📂|🗂️?)\s*/;

export function folderName(name: string) {
  return name.replace(LEADING_FOLDER_EMOJI, "") || name;
}

function fromSpotify(nodes: LibraryNode[]): HomeNode[] {
  return nodes.map((node): HomeNode => {
    if (node.type === "folder") {
      const children = fromSpotify(node.children);
      return {
        type: "folder",
        id: node.id,
        name: folderName(node.name),
        children,
        keys: children.flatMap((child) =>
          child.type === "folder" ? child.keys : [child.key]
        ),
        link: `/spotify/folder/${node.id}`,
        hideable: { type: "folder", id: node.id, name: node.name },
      };
    }
    const { playlist } = node;
    const source: PlaySource = {
      type: "spotify",
      playlistId: playlist.id,
      uri: playlist.uri,
      name: playlist.name,
      image: playlistImage(playlist, true),
    };
    const total = playlistTrackCount(playlist);
    return {
      type: "playlist",
      key: sourceKey(source),
      source,
      title: playlist.name,
      detail: total === undefined ? "Spotify" : plural(total, "song"),
      image: source.type === "spotify" ? source.image : undefined,
      link: `/spotify/playlist/${playlist.id}`,
      hideable: { type: "playlist", id: playlist.id, name: playlist.name },
    };
  });
}

/** The visible Spotify library in its folders, then Kenku's own playlists */
export function useHomeTree(): HomeNode[] {
  const library = useSpotifyLibrary();
  const playlists = useSelector((state: RootState) => state.playlists.playlists);

  return useMemo(() => {
    const spotify = fromSpotify(library.root);
    const local: HomePlaylist[] = playlists.allIds
      .map((id) => playlists.byId[id])
      .filter(Boolean)
      .map((playlist) => {
        const source: PlaySource = { type: "playlist", playlistId: playlist.id };
        return {
          type: "playlist",
          key: sourceKey(source),
          source,
          title: playlist.title,
          detail: plural(playlist.tracks.length, "track"),
          image: isBackground(playlist.background)
            ? backgrounds[playlist.background]
            : playlist.background,
          link: `/playlists/${playlist.id}`,
        };
      });
    if (local.length === 0) return spotify;
    return [
      ...spotify,
      {
        type: "folder",
        id: LOCAL_FOLDER_ID,
        name: "Local playlists",
        children: local,
        keys: local.map((playlist) => playlist.key),
        link: "/playlists",
      },
    ];
  }, [library.root, playlists]);
}

/** Every playlist with the folders leading to it, for search */
export function flattenTree(
  nodes: HomeNode[],
  path: string[] = []
): { playlist: HomePlaylist; path: string[] }[] {
  return nodes.flatMap((node) =>
    node.type === "folder"
      ? flattenTree(node.children, [...path, node.name])
      : [{ playlist: node, path }]
  );
}

/** Every folder id, for Expand all */
export function folderIds(nodes: HomeNode[]): string[] {
  return nodes.flatMap((node) =>
    node.type === "folder" ? [node.id, ...folderIds(node.children)] : []
  );
}
