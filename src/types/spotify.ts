/** A playlist or folder in the user's Spotify library, in library order */
export type SpotifyRootlistNode =
  | { type: "playlist"; id: string }
  | {
      type: "folder";
      id: string;
      name: string;
      children: SpotifyRootlistNode[];
    };

export type SpotifyFolders =
  | { status: "ok"; tree: SpotifyRootlistNode[] }
  /** The folders sign-in can't read this account, so it's another account */
  | { status: "wrong-account" };
